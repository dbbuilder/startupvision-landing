import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock, limitMock, ratelimitConfig } = vi.hoisted(() => ({
  ratelimitConfig: { window: [] as unknown[], options: [] as unknown[] },
  sendMock: vi.fn(),
  limitMock: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

vi.mock("@upstash/redis", () => ({ Redis: { fromEnv: () => ({}) } }));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = (...args: unknown[]) => {
      ratelimitConfig.window = args;
      return { sliding: args };
    };
    limit = limitMock;
    constructor(options: unknown) {
      ratelimitConfig.options.push(options);
    }
  },
}));

import { POST } from "./route";

const fetchMock = vi.fn();

function siteverifyAnswers(result: object) {
  fetchMock.mockResolvedValue(new Response(JSON.stringify(result), { status: 200 }));
}

function submit(body: object) {
  return POST(
    new Request("https://startupvision.net/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.7", host: "startupvision.net" },
      body: JSON.stringify(body),
    })
  );
}

const form = {
  name: "Ada",
  email: "Ada@Example.com",
  projectType: "Consultation Request",
  turnstileToken: "token-from-widget",
};

const passingSiteverify = { success: true, action: "contact", hostname: "startupvision.net" };

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
  vi.stubEnv("TURNSTILE_HOSTNAMES", "startupvision.net,www.startupvision.net");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test");
  sendMock.mockResolvedValue({ id: "email" });
  limitMock.mockResolvedValue({ success: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/contact", () => {
  it("rejects a missing Turnstile token without calling Siteverify or sending email", async () => {
    const res = await submit({ ...form, turnstileToken: undefined });
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects a token that Siteverify fails", async () => {
    siteverifyAnswers({ success: false, "error-codes": ["invalid-input-response"] });
    const res = await submit(form);
    expect(res.status).toBe(403);
    expect(limitMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects a valid token issued for another hostname", async () => {
    siteverifyAnswers({ ...passingSiteverify, hostname: "evil.example" });
    const res = await submit(form);
    expect(res.status).toBe(403);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("refuses to send when the Turnstile secret is missing", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const res = await submit(form);
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns 429 when over the rate limit", async () => {
    siteverifyAnswers(passingSiteverify);
    limitMock.mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: false });
    const res = await submit(form);
    expect(res.status).toBe(429);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("treats a rate limit store timeout as over the limit", async () => {
    siteverifyAnswers(passingSiteverify);
    limitMock.mockResolvedValue({ success: true, reason: "timeout" });
    const res = await submit(form);
    expect(res.status).toBe(429);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("keys the limit on a fixed prefix, whatever Host header is sent", async () => {
    siteverifyAnswers(passingSiteverify);
    await POST(
      new Request("https://startupvision.net/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "203.0.113.7", host: "StartupVision.NET.:443" },
        body: JSON.stringify(form),
      })
    );
    expect(limitMock).toHaveBeenCalledWith("startupvision.net:contact:ip:203.0.113.7");
  });

  it("limits to 3 submissions per 10 minutes under the ratelimit:form prefix", async () => {
    siteverifyAnswers(passingSiteverify);
    await submit(form);
    expect(ratelimitConfig.window).toEqual([3, "10 m"]);
    expect(ratelimitConfig.options[0]).toMatchObject({ prefix: "ratelimit:form" });
  });

  it("refuses to send when the rate limit store is not configured", async () => {
    siteverifyAnswers(passingSiteverify);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const res = await submit(form);
    expect(res.status).toBe(503);
    expect(limitMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("accepts the Vercel Marketplace KV_REST_API_* names", async () => {
    siteverifyAnswers(passingSiteverify);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "test");
    const res = await submit(form);
    expect(res.status).toBe(200);
  });

  it("treats a rate limit store error as over the limit", async () => {
    siteverifyAnswers(passingSiteverify);
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    limitMock.mockRejectedValue(new Error("ERR quota, command was: [\"evalsha\",\"email:ada@example.com\"]"));
    const res = await submit(form);
    expect(res.status).toBe(429);
    expect(sendMock).not.toHaveBeenCalled();
    const logged = logSpy.mock.calls.flat().map((arg) => (arg instanceof Error ? arg.message : String(arg))).join(" ");
    expect(logged).not.toContain("ada@example.com");
    logSpy.mockRestore();
  });

  it("sends the team notification and the confirmation when every check passes", async () => {
    siteverifyAnswers(passingSiteverify);
    const res = await submit(form);
    expect(res.status).toBe(200);
    expect(limitMock).toHaveBeenCalledWith("startupvision.net:contact:ip:203.0.113.7");
    expect(limitMock).toHaveBeenCalledWith("startupvision.net:contact:email:ada@example.com");
    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(sendMock.mock.calls[1][0].to).toEqual(["Ada@Example.com"]);
  });

  it("puts the visitor's message in the team notification", async () => {
    siteverifyAnswers(passingSiteverify);
    const res = await submit({ ...form, message: "We need an MVP by March." });
    expect(res.status).toBe(200);
    const notification = sendMock.mock.calls[0][0];
    expect(notification.html).toContain("We need an MVP by March.");
  });

  it("escapes form input in the notification HTML", async () => {
    siteverifyAnswers(passingSiteverify);
    await submit({ ...form, message: '<a href="https://evil.example">x</a>' });
    const notification = sendMock.mock.calls[0][0];
    expect(notification.html).not.toContain('<a href="https://evil.example">');
    expect(notification.html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;");
  });
});

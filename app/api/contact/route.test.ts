import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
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
  sendMock.mockResolvedValue({ id: "email" });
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

  it("sends only the team notification, never mail to the address typed in", async () => {
    siteverifyAnswers(passingSiteverify);
    const res = await submit(form);
    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0][0].to).toEqual(["chris@servicevision.net"]);
  });

  it("puts the visitor's message in the team notification", async () => {
    siteverifyAnswers(passingSiteverify);
    const res = await submit({ ...form, message: "We need an MVP by March." });
    expect(res.status).toBe(200);
    const notification = sendMock.mock.calls[0][0];
    expect(notification.text).toContain("We need an MVP by March.");
  });

  it("sends the notification as plain text only", async () => {
    siteverifyAnswers(passingSiteverify);
    await submit({ ...form, message: '<a href="https://evil.example">x</a>' });
    const notification = sendMock.mock.calls[0][0];
    expect(notification.html).toBeUndefined();
    expect(notification.text).toContain('<a href="https://evil.example">x</a>');
  });

  it("keeps the subject on one line when the visitor types line breaks", async () => {
    siteverifyAnswers(passingSiteverify);
    await submit({ ...form, name: "Ada\r\nBcc: victim@example.com" });
    const notification = sendMock.mock.calls[0][0];
    expect(notification.subject).toBe("New Lead: Ada Bcc: victim@example.com - Consultation Request");
  });
});

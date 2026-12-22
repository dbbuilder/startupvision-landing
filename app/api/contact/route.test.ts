import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { POST } from "./route";

function submit(body: object) {
  return POST(
    new Request("https://startupvision.net/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

// The payload the live form (ConsultingContact) sends
const form = {
  name: "Ada",
  email: "ada@example.com",
  company: "Analytical Engines",
  message: "We need an MVP by March.",
  projectType: "Consultation Request",
};

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "test");
  sendMock.mockResolvedValue({ id: "email" });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/contact", () => {
  it("puts the visitor's message in the team notification", async () => {
    const res = await submit(form);
    expect(res.status).toBe(200);
    const notification = sendMock.mock.calls[0][0];
    expect(notification.html).toContain("We need an MVP by March.");
  });

  it("escapes form input in the notification HTML", async () => {
    await submit({ ...form, message: '<a href="https://evil.example">x</a>' });
    const notification = sendMock.mock.calls[0][0];
    expect(notification.html).not.toContain('<a href="https://evil.example">');
    expect(notification.html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;");
  });
});

import { NextResponse } from "next/server";
import { Resend } from "resend";
import { verifyTurnstile } from "@/lib/turnstile";

// Lazy initialization to avoid build-time errors
function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  return new Resend(apiKey);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      phone,
      company,
      projectType,
      budget,
      timeline,
      description: descriptionField,
      message,
      turnstileToken,
    } = body;
    // The live form (ConsultingContact) sends "message"; older senders use "description"
    const description = descriptionField || message;

    // Validate required fields
    if (!name || !email || !projectType) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Bot check before any email is sent (fails closed)
    const ip =
      request.headers.get("x-real-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    const turnstile = await verifyTurnstile(turnstileToken, "contact", ip);
    if (turnstile !== "ok") {
      if (turnstile === "not_configured") console.error("Contact form: Turnstile is not configured");
      return NextResponse.json(
        { error: "Verification failed. Please try again." },
        { status: turnstile === "not_configured" ? 503 : 403 }
      );
    }

    const resend = getResend();

    // Team alert as plain text: no HTML surface for form input (Bible standing decision 12).
    // No confirmation goes to the address typed in, so the form can't be used to mail third parties.
    const lines = [
      ["Name", name],
      ["Email", email],
      ["Phone", phone],
      ["Company", company],
      ["Project Type", projectType],
      ["Budget", budget],
      ["Timeline", timeline],
    ]
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${String(value)}`);
    const text = ["New contact form submission", "", ...lines, ...(description ? ["", "Description:", String(description)] : [])].join("\n");

    await resend.emails.send({
      from: "StartupVision <noreply@startupvision.net>",
      to: ["chris@servicevision.net"],
      // Visitor text goes into a header here: collapse line breaks so it stays one line
      subject: `New Lead: ${String(name)} - ${String(projectType)}`.replace(/[\r\n]+/g, " "),
      text,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}

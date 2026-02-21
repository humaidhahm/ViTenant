import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  const { type, title, description } = await req.json();

  if (!type || !title?.trim() || !description?.trim()) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }
  if (title.length > 100 || description.length > 2000) {
    return NextResponse.json({ error: "Input too long." }, { status: 400 });
  }

  const from = session?.user?.email ?? "Anonymous";
  const alias = (session?.user as any)?.alias ?? "Guest";

  try {
    const { createTransport } = await import("nodemailer");
    const transport = createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_PASS,
      },
    });

    await transport.sendMail({
      from: process.env.BREVO_FROM,
      to: process.env.FEEDBACK_EMAIL ?? process.env.BREVO_FROM ?? "",
      subject: `[ViTenant Feedback] [${type}] ${title}`,
      text: `Type: ${type}\nFrom: ${from} (${alias})\n\n${description}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px">
          <h2 style="color:#3b82f6">ViTenant Feedback</h2>
          <table style="border-collapse:collapse;width:100%">
            <tr><td style="padding:4px 8px;color:#94a3b8">Type</td><td style="padding:4px 8px;color:#fff;background:#1e293b">${type}</td></tr>
            <tr><td style="padding:4px 8px;color:#94a3b8">From</td><td style="padding:4px 8px;color:#fff;background:#1e293b">${from} <span style="color:#60a5fa">(${alias})</span></td></tr>
            <tr><td style="padding:4px 8px;color:#94a3b8">Title</td><td style="padding:4px 8px;color:#fff;background:#1e293b"><strong>${title}</strong></td></tr>
          </table>
          <div style="margin-top:16px;background:#0f172a;padding:16px;border-radius:8px;color:#e2e8f0;white-space:pre-wrap">${description}</div>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Feedback email error:", err);
    return NextResponse.json({ error: "Failed to send. Please try again." }, { status: 500 });
  }
}

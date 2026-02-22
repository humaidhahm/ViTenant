import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  let type: string, title: string, description: string;
  try {
    const body = await req.json();
    type = body.type;
    title = body.title;
    description = body.description;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!type || !title?.trim() || !description?.trim()) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }
  if (title.length > 100 || description.length > 2000) {
    return NextResponse.json({ error: "Input too long." }, { status: 400 });
  }

  const from = session?.user?.email ?? "Anonymous";
  const alias = (session?.user as any)?.alias ?? "Guest";

  const subject = `[ViTenant Feedback] [${type}] ${title}`;
  const text = `Type: ${type}\nFrom: ${from} (${alias})\n\n${description}`;
  const html = `
    <div style="font-family:sans-serif;max-width:600px">
      <h2 style="color:#3b82f6">ViTenant Feedback</h2>
      <table style="border-collapse:collapse;width:100%">
        <tr><td style="padding:4px 8px;color:#94a3b8">Type</td><td style="padding:4px 8px;color:#fff;background:#1e293b">${type.replace(/</g, "&lt;")}</td></tr>
        <tr><td style="padding:4px 8px;color:#94a3b8">From</td><td style="padding:4px 8px;color:#fff;background:#1e293b">${from.replace(/</g, "&lt;")} <span style="color:#60a5fa">(${alias.replace(/</g, "&lt;")})</span></td></tr>
        <tr><td style="padding:4px 8px;color:#94a3b8">Title</td><td style="padding:4px 8px;color:#fff;background:#1e293b"><strong>${title.replace(/</g, "&lt;")}</strong></td></tr>
      </table>
      <div style="margin-top:16px;background:#0f172a;padding:16px;border-radius:8px;color:#e2e8f0;white-space:pre-wrap">${description.replace(/</g, "&lt;")}</div>
    </div>
  `;

  // Reuse the singleton transporter from lib/mailer instead of creating a
  // new nodemailer connection on every request.
  await sendEmail({
    to: process.env.FEEDBACK_EMAIL ?? process.env.BREVO_FROM ?? "",
    subject,
    text,
    html,
  });

  return NextResponse.json({ ok: true });
}

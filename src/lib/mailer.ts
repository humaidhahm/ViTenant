import { createTransport } from "nodemailer";

/** Escape user-supplied strings before embedding in HTML templates. */
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const transporter = createTransport({
  host: "smtp.resend.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.BREVO_SMTP_USER,
    pass: process.env.BREVO_SMTP_PASS,
  },
});

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  try {
    await transporter.sendMail({
      from: process.env.BREVO_FROM,
      to,
      subject,
      html,
      text,
    });
  } catch (err) {
    // Non-fatal — log but don't crash the request
    console.error("[mailer] Failed to send email:", err);
  }
}

const BASE = `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:32px;background:#0f172a;color:#e2e8f0;border-radius:12px;">
    <h2 style="color:#3b82f6;margin:0 0 4px;">ViTenant</h2>
    <p style="color:#64748b;font-size:12px;margin:0 0 24px;">VIT's anonymous roommate finder</p>
`;

const FOOTER = `
    <p style="color:#475569;font-size:11px;margin-top:28px;border-top:1px solid #1e293b;padding-top:16px;">
      This is an automated notification from ViTenant. Do not reply to this email.<br/>
      Only @vitstudent.ac.in students are registered on this platform.
    </p>
  </div>
`;

export function newRequestEmail({
  ownerAlias,
  senderAlias,
  listingTitle,
  message,
  listingUrl,
}: {
  ownerAlias: string;
  senderAlias: string;
  listingTitle: string;
  message: string;
  listingUrl: string;
}) {
  const subject = `📬 New join request for "${listingTitle}"`;
  const text = `Hi ${ownerAlias},\n\n${senderAlias} has sent a join request for your listing "${listingTitle}".\n\nTheir message: "${message}"\n\nReview it here: ${listingUrl}\n\n— ViTenant`;
  const safeOwner = esc(ownerAlias);
  const safeSender = esc(senderAlias);
  const safeTitle = esc(listingTitle);
  const safeMessage = esc(message);
  const html = `${BASE}
    <p style="font-size:16px;font-weight:600;color:#f1f5f9;margin:0 0 16px;">You have a new join request!</p>
    <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:20px;">
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">From</p>
      <p style="margin:0;font-family:monospace;color:#60a5fa;font-size:15px;font-weight:600;">${safeSender}</p>
    </div>
    <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:20px;">
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">For your listing</p>
      <p style="margin:0;color:#f1f5f9;font-size:14px;">${safeTitle}</p>
    </div>
    <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:24px;">
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">Their message</p>
      <p style="margin:0;color:#cbd5e1;font-size:14px;font-style:italic;">"${safeMessage}"</p>
    </div>
    <a href="${listingUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">Review Request →</a>
    ${FOOTER}`;
  return { subject, text, html };
}

export function requestAcceptedEmail({
  senderAlias,
  ownerAlias,
  listingTitle,
  chatUrl,
}: {
  senderAlias: string;
  ownerAlias: string;
  listingTitle: string;
  chatUrl: string;
}) {
  const subject = `🎉 Your room request was accepted!`;
  const text = `Hi ${senderAlias},\n\nGreat news! ${ownerAlias} has accepted your request to join "${listingTitle}".\n\nA chat has been opened — start talking here: ${chatUrl}\n\n— ViTenant`;
  const safeSender = esc(senderAlias);
  const safeOwner = esc(ownerAlias);
  const safeTitle = esc(listingTitle);
  const html = `${BASE}
    <p style="font-size:16px;font-weight:600;color:#4ade80;margin:0 0 8px;">🎉 Your request was accepted!</p>
    <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;">You're one step closer to finding your roommate.</p>
    <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:20px;">
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">Listing</p>
      <p style="margin:0;color:#f1f5f9;font-size:14px;">${safeTitle}</p>
    </div>
    <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:24px;">
      <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">Accepted by</p>
      <p style="margin:0;font-family:monospace;color:#60a5fa;font-size:15px;font-weight:600;">${safeOwner}</p>
    </div>
    <a href="${chatUrl}" style="display:inline-block;background:#16a34a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">Open Chat →</a>
    ${FOOTER}`;
  return { subject, text, html };
}

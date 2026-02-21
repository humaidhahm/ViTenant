import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createTransport } from "nodemailer";

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req: NextRequest) {
  try {
    const { email, purpose } = await req.json();

    if (!email || !email.endsWith("@vitstudent.ac.in")) {
      return NextResponse.json(
        { error: "Only @vitstudent.ac.in emails are allowed." },
        { status: 400 }
      );
    }

    const userExists = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (purpose === "login" && !userExists) {
      return NextResponse.json({ error: "no_account" }, { status: 404 });
    }
    if (purpose === "signup" && userExists) {
      return NextResponse.json({ error: "already_exists" }, { status: 409 });
    }

    // Rate limit: block if an OTP was sent for this email in the last 60 seconds
    // (expires = createdAt + 10 min, so expires > now + 9 min means created < 60s ago)
    const recentOtp = await prisma.otpToken.findFirst({
      where: { email, used: false, expires: { gt: new Date(Date.now() + 9 * 60 * 1000) } },
    });
    if (recentOtp) {
      return NextResponse.json(
        { error: "Please wait 60 seconds before requesting another code." },
        { status: 429 }
      );
    }

    // Delete any old unused OTPs for this email to keep things clean
    await prisma.otpToken.deleteMany({ where: { email } });

    const otp = generateOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otpToken.create({
      data: { email, token: otp, expires },
    });

    const transport = createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: Number(process.env.EMAIL_SERVER_PORT),
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
    });

    await transport.sendMail({
      to: email,
      from: process.env.EMAIL_FROM,
      subject: "ViTenant – Your verification code",
      text: `Your ViTenant verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;">
          <h2 style="color:#1d4ed8;margin-bottom:8px;">ViTenant – VIT Roommate Finder</h2>
          <p style="color:#374151;margin-bottom:24px;">Your one-time verification code is:</p>
          <div style="font-size:40px;font-weight:bold;letter-spacing:10px;color:#2563eb;margin:0 0 24px;padding:20px 16px;background:#eff6ff;border:2px solid #bfdbfe;border-radius:12px;text-align:center;">${otp}</div>
          <p style="color:#6b7280;font-size:13px;line-height:1.6;">
            This code expires in <strong>10 minutes</strong>.<br/>
            If you didn't request this, you can safely ignore this email.<br/>
            Only @vitstudent.ac.in emails are accepted on ViTenant.
          </p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("send-otp error:", err);
    return NextResponse.json({ error: "Failed to send OTP." }, { status: 500 });
  }
}

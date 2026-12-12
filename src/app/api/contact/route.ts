import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { escapeHtml, sanitizeHeaderValue } from "@/lib/sanitize";
import { getSiteHost } from "@/lib/site-url";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawName = typeof body?.name === "string" ? body.name.trim() : "";
    const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
    const rawSubject = typeof body?.subject === "string" ? body.subject.trim() : "";
    const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";

    if (!rawName || !rawEmail || !rawMessage) {
      return NextResponse.json(
        { error: "Name, email, and message are required fields." },
        { status: 400 }
      );
    }

    if (rawName.length > 120 || rawEmail.length > 200 || rawSubject.length > 200 || rawMessage.length > 5000) {
      return NextResponse.json(
        { error: "Message exceeds allowed field length." },
        { status: 400 }
      );
    }

    const safeHeaderName = sanitizeHeaderValue(rawName, 80) || "Portfolio Visitor";
    const safeHeaderEmail = sanitizeHeaderValue(rawEmail, 160);
    const safeHeaderSubject = sanitizeHeaderValue(rawSubject, 140);

    const safeHtmlName = escapeHtml(rawName);
    const safeHtmlEmail = escapeHtml(rawEmail);
    const safeHtmlSubject = escapeHtml(rawSubject || "General Inquiry");
    const safeHtmlMessage = escapeHtml(rawMessage);

    const gmailUser = process.env.GMAIL_USER || "1774.sparsh@gmail.com";
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

    let delivered = false;
    let providerError = "";

    // Send via Gmail SMTP if GMAIL_APP_PASSWORD is set in server environment
    if (gmailAppPassword) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: gmailUser,
            pass: gmailAppPassword,
          },
        });

        await transporter.sendMail({
          from: `"${safeHeaderName} (Portfolio Inquiry)" <${gmailUser}>`,
          to: gmailUser,
          replyTo: safeHeaderEmail,
          subject: safeHeaderSubject
            ? `[Portfolio] ${safeHeaderSubject}`
            : `[Portfolio] Message from ${safeHeaderName}`,
          text: `New portfolio contact message\n\nName: ${rawName}\nEmail: ${rawEmail}\nSubject: ${rawSubject || "General Inquiry"}\n\nMessage:\n${rawMessage}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #1a1c2e; border-radius: 8px; background-color: #050508; color: #f8fafc;">
              <div style="border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 20px;">
                <h2 style="color: #f8fafc; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.025em;">PORTFOLIO DIRECT INBOX DISPATCH</h2>
                <p style="color: #9496a8; margin: 4px 0 0 0; font-size: 12px; font-family: monospace;">RECEIVED VIA ${escapeHtml(getSiteHost().toUpperCase())}</p>
              </div>

              <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px; font-family: monospace;">
                <tr>
                  <td style="padding: 6px 0; color: #9496a8; width: 90px; text-transform: uppercase;">Sender:</td>
                  <td style="padding: 6px 0; font-weight: bold; color: #f8fafc;">${safeHtmlName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9496a8; text-transform: uppercase;">Email:</td>
                  <td style="padding: 6px 0;"><a href="mailto:${encodeURIComponent(rawEmail)}" style="color: #818cf8; text-decoration: none; font-weight: bold;">${safeHtmlEmail}</a></td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9496a8; text-transform: uppercase;">Topic:</td>
                  <td style="padding: 6px 0; color: #f8fafc;">${safeHtmlSubject}</td>
                </tr>
              </table>

              <div style="background-color: #0f101a; border-left: 4px solid #6366f1; padding: 16px; border-radius: 4px; margin-bottom: 20px;">
                <p style="margin: 0; color: #f8fafc; white-space: pre-wrap; font-size: 14px; line-height: 1.6;">${safeHtmlMessage}</p>
              </div>

              <div style="padding-top: 16px; border-top: 1px solid #1a1c2e; font-size: 12px; color: #9496a8; text-align: center; font-family: monospace;">
                Hit Reply in your email client to directly email ${safeHtmlName} (${safeHtmlEmail}).
              </div>
            </div>
          `,
        });

        delivered = true;
      } catch (smtpErr: unknown) {
        const errMessage = smtpErr instanceof Error ? smtpErr.message : String(smtpErr);
        console.error("Gmail SMTP error:", errMessage);
        providerError = "Gmail delivery failed. Check GMAIL_APP_PASSWORD in environment settings.";
      }
    }

    // Pre-calculate instant 1-click fallback links
    const mailtoSubject = encodeURIComponent(
      rawSubject ? `[Portfolio] ${rawSubject}` : `[Portfolio] Message from ${rawName}`
    );
    const mailtoBody = encodeURIComponent(
      `Name: ${rawName}\nEmail: ${rawEmail}\n\nMessage:\n${rawMessage}`
    );
    const mailtoUrl = `mailto:${gmailUser}?subject=${mailtoSubject}&body=${mailtoBody}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${gmailUser}&su=${mailtoSubject}&body=${mailtoBody}`;

    if (!delivered) {
      return NextResponse.json(
        {
          success: false,
          error:
            providerError ||
            "Direct automated relay pending server configuration. Use 1-Click Gmail or Mail app below.",
          mailtoUrl,
          gmailUrl,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Your message has been dispatched directly to Sparsh's inbox (${gmailUser}).`,
    });
  } catch (error) {
    console.error("Contact API Error:", error);
    return NextResponse.json(
      { error: "Failed to process message transmission." },
      { status: 500 }
    );
  }
}

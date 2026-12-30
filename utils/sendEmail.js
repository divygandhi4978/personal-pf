import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

const EMAIL_USER = process.env.EMAIL_USER || "codewithease4978@gmail.com";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: "codewithease4978@gmail.com",
    pass: process.env.appKey,
  },
});

/* ---------- Theme ---------- */
const accent = "#562e66";
const tint = "#f6f1f8";
const ink = "#1d1d1f";
const muted = "#6e6e73";
const line = "#e8e3ea";
const font =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Stops visitors from injecting their own HTML into your emails
const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/* ---------- Shared layout ---------- */
const layout = ({ preview, banner = "", title, intro, body, button, footer }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
</head>
<body style="margin:0;padding:0;background:#f5f5f7;font-family:${font};color:${ink};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preview}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;">
    <tr><td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${line};border-radius:16px;overflow:hidden;">
        <tr><td style="height:4px;background:${accent};font-size:0;line-height:0;">&nbsp;</td></tr>
        ${banner}
        <tr><td style="padding:36px 32px;">
          <div style="text-align:center;">
            <div style="font-size:14px;font-weight:600;color:${accent};">Divy Gandhi</div>
            <h1 style="margin:16px 0 12px;font-size:28px;line-height:1.25;font-weight:600;color:${ink};">${title}</h1>
            <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:${muted};">${intro}</p>
          </div>
          ${body}
          <div style="text-align:center;padding-top:28px;">
            <a href="${button.href}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:13px 30px;border-radius:999px;">${button.text}</a>
          </div>
        </td></tr>
      </table>
      <p style="max-width:480px;margin:20px auto 0;font-size:12px;line-height:1.6;color:#86868b;">${footer}</p>
    </td></tr>
  </table>
</body>
</html>`;

const row = (label, value) => `
  <tr>
    <td style="padding:14px 0;border-bottom:1px solid ${line};font-size:13px;color:${muted};width:90px;vertical-align:top;">${label}</td>
    <td style="padding:14px 0;border-bottom:1px solid ${line};font-size:14px;color:${ink};text-align:right;word-break:break-word;">${value}</td>
  </tr>`;

const messageBox = (label, message) => `
  <div style="background:${tint};border-radius:12px;padding:20px;margin-top:20px;">
    <div style="font-size:13px;font-weight:600;color:${accent};margin-bottom:8px;">${label}</div>
    <div style="font-size:15px;line-height:1.65;color:${ink};word-break:break-word;">${message}</div>
  </div>`;

const sendMail = async ({ senderName, senderEmail, senderOrg, senderMsg }) => {
  const baseUrl = "https://personal-pf-alpha.vercel.app/";

  const name = escapeHtml(senderName);
  const email = escapeHtml(senderEmail);
  const org = escapeHtml(senderOrg || "Not provided");
  const msg = escapeHtml(senderMsg).replace(/\r?\n/g, "<br>");

  try {
    // Only one address allowed, so the form can't mail a list of people
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(senderEmail)) {
      throw new Error("Invalid sender email");
    }

    /* ================= 1. ADMIN NOTIFICATION ================= */
    await transporter.sendMail({
      from: `"Portfolio Alert" <${EMAIL_USER}>`,
      to: "divygandhi4978@gmail.com",
      replyTo: senderEmail,
      subject: `New inquiry from ${senderName}`,
      html: layout({
        preview: `${name} sent you a message`,
        title: "New inquiry",
        intro: `${name} contacted you through your portfolio.`,
        body: `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${line};">
            ${row("Name", name)}
            ${row("Email", email)}
            ${row("Organization", org)}
          </table>
          ${messageBox("Message", msg)}`,
        button: {
          href: `mailto:${email}?subject=Re:%20Your%20inquiry`,
          text: `Reply to sender`,
        },
        footer: "Sent automatically by your portfolio contact form.",
      }),
    });

    /* ================= 2. CLIENT CONFIRMATION ================= */
    await transporter.sendMail({
      from: `"Divy Gandhi" <${EMAIL_USER}>`,
      to: senderEmail,
      subject: "Message received - Divy Gandhi",
      html: layout({
        preview: "Thanks for reaching out. I'll get back to you soon.",
        banner: `<tr><td><img src="https://withdivy.vercel.app/images/Divy_Banner.png" width="560" alt="Divy Gandhi" style="display:block;width:100%;height:auto;border:0;"></td></tr>`,
        title: "Thanks for reaching out",
        intro: `Hi ${name}, your message has arrived. I'll review it and get back to you shortly.`,
        body: messageBox("Your message", msg),
        button: { href: baseUrl, text: "Visit my portfolio" },
        footer:
          "You received this email because this address was entered in the contact form on Divy Gandhi's portfolio.",
      }),
    });

    console.log("Purple-themed emails sent.");
  } catch (err) {
    console.error("Error sending mail:", err);
  }
};

export default sendMail;
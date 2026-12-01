import "server-only";

import nodemailer from "nodemailer";
import { Resend } from "resend";
import { formatPrice } from "./utils";
import { generateReceiptPdf } from "./pdf";

type PurchaseReceiptEmailInput = {
  to: string;
  orderId: number;
  receiptNumber: string;
  issuedAt: string;
  paidAt?: string | null;
  paymentMethod: string;
  reference?: string | null;
  currency: string;
  totalCents: number;
  downloadToken?: string | null;
  items: { name: string; quantity: number; unitPriceCents: number }[];
};

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function getSmtpTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function getFromEmail() {
  return process.env.SMTP_FROM || process.env.RESEND_FROM_EMAIL || process.env.SMTP_USER;
}

export async function sendPurchaseReceiptEmail(input: PurchaseReceiptEmailInput) {
  const from = getFromEmail();
  if (!from) return { sent: false, reason: "email_not_configured" as const };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://vindex-hub.vercel.app";
  const receiptUrl = input.downloadToken
    ? `${appUrl}/api/receipts/${input.orderId}?token=${encodeURIComponent(input.downloadToken)}`
    : null;
  const successUrl = input.downloadToken
    ? `${appUrl}/checkout/success?order=${input.orderId}&token=${encodeURIComponent(input.downloadToken)}`
    : null;

  const pdfBytes = await generateReceiptPdf({
    receiptNumber: input.receiptNumber,
    issuedAt: input.issuedAt,
    paidAt: input.paidAt,
    status: "paid",
    orderId: input.orderId,
    email: input.to,
    paymentMethod: input.paymentMethod,
    reference: input.reference,
    currency: input.currency,
    totalCents: input.totalCents,
    items: input.items,
  });

  const rows = input.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${i.name}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${formatPrice(i.unitPriceCents * i.quantity, input.currency)}</td></tr>`,
    )
    .join("");

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1b1f2a">
    <div style="background:#1c4ed8;color:#fff;padding:24px;border-radius:12px 12px 0 0">
      <h1 style="margin:0;font-size:24px">Thank you for your purchase!</h1>
      <p style="margin:8px 0 0;opacity:.95">Your payment was confirmed and your receipt is ready.</p>
    </div>
    <div style="padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px">
      <p style="margin-top:0">Hi,</p>
      <p>We’ve received your payment for <strong>Order #${input.orderId}</strong>. Your official receipt is attached to this email.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
        <thead><tr><th align="left" style="padding-bottom:8px;border-bottom:2px solid #e5e7eb">Item</th><th align="center" style="padding-bottom:8px;border-bottom:2px solid #e5e7eb">Qty</th><th align="right" style="padding-bottom:8px;border-bottom:2px solid #e5e7eb">Total</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="font-size:16px"><strong>Total paid: ${formatPrice(input.totalCents, input.currency)}</strong></p>
      <p style="font-size:14px;color:#4b5563">Receipt: ${input.receiptNumber}<br/>Reference: ${input.reference ?? "N/A"}</p>
      ${successUrl ? `<p><a href="${successUrl}" style="display:inline-block;background:#1c4ed8;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">View order & downloads</a></p>` : ""}
      ${receiptUrl ? `<p style="font-size:13px"><a href="${receiptUrl}" style="color:#1c4ed8">Download receipt PDF</a></p>` : ""}
      <p style="font-size:13px;color:#6b7280;margin-top:24px">If you have any questions, just reply to this email or contact Vindex Hub support.</p>
    </div>
  </div>`;

  const subject = `Your Vindex Hub receipt - Order #${input.orderId}`;
  const attachment = {
    filename: `receipt-${input.receiptNumber}.pdf`,
    content: Buffer.from(pdfBytes),
  };

  const smtp = getSmtpTransport();
  if (smtp) {
    try {
      await smtp.sendMail({ from, to: input.to, subject, html, attachments: [attachment] });
      return { sent: true as const };
    } catch (e) {
      console.error("[email.smtp]", e);
      return { sent: false as const, reason: "send_failed" as const };
    }
  }

  const resend = getResend();
  if (resend) {
    const { error } = await resend.emails.send({ from, to: input.to, subject, html, attachments: [attachment] });
    if (error) {
      console.error("[email.resend]", error);
      return { sent: false as const, reason: "send_failed" as const };
    }
    return { sent: true as const };
  }

  return { sent: false, reason: "email_not_configured" as const };
}

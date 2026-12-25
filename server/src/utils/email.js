import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let smtpTransporter = null;

function getSmtpTransporter() {
  if (smtpTransporter) return smtpTransporter;

  const config = {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE || env.SMTP_PORT === 465,
  };

  if (env.SMTP_USER && env.SMTP_PASS) {
    config.auth = {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    };
  }

  smtpTransporter = nodemailer.createTransport(config);
  return smtpTransporter;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEmailTemplate({
  title,
  greeting = 'Hello',
  message,
  actionLabel = '',
  actionUrl = '',
  footerNote = 'You received this email because email notifications are enabled in your Hometown Hub settings.',
}) {
  const safeTitle = escapeHtml(title);
  const safeGreeting = escapeHtml(greeting);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br/>');
  const safeActionLabel = escapeHtml(actionLabel);
  const safeActionUrl = actionUrl ? escapeHtml(actionUrl) : '';

  const buttonHtml =
    safeActionLabel && safeActionUrl
      ? `<p style="margin:24px 0 8px;">
          <a href="${safeActionUrl}" style="display:inline-block;background:#065f46;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:10px;">
            ${safeActionLabel}
          </a>
        </p>`
      : '';

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f6f8f6;font-family:Arial,sans-serif;color:#1a2421;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dce5de;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(135deg,#064e3b,#047857);padding:22px 28px;color:#ffffff;">
                <h1 style="margin:0;font-size:20px;font-weight:700;">Hometown Hub</h1>
                <p style="margin:4px 0 0;font-size:12px;color:#d1fae5;">Your Roots. Your People. Your Community.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h2 style="margin:0 0 12px;font-size:18px;color:#1a2421;">${safeTitle}</h2>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">${safeGreeting},</p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#3f4f49;">${safeMessage}</p>
                ${buttonHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;background:#f6f8f6;border-top:1px solid #dce5de;font-size:12px;color:#52635c;">
                ${escapeHtml(footerNote)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendViaSmtp({ to, subject, text, html }) {
  const transporter = getSmtpTransporter();
  const info = await transporter.sendMail({
    from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_FROM}>`,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true, provider: 'smtp', messageId: info.messageId };
}

async function sendViaBrevo({ to, toName = '', subject, text, html }) {
  if (!env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY is missing');
  }

  const recipient = toName ? { email: to, name: toName } : { email: to };
  const response = await fetch(env.BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: {
        name: env.EMAIL_FROM_NAME,
        email: env.EMAIL_FROM,
      },
      to: [recipient],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${body}`);
  }

  const data = await response.json().catch(() => ({}));
  return { delivered: true, provider: 'brevo', messageId: data.messageId || null };
}

/**
 * Unified email dispatch:
 * - Local / Dev: SMTP via Nodemailer when SMTP_HOST is set.
 * - Live / Prod: Brevo transactional email REST API when BREVO_API_KEY is set.
 * - Fallback: Clean console logger when neither is configured (or during automated tests).
 */
export async function sendEmail({ to, toName = '', subject, text, html }) {
  if (!to || !subject) {
    return { delivered: false, provider: 'none', reason: 'Missing recipient or subject' };
  }

  const provider = env.resolvedEmailProvider;
  const finalHtml = html || buildEmailTemplate({ title: subject, message: text });

  try {
    if (provider === 'brevo') {
      return await sendViaBrevo({ to, toName, subject, text, html: finalHtml });
    }
    if (provider === 'smtp') {
      return await sendViaSmtp({ to, subject, text, html: finalHtml });
    }

    logger.info(`[EMAIL-DEV-TRANSPORT] To: ${to} | Subject: ${subject}`);
    if (env.isDev) {
      logger.info(`[EMAIL-BODY] ${text}`);
    }
    return { delivered: true, provider: 'console' };
  } catch (err) {
    logger.error(`Email dispatch failed via ${provider} to ${to}:`, err.message);
    return { delivered: false, provider, error: err.message };
  }
}

export async function verifyEmailTransport() {
  if (env.resolvedEmailProvider === 'smtp') {
    try {
      await getSmtpTransporter().verify();
      logger.info(`SMTP transport verified (${env.SMTP_HOST}:${env.SMTP_PORT})`);
      return true;
    } catch (err) {
      logger.warn(`SMTP transport verification failed: ${err.message}`);
      return false;
    }
  }
  if (env.resolvedEmailProvider === 'brevo') {
    logger.info(`Brevo email provider active (${env.BREVO_API_URL})`);
    return true;
  }
  logger.info('Email provider: console transport (set SMTP_* for local or BREVO_API_KEY for live)');
  return true;
}

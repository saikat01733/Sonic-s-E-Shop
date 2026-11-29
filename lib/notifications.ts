import nodemailer from 'nodemailer';
import { OrderItem, SiteSettings, NotificationChannelStatus } from '@/lib/types';

const DEFAULT_WHATSAPP_DIGITS = '8801733185830';
const DEFAULT_ADMIN_EMAIL = 'saikatahmmad77@gmail.com';

/**
 * Extract clean international WhatsApp digits (e.g. 8801733185830)
 */
export function resolveWhatsAppDigits(settings?: Partial<SiteSettings>): string {
  const fromEnv = process.env.CALLMEBOT_WHATSAPP_PHONE || process.env.ADMIN_WHATSAPP_NUMBER;
  if (fromEnv) {
    const digits = fromEnv.replace(/\D/g, '');
    if (digits.length >= 11) return digits;
  }

  const fromUrl = settings?.whatsappUrl?.replace(/\D/g, '');
  if (fromUrl && fromUrl.length >= 11) return fromUrl;

  const fromPhone = settings?.supportPhone?.replace(/\D/g, '');
  if (fromPhone) {
    if (fromPhone.startsWith('880')) return fromPhone;
    if (fromPhone.startsWith('01')) return `88${fromPhone}`;
  }

  return DEFAULT_WHATSAPP_DIGITS;
}

/**
 * Resolve Admin destination email address
 */
export function resolveAdminEmail(): string {
  return (
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.ADMIN_EMAIL ||
    DEFAULT_ADMIN_EMAIL
  ).trim();
}

/**
 * Report current notification channel configuration status (no secrets exposed)
 */
export function getNotificationChannelStatus(): NotificationChannelStatus {
  const hasSmtp = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasCallMeBot = Boolean(process.env.CALLMEBOT_API_KEY);
  const hasWaCloud = Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  const hasWebhook = Boolean(process.env.WHATSAPP_WEBHOOK_URL);

  return {
    adminInApp: true,
    emailConfigured: hasSmtp || hasResend,
    emailProvider: hasSmtp ? 'SMTP (Nodemailer)' : hasResend ? 'Resend API' : null,
    adminEmail: resolveAdminEmail(),
    whatsappAutoConfigured: hasCallMeBot || hasWaCloud || hasWebhook,
    whatsappProvider: hasCallMeBot
      ? 'CallMeBot WhatsApp'
      : hasWaCloud
      ? 'Meta WhatsApp Cloud API'
      : hasWebhook
      ? 'WhatsApp Webhook'
      : null,
    whatsappPhone: `+${resolveWhatsAppDigits()}`,
  };
}

/**
 * Format structured order notification text for WhatsApp
 */
export function formatOrderWhatsAppText(order: OrderItem, settings?: Partial<SiteSettings>): string {
  const pkgNames = (order.packages || []).map(p => p.name).join(', ') || 'Package';
  const customLines = Object.entries(order.customData || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `• ${k}: ${v}`)
    .join('\n');

  return [
    `🔔 *New Order - ${settings?.siteName || "Sonic's E-Shop"}*`,
    `🆔 Order ID: *#${order.id}*`,
    `🎮 Game: ${order.gameName}`,
    `📦 Package: ${pkgNames}`,
    `💰 Total: *৳${order.totalAmount}*`,
    `💳 Payment: ${order.paymentMethod} (Trx/Digits: ${order.senderLastDigits})`,
    customLines ? `\n📋 *Player Details:*\n${customLines}` : '',
    `🕒 Time: ${order.date}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Build a clickable wa.me link prefilled with complete order details
 */
export function buildWhatsAppOrderUrl(order: OrderItem, settings?: Partial<SiteSettings>): string {
  const phone = resolveWhatsAppDigits(settings);
  const text = formatOrderWhatsAppText(order, settings);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildOrderEmailHtml(order: OrderItem, settings?: Partial<SiteSettings>, isCustomerCopy = false): string {
  const siteUrl = process.env.SITE_URL || 'https://sonic-s-e-shop.vercel.app';
  const pkgRows = (order.packages || [])
    .map(
      p =>
        `<tr><td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(p.name)}</td><td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#0f172a;">৳${escapeHtml(p.price)}</td></tr>`
    )
    .join('');

  const customRows = Object.entries(order.customData || {})
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;color:#475569;text-transform:capitalize;">${escapeHtml(k)}</td><td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-family:monospace;color:#0f172a;">${escapeHtml(v)}</td></tr>`
    )
    .join('');

  const heading = isCustomerCopy
    ? `Order Confirmation #${escapeHtml(order.id)}`
    : `New Order Received #${escapeHtml(order.id)}`;

  const actionUrl = isCustomerCopy ? `${siteUrl}/orders` : `${siteUrl}/admin?tab=orders`;
  const actionLabel = isCustomerCopy ? 'Track Your Order' : 'Open Admin Live Orders';

  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
    <div style="background:#0f172a;color:#ffffff;padding:20px 24px;border-radius:16px 16px 0 0;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.2px;color:#fb7185;font-weight:800;">${escapeHtml(settings?.siteName || "Sonic's E-Shop")}</div>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;">${heading}</h1>
      <p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">${escapeHtml(order.date)} • Status: <strong>${escapeHtml(order.status)}</strong></p>
    </div>

    <div style="background:#ffffff;padding:20px 24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;">
      <p style="margin:0 0 14px;font-size:14px;"><strong>Game:</strong> ${escapeHtml(order.gameName)}</p>

      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;text-align:left;color:#334155;">Package</th>
            <th style="padding:8px 10px;text-align:right;color:#334155;">Price</th>
          </tr>
        </thead>
        <tbody>${pkgRows}</tbody>
        <tfoot>
          <tr>
            <td style="padding:10px;font-weight:800;font-size:14px;">Total Paid (${escapeHtml(order.paymentMethod)}: ${escapeHtml(order.senderLastDigits)})</td>
            <td style="padding:10px;text-align:right;font-weight:900;font-size:16px;color:#059669;">৳${escapeHtml(order.totalAmount)}</td>
          </tr>
        </tfoot>
      </table>

      ${customRows ? `<h3 style="margin:0 0 8px;font-size:13px;color:#334155;">Player / Account Details</h3><table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">${customRows}</table>` : ''}

      <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:800;font-size:13px;padding:12px 18px;border-radius:10px;">
        ${actionLabel} →
      </a>
    </div>
  </div>`;
}

/**
 * Send order notification emails (Admin + Customer copy if email present)
 */
export async function sendOrderEmailNotification(params: {
  order: OrderItem;
  settings?: Partial<SiteSettings>;
  customerEmail?: string | null;
}): Promise<{ sent: boolean; provider?: string; error?: string; recipients?: string[] }> {
  const { order, settings, customerEmail } = params;
  const adminEmail = resolveAdminEmail();
  const validCustomerEmail =
    customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
      ? customerEmail.trim()
      : null;

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (smtpUser && smtpPass) {
    try {
      const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT || 465);
      const secure = port === 465;

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 6000,
      });

      const fromAddress = process.env.SMTP_FROM?.trim() || `${settings?.siteName || "Sonic's E-Shop"} <${smtpUser}>`;
      const recipients: string[] = [adminEmail];

      await transporter.sendMail({
        from: fromAddress,
        to: adminEmail,
        subject: `🔔 New Order #${order.id} • ${order.gameName} (৳${order.totalAmount})`,
        html: buildOrderEmailHtml(order, settings, false),
      });

      if (validCustomerEmail && validCustomerEmail.toLowerCase() !== adminEmail.toLowerCase()) {
        recipients.push(validCustomerEmail);
        await transporter.sendMail({
          from: fromAddress,
          to: validCustomerEmail,
          subject: `✅ Order Received #${order.id} - ${settings?.siteName || "Sonic's E-Shop"}`,
          html: buildOrderEmailHtml(order, settings, true),
        });
      }

      return { sent: true, provider: 'SMTP', recipients };
    } catch (error: any) {
      console.error('[Notify:Email:SMTP] Failed:', error?.message || error);
      return { sent: false, provider: 'SMTP', error: error?.message || 'SMTP send failed' };
    }
  }

  if (resendKey) {
    try {
      const fromAddress = process.env.RESEND_FROM?.trim() || `${settings?.siteName || "Sonic's E-Shop"} <onboarding@resend.dev>`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [adminEmail],
          subject: `🔔 New Order #${order.id} • ${order.gameName} (৳${order.totalAmount})`,
          html: buildOrderEmailHtml(order, settings, false),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Resend HTTP ${res.status}: ${errBody}`);
      }
      return { sent: true, provider: 'Resend', recipients: [adminEmail] };
    } catch (error: any) {
      console.error('[Notify:Email:Resend] Failed:', error?.message || error);
      return { sent: false, provider: 'Resend', error: error?.message || 'Resend send failed' };
    }
  }

  return {
    sent: false,
    error: 'Email provider not configured (set SMTP_USER + SMTP_PASS or RESEND_API_KEY)',
  };
}

/**
 * Send automatic WhatsApp notification to Admin (+880 1733-185830) if configured
 */
export async function sendOrderWhatsAppNotification(params: {
  order: OrderItem;
  settings?: Partial<SiteSettings>;
}): Promise<{ sent: boolean; provider?: string; error?: string; fallbackUrl: string }> {
  const { order, settings } = params;
  const fallbackUrl = buildWhatsAppOrderUrl(order, settings);
  const text = formatOrderWhatsAppText(order, settings);
  const phone = resolveWhatsAppDigits(settings);

  // 1. CallMeBot Free WhatsApp API
  const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
  if (callMeBotKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(callMeBotKey)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) {
        throw new Error(`CallMeBot HTTP ${res.status}`);
      }
      return { sent: true, provider: 'CallMeBot', fallbackUrl };
    } catch (error: any) {
      console.error('[Notify:WhatsApp:CallMeBot] Failed:', error?.message || error);
      return { sent: false, provider: 'CallMeBot', error: error?.message, fallbackUrl };
    }
  }

  // 2. Meta WhatsApp Business Cloud API
  const waToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (waToken && waPhoneId) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phone,
          type: 'text',
          text: { body: text },
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`WhatsApp Cloud HTTP ${res.status}: ${body}`);
      }
      return { sent: true, provider: 'WhatsApp Cloud API', fallbackUrl };
    } catch (error: any) {
      console.error('[Notify:WhatsApp:Cloud] Failed:', error?.message || error);
      return { sent: false, provider: 'WhatsApp Cloud API', error: error?.message, fallbackUrl };
    }
  }

  // 3. Custom Webhook URL
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          orderId: order.id,
          gameName: order.gameName,
          totalAmount: order.totalAmount,
          paymentMethod: order.paymentMethod,
          message: text,
          order,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) {
        throw new Error(`Webhook HTTP ${res.status}`);
      }
      return { sent: true, provider: 'Webhook', fallbackUrl };
    } catch (error: any) {
      console.error('[Notify:WhatsApp:Webhook] Failed:', error?.message || error);
      return { sent: false, provider: 'Webhook', error: error?.message, fallbackUrl };
    }
  }

  return {
    sent: false,
    error: 'Auto WhatsApp bot key not set (using interactive wa.me fallback)',
    fallbackUrl,
  };
}

/**
 * Dispatch Email + WhatsApp order alerts in parallel without failing checkout
 */
export async function dispatchOrderNotifications(params: {
  order: OrderItem;
  settings?: Partial<SiteSettings>;
  customerEmail?: string | null;
}) {
  const [emailResult, whatsappResult] = await Promise.allSettled([
    sendOrderEmailNotification(params),
    sendOrderWhatsAppNotification(params),
  ]);

  const email: { sent: boolean; provider?: string; error?: string; recipients?: string[] } =
    emailResult.status === 'fulfilled'
      ? emailResult.value
      : { sent: false, error: emailResult.reason?.message || 'Unexpected error' };

  const whatsapp: { sent: boolean; provider?: string; error?: string; fallbackUrl: string } =
    whatsappResult.status === 'fulfilled'
      ? whatsappResult.value
      : {
          sent: false,
          error: whatsappResult.reason?.message || 'Unexpected error',
          fallbackUrl: buildWhatsAppOrderUrl(params.order, params.settings),
        };

  console.info(
    `[OrderNotify] #${params.order.id} | Email: ${email.sent ? `SENT (${email.provider})` : email.error} | WhatsApp: ${whatsapp.sent ? `SENT (${whatsapp.provider})` : whatsapp.error}`
  );

  return {
    adminInApp: true,
    email,
    whatsapp,
  };
}

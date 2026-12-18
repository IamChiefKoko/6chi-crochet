/**
 * Generic safe email sender via Resend HTTPS API (avoids Render SMTP hangs/blocks).
 */
async function sendMail({ to, subject, html }) {
  try {
    if (!to) return false;

    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is not set; email not sent.');
      return false;
    }

    const from = process.env.EMAIL_FROM || '6Chi Crochet <onboarding@resend.dev>';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to, subject, html }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error('Resend API error:', res.status, errText);
        return false;
      }
      return true;
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    console.error('Email send failed:', err.message);
    return false;
  }
}

/**
 * Send order status / payment confirmation email to the customer.
 */
async function sendOrderStatusEmail({ to, name, orderId, shortId, status, total }) {
  const baseUrl = process.env.BASE_URL || 'https://6chicrochet.com.ng';
  const orderUrl = `${baseUrl}/order/${orderId}`;

  const messages = {
    Pending: 'Thank you for placing your order! Please complete your payment to begin processing.',
    Paid: 'Your payment has been confirmed! We will start preparing your handcrafted piece(s) shortly.',
    Processing: 'Good news! Your order is currently being prepared by our team.',
    Shipped: 'Your order is on the way! Our delivery partner will reach out to you soon.',
    Delivered: 'Your order has been delivered. Thank you for shopping with 6Chi Crochet!',
    Cancelled: 'Your order has been cancelled. If you have any questions, please reply to this email.',
  };

  const bodyText = messages[status] || `Your order status has been updated to: ${status}.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; background: #FAF8F5; padding: 24px; border-radius: 12px; border: 1px solid #E6E0D8;">
      <h2 style="color: #3B0E68; margin-top: 0;">6CHI CROCHET</h2>
      <p>Hi ${name || 'there'},</p>
      <p>${bodyText}</p>
      <div style="background: #FFFFFF; padding: 16px; border-radius: 8px; border: 1px solid #E6E0D8; margin: 20px 0;">
        <p style="margin: 4px 0;"><strong>Order Number:</strong> #${shortId}</p>
        <p style="margin: 4px 0;"><strong>Status:</strong> ${status}</p>
        <p style="margin: 4px 0;"><strong>Total:</strong> ₦${Number(total || 0).toLocaleString()}</p>
      </div>
      <p>
        <a href="${orderUrl}" style="display: inline-block; background: #3B0E68; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 6px; font-weight: bold;">
          Track Your Order
        </a>
      </p>
      <p style="color: #5A6475; font-size: 12px; margin-top: 24px;">
        Handcrafted with passion &amp; excellence — 6Chi Crochet
      </p>
    </div>
  `;

  return sendMail({
    to,
    subject: `Order #${shortId} Update: ${status} — 6Chi Crochet`,
    html,
  });
}

/**
 * Send password reset link to the customer.
 */
async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; background: #FAF8F5; padding: 24px; border-radius: 12px; border: 1px solid #E6E0D8;">
      <h2 style="color: #3B0E68; margin-top: 0;">6CHI CROCHET</h2>
      <p>Hi ${name || 'there'},</p>
      <p>We received a request to reset your password. Click the button below to choose a new one:</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #3B0E68; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 6px; font-weight: bold;">
          Reset Password
        </a>
      </p>
      <p style="color: #5A6475; font-size: 13px;">This link will expire in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  return sendMail({
    to,
    subject: 'Reset your password — 6Chi Crochet',
    html,
  });
}

/**
 * Notify the store admin when a new order is paid.
 */
async function sendAdminNewOrderEmail({ orderId, shortId, customerName, customerEmail, total }) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  if (!adminEmail) return false;

  const baseUrl = process.env.BASE_URL || 'https://6chicrochet.com.ng';
  const adminOrderUrl = `${baseUrl}/admin/orders/${orderId}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0F172A; background: #FAF8F5; padding: 24px; border-radius: 12px; border: 1px solid #E6E0D8;">
      <h2 style="color: #3B0E68; margin-top: 0;">New Paid Order!</h2>
      <p>You have received a new paid order on <strong>6Chi Crochet</strong>.</p>
      <div style="background: #FFFFFF; padding: 16px; border-radius: 8px; border: 1px solid #E6E0D8; margin: 20px 0;">
        <p style="margin: 4px 0;"><strong>Order Number:</strong> #${shortId}</p>
        <p style="margin: 4px 0;"><strong>Customer:</strong> ${customerName || 'Guest'} (${customerEmail || 'N/A'})</p>
        <p style="margin: 4px 0;"><strong>Total Paid:</strong> ₦${Number(total || 0).toLocaleString()}</p>
      </div>
      <p>
        <a href="${adminOrderUrl}" style="display: inline-block; background: #3B0E68; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 6px; font-weight: bold;">
          View Order in Admin
        </a>
      </p>
    </div>
  `;

  return sendMail({
    to: adminEmail,
    subject: `New Paid Order #${shortId} — ₦${Number(total || 0).toLocaleString()}`,
    html,
  });
}

module.exports = {
  sendMail,
  sendOrderStatusEmail,
  sendPasswordResetEmail,
  sendAdminNewOrderEmail,
};
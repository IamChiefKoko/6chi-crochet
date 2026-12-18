const PAYSTACK_BASE_URL = 'https://api.paystack.co';

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error('PAYSTACK_SECRET_KEY is missing in environment variables.');
  }
  return key;
}

/**
 * Initialize a Paystack transaction.
 * @param {Object} params
 * @param {string} params.email - Customer email address
 * @param {number} params.amountNgn - Total amount in Naira (converted to kobo internally)
 * @param {string} params.reference - Unique order/payment reference
 * @param {string} params.callbackUrl - URL Paystack redirects to after payment
 * @param {Object} [params.metadata] - Extra metadata (e.g., orderId)
 */
async function initializeTransaction({ email, amountNgn, reference, callbackUrl, metadata = {} }) {
  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount: Math.round(Number(amountNgn) * 100), // Paystack expects kobo
      currency: 'NGN',
      reference,
      callback_url: callbackUrl,
      metadata,
    }),
  });

  const payload = await response.json();
  if (!response.ok || !payload.status) {
    throw new Error(payload.message || 'Failed to initialize Paystack transaction.');
  }
  return payload.data; // { authorization_url, access_code, reference }
}

/**
 * Verify a Paystack transaction by its reference.
 * @param {string} reference
 */
async function verifyTransaction(reference) {
  const response = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${getSecretKey()}`,
      },
    }
  );

  const payload = await response.json();
  if (!response.ok || !payload.status) {
    throw new Error(payload.message || 'Failed to verify Paystack transaction.');
  }
  return payload.data;
}

module.exports = {
  initializeTransaction,
  verifyTransaction,
};
const { createHmac, timingSafeEqual } = require('node:crypto');

const DEFAULT_BASE_URL = 'https://www.makecrypto.io';

function firstString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') {
      return value.trim();
    }
  }
  return '';
}

function contextKey(context, key) {
  return context && context.keys && typeof context.keys[key] === 'string' ? context.keys[key] : '';
}

function makePayCredentials(properties = {}, context = {}) {
  const baseUrl = firstString(
    contextKey(context, 'MakePay Base URL'),
    properties.base_url,
    properties.makepay_base_url,
    DEFAULT_BASE_URL,
  ).replace(/\/+$/, '');

  return {
    baseUrl,
    keyId: firstString(
      contextKey(context, 'MakePay Key ID'),
      properties.key_id,
      properties.makepay_key_id,
    ),
    keySecret: firstString(
      contextKey(context, 'MakePay Key Secret'),
      properties.key_secret,
      properties.makepay_key_secret,
    ),
    webhookSecret: firstString(
      contextKey(context, 'MakePay Webhook Secret'),
      properties.webhook_secret,
      properties.makepay_webhook_secret,
    ),
  };
}

function parseJson(value, fallback = {}) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value === 'object') {
    return value;
  }
  try {
    return JSON.parse(String(value));
  } catch (error) {
    throw new Error(`Invalid JSON value: ${error.message}`);
  }
}

function cleanObject(value) {
  if (Array.isArray(value)) {
    return value.map(cleanObject).filter((item) => item !== undefined);
  }
  if (value && typeof value === 'object') {
    const output = {};
    for (const [key, child] of Object.entries(value)) {
      const cleaned = cleanObject(child);
      if (cleaned !== undefined && cleaned !== '') {
        output[key] = cleaned;
      }
    }
    return output;
  }
  if (value === undefined || value === null) {
    return undefined;
  }
  return value;
}

function bool(value, fallback = false) {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    if (['true', 'yes', '1'].includes(value.toLowerCase())) {
      return true;
    }
    if (['false', 'no', '0'].includes(value.toLowerCase())) {
      return false;
    }
  }
  return fallback;
}

async function makePayRequest({ method, path, body, properties = {}, context = {} }) {
  const credentials = makePayCredentials(properties, context);
  if (!credentials.keyId || !credentials.keySecret) {
    throw new Error('MakePay API credentials are not configured.');
  }

  const response = await fetch(`${credentials.baseUrl}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-MakeCrypto-Key-Id': credentials.keyId,
      'X-MakeCrypto-Key-Secret': credentials.keySecret,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  const json = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const message = json && (json.message || json.error) ? json.message || json.error : 'MakePay request failed.';
    throw new Error(message);
  }

  return json;
}

function normalizePaymentLink(response) {
  const link = response && response.paymentLink && typeof response.paymentLink === 'object'
    ? response.paymentLink
    : response;
  return link && typeof link === 'object' ? link : {};
}

function extractPaymentLinkUid(event) {
  const data = event && event.data && typeof event.data === 'object' ? event.data : {};
  const paymentLink = event && event.paymentLink && typeof event.paymentLink === 'object' ? event.paymentLink : {};
  const nested = data.paymentLink && typeof data.paymentLink === 'object' ? data.paymentLink : {};

  return firstString(
    paymentLink.uid,
    paymentLink.id,
    nested.uid,
    nested.id,
    data.paymentLinkUid,
    data.payment_link_uid,
    event && event.uid,
    event && event.id,
  );
}

function extractEventType(event) {
  const data = event && event.data && typeof event.data === 'object' ? event.data : {};
  const nestedEvent = event && event.event && typeof event.event === 'object' ? event.event : {};
  return firstString(event && event.type, nestedEvent.type, data.status, data.paymentStatus);
}

function verifyMakePaySignature(rawBody, signatureHeader, secret, toleranceSeconds = 300) {
  if (!rawBody || !signatureHeader || !secret) {
    return false;
  }

  const parts = Object.fromEntries(
    String(signatureHeader).split(',').map((part) => {
      const [key, value] = part.trim().split('=');
      return [key, value];
    }),
  );

  if (!parts.t || !parts.v1 || !/^[a-f0-9]+$/i.test(parts.v1)) {
    return false;
  }

  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return false;
  }

  if (toleranceSeconds > 0 && Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSeconds) {
    return false;
  }

  const expected = createHmac('sha256', secret).update(`${parts.t}.${rawBody}`).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const actualBuffer = Buffer.from(parts.v1, 'hex');

  return expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
}

module.exports = {
  DEFAULT_BASE_URL,
  bool,
  cleanObject,
  extractEventType,
  extractPaymentLinkUid,
  makePayCredentials,
  makePayRequest,
  normalizePaymentLink,
  parseJson,
  verifyMakePaySignature,
};


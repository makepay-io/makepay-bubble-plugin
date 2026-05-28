const {
  extractEventType,
  extractPaymentLinkUid,
  makePayCredentials,
  parseJson,
  verifyMakePaySignature,
} = require('../shared/makepay');

module.exports = async function verifyWebhookSignature(properties = {}, context = {}) {
  const rawBody = String(properties.raw_body || '');
  const signature = properties.signature_header || properties.x_makepay_signature || '';
  const secret = makePayCredentials(properties, context).webhookSecret;
  const tolerance = Number(properties.tolerance_seconds || 300);
  const valid = verifyMakePaySignature(rawBody, signature, secret, tolerance);
  const payload = valid ? parseJson(rawBody, {}) : {};

  return {
    valid,
    event_type: valid ? extractEventType(payload) : '',
    payment_link_uid: valid ? extractPaymentLinkUid(payload) : '',
    raw_payload: valid ? JSON.stringify(payload) : '',
  };
};


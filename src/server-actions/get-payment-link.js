const { makePayRequest, normalizePaymentLink } = require('../shared/makepay');

module.exports = async function getPaymentLink(properties = {}, context = {}) {
  const uid = String(properties.uid || properties.payment_link_uid || '').trim();
  if (!uid) {
    throw new Error('Payment link UID is required.');
  }

  const response = await makePayRequest({
    method: 'GET',
    path: `/api/partner/v1/makepay/payment-links/${encodeURIComponent(uid)}`,
    properties,
    context,
  });
  const link = normalizePaymentLink(response);

  return {
    uid: link.uid || link.id || uid,
    checkout_url: link.checkoutUrl || '',
    public_url: link.publicUrl || '',
    status: link.status || '',
    raw_response: JSON.stringify(response),
  };
};


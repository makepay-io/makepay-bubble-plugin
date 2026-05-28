const { bool, cleanObject, makePayRequest, normalizePaymentLink, parseJson } = require('../shared/makepay');

module.exports = async function createPaymentLink(properties = {}, context = {}) {
  const payload = cleanObject({
    title: properties.title,
    description: properties.description,
    amount: properties.amount,
    currency: properties.currency,
    orderId: properties.external_id || properties.order_id,
    customerEmail: properties.customer_email,
    returnUrl: properties.return_url,
    successUrl: properties.success_url || properties.return_url,
    failureUrl: properties.failure_url,
    metadata: parseJson(properties.metadata_json, {}),
  });

  const response = await makePayRequest({
    method: 'POST',
    path: '/api/partner/v1/makepay/payment-links',
    body: {
      status: properties.status || 'active',
      sendPaymentRequestEmail: bool(properties.send_payment_request_email, true),
      payload,
    },
    properties,
    context,
  });

  const link = normalizePaymentLink(response);

  return {
    uid: link.uid || link.id || '',
    checkout_url: link.checkoutUrl || '',
    public_url: link.publicUrl || '',
    status: link.status || '',
    raw_response: JSON.stringify(response),
  };
};


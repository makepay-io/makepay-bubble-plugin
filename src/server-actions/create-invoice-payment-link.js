const { bool, makePayRequest, normalizePaymentLink } = require('../shared/makepay');

module.exports = async function createInvoicePaymentLink(properties = {}, context = {}) {
  const invoiceId = String(properties.invoice_id || '').trim();
  if (!invoiceId) {
    throw new Error('Invoice ID is required.');
  }

  const response = await makePayRequest({
    method: 'POST',
    path: `/api/partner/v1/makepay/bookkeeping/invoices/${encodeURIComponent(invoiceId)}/payment-link`,
    body: {
      status: properties.status || 'active',
      sendPaymentRequestEmail: bool(properties.send_payment_request_email, true),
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


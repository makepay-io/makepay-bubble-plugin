const { cleanObject, makePayRequest, parseJson } = require('../shared/makepay');

module.exports = async function createBookkeepingInvoice(properties = {}, context = {}) {
  const body = cleanObject({
    customerId: properties.customer_id,
    customerEmail: properties.customer_email,
    customerName: properties.customer_name,
    externalId: properties.external_id,
    currency: properties.currency,
    amount: properties.amount,
    dueDate: properties.due_date,
    lineItems: parseJson(properties.line_items_json, []),
    metadata: parseJson(properties.metadata_json, {}),
  });

  const response = await makePayRequest({
    method: 'POST',
    path: '/api/partner/v1/makepay/bookkeeping/invoices',
    body,
    properties,
    context,
  });

  return {
    invoice_id: response.id || response.uid || response.invoiceId || '',
    status: response.status || '',
    raw_response: JSON.stringify(response),
  };
};


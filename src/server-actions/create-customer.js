const { cleanObject, makePayRequest, parseJson } = require('../shared/makepay');

module.exports = async function createCustomer(properties = {}, context = {}) {
  const body = cleanObject({
    id: properties.customer_id,
    email: properties.email,
    name: properties.name,
    phone: properties.phone,
    metadata: parseJson(properties.metadata_json, {}),
  });

  const response = await makePayRequest({
    method: 'POST',
    path: '/api/partner/v1/makepay/customers',
    body,
    properties,
    context,
  });

  return {
    customer_id: response.id || response.uid || response.customerId || '',
    raw_response: JSON.stringify(response),
  };
};


const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const test = require('node:test');

const createPaymentLink = require('../src/server-actions/create-payment-link');
const verifyWebhookSignature = require('../src/server-actions/verify-webhook-signature');

test('create payment link sends partner API request with private headers', async () => {
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://www.makecrypto.io/api/partner/v1/makepay/payment-links');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['X-MakeCrypto-Key-Id'], 'mk_test');
    assert.equal(options.headers['X-MakeCrypto-Key-Secret'], 'mksec_test');

    const body = JSON.parse(options.body);
    assert.equal(body.status, 'active');
    assert.equal(body.payload.currency, 'USD');
    assert.equal(body.payload.metadata.platform, 'bubble');

    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        paymentLink: {
          uid: 'pay_123',
          checkoutUrl: 'https://makepay.io/payment/pay_123',
          status: 'active',
        },
      }),
    };
  };

  try {
    const result = await createPaymentLink({
      amount: '19.95',
      currency: 'USD',
      title: 'Order 123',
      metadata_json: '{"platform":"bubble"}',
    }, {
      keys: {
        'MakePay Key ID': 'mk_test',
        'MakePay Key Secret': 'mksec_test',
      },
    });

    assert.equal(result.uid, 'pay_123');
    assert.equal(result.checkout_url, 'https://makepay.io/payment/pay_123');
  } finally {
    global.fetch = originalFetch;
  }
});

test('verify webhook signature returns event metadata', async () => {
  const rawBody = JSON.stringify({
    type: 'payment.paid',
    data: {
      paymentLinkUid: 'pay_123',
    },
  });
  const timestamp = Math.floor(Date.now() / 1000);
  const digest = createHmac('sha256', 'whsec_test').update(`${timestamp}.${rawBody}`).digest('hex');

  const result = await verifyWebhookSignature({
    raw_body: rawBody,
    signature_header: `t=${timestamp},v1=${digest}`,
  }, {
    keys: {
      'MakePay Webhook Secret': 'whsec_test',
    },
  });

  assert.equal(result.valid, true);
  assert.equal(result.event_type, 'payment.paid');
  assert.equal(result.payment_link_uid, 'pay_123');
});


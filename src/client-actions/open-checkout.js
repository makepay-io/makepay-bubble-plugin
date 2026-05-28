module.exports = function openCheckout(properties = {}) {
  const url = String(properties.checkout_url || properties.public_url || '').trim();
  const target = String(properties.target || '_self').trim();

  if (!url) {
    throw new Error('Checkout URL is required.');
  }

  if (typeof window !== 'undefined' && window.open) {
    window.open(url, target);
  }

  return { opened: true };
};


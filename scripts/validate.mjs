import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

const requiredFiles = [
  'README.md',
  'package.json',
  'bubble/plugin-blueprint.json',
  'bubble/api-connector-calls.json',
  'src/shared/makepay.js',
  'src/server-actions/create-payment-link.js',
  'src/server-actions/get-payment-link.js',
  'src/server-actions/create-customer.js',
  'src/server-actions/create-bookkeeping-invoice.js',
  'src/server-actions/create-invoice-payment-link.js',
  'src/server-actions/verify-webhook-signature.js',
  'src/client-actions/open-checkout.js',
  'docs/SETUP.md',
  'docs/ROADMAP.md',
  'docs/REPOSITORY_PROTECTION.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  '.github/workflows/validate.yml',
  '.github/dependabot.yml',
];

const forbidden = [
  new RegExp('Jo' + 'zef', 'i'),
  new RegExp('orange' + 'btc', 'i'),
  new RegExp('vcp' + '_[A-Za-z0-9]+'),
  new RegExp('sbp' + '_[A-Za-z0-9]+'),
  new RegExp('Payments' + '2025'),
];

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules', 'dist'].includes(name)) {
      continue;
    }
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      entries.push(...walk(path));
    } else {
      entries.push(path);
    }
  }
  return entries;
}

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing required file: ${file}`);
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.name !== '@makepay/bubble-plugin') {
  throw new Error('Unexpected package name.');
}

const blueprint = JSON.parse(readFileSync(join(root, 'bubble/plugin-blueprint.json'), 'utf8'));
if (blueprint.pluginApiVersion !== 4) {
  throw new Error('Bubble plugin API version must be 4.');
}
for (const action of blueprint.actions) {
  if (!existsSync(join(root, action.file))) {
    throw new Error(`Blueprint references missing action file: ${action.file}`);
  }
}

const shared = readFileSync(join(root, 'src/shared/makepay.js'), 'utf8');
for (const needle of ['X-MakeCrypto-Key-Id', 'X-MakeCrypto-Key-Secret', 'verifyMakePaySignature']) {
  if (!shared.includes(needle)) {
    throw new Error(`Shared MakePay helper is missing ${needle}`);
  }
}

for (const path of walk(root)) {
  const rel = relative(root, path);
  if (/\.(png|jpg|jpeg|gif|webp|zip|tar|gz)$/i.test(rel)) {
    continue;
  }
  const content = readFileSync(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      throw new Error(`Forbidden identifier or secret-like value found in ${rel}`);
    }
  }
}

console.log('MakePay Bubble plugin validation passed.');


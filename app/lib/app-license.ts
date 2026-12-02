import { createHash, createPublicKey, sign } from 'node:crypto';
import type { AppLicenseProductId } from '@/app/lib/app-license-catalog';

export const APP_LICENSE_PRICE_VND = 299_000;
export const APP_LICENSE_PRODUCTS = {
  'gumballz-ai-studio': {
    prefix: 'GumballZ-',
    publicKey: '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA4FkzO+emkJMX3QDyk08D1MGtPIxxXsJLFbTcqQrbuuk=\n-----END PUBLIC KEY-----\n',
    privateKeyEnv: 'GZ_AI_STUDIO_LICENSE_PRIVATE_KEY',
    title: 'GumballZ AI Studio',
  },
  'gumballz-tiktok-shop-manager': {
    prefix: 'GumballZ-TT-',
    publicKey: '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEArsWCfuZhon19hf6gdHm4Inp86QsHnMU7ZG/YU+7kGZI=\n-----END PUBLIC KEY-----\n',
    privateKeyEnv: 'GZ_TIKTOK_SHOP_LICENSE_PRIVATE_KEY',
    title: 'GumballZ TikTok Shop Manager',
  },
} as const;

export function isAppLicenseProduct(value: unknown): value is AppLicenseProductId {
  return typeof value === 'string' && Object.hasOwn(APP_LICENSE_PRODUCTS, value);
}

export function isSupportedMachineId(value: unknown): value is string {
  return typeof value === 'string'
    && /^GBZ-(?:WIN|MAC|LNX)-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/i.test(value.trim());
}

function readPrivateKey(envName: string, expectedPublicKey: string) {
  const value = process.env[envName];
  if (!value) throw new Error(`License signing is not configured (${envName}).`);
  const pem = value.includes('BEGIN')
    ? value.replace(/\\n/g, '\n')
    : Buffer.from(value, 'base64').toString('utf8');
  const actualPublicKey = createPublicKey(pem).export({ type: 'spki', format: 'pem' }).toString();
  if (actualPublicKey !== expectedPublicKey) throw new Error(`Configured ${envName} does not match the app's embedded public key.`);
  return pem;
}

export function issueAppLicenseKey(input: {
  productId: AppLicenseProductId;
  machineId: string;
  issuedAt: number;
}) {
  const product = APP_LICENSE_PRODUCTS[input.productId];
  const machineId = input.machineId.trim().toUpperCase();
  if (!isSupportedMachineId(machineId)) throw new Error('Invalid machine ID.');
  if (!Number.isSafeInteger(input.issuedAt) || input.issuedAt <= 0) throw new Error('Invalid license issue timestamp.');

  const fingerprint = createHash('md5')
    .update(`GumballZ-${input.issuedAt}-${machineId}`, 'utf8')
    .digest('hex')
    .slice(0, 16);
  const payload = {
    m: machineId,
    e: 0,
    c: 'GumballZ Web Store',
    p: 'Perpetual',
    i: input.issuedAt,
    h: fingerprint,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const privateKey = readPrivateKey(product.privateKeyEnv, product.publicKey);
  const signature = sign(null, Buffer.from(encoded, 'utf8'), privateKey).toString('base64url');
  return `${product.prefix}${encoded}.${signature}`;
}

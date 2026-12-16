/**
 * Cloudflare R2 S3 Client
 *
 * Tek bir yerden yapılandırılır, tüm API route'ları bu modülden import eder.
 * Credential'lar SADECE environment variable'lardan okunur.
 *
 * Gerekli env değişkenleri:
 *   R2_ACCOUNT_ID
 *   R2_ACCESS_KEY_ID
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET_NAME
 */

import { S3Client } from '@aws-sdk/client-s3';
import { DEFAULT_R2_PUBLIC_URL } from '@/lib/assets';

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

let _client: S3Client | null = null;

export function getR2Client(): S3Client {
  if (!_client) {
    _client = new S3Client({
      region: 'auto',
      endpoint: `https://${getRequiredEnv('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: getRequiredEnv('R2_ACCESS_KEY_ID'),
        secretAccessKey: getRequiredEnv('R2_SECRET_ACCESS_KEY'),
      },
    });
  }
  return _client;
}

export function getR2Bucket(): string {
  return getRequiredEnv('R2_BUCKET_NAME');
}

/**
 * R2 public domain'i (örn. https://pub-xxxx.r2.dev). Sondaki / temizlenir.
 * Vercel'de R2_PUBLIC_URL eksik olsa bile varsayılan public R2 domain'ine düşer;
 * böylece yükleme (/api/upload) ve görsel çözümleme asla 500 hatası vermez.
 */
export function getR2PublicUrl(): string {
  const value =
    process.env.R2_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    DEFAULT_R2_PUBLIC_URL;
  return value.replace(/\/+$/, '');
}

export function buildR2PublicUrl(key: string): string {
  return `${getR2PublicUrl()}/${key.replace(/^\/+/, '')}`;
}

/**
 * DB'de eski kayıtlardan kalan /api/images/<key> veya /images/<path>
 * adreslerini doğrudan R2 public adresine çevirir. Diğer adresler korunur.
 * Bu sayede hiçbir görsel Vercel Compute veya Vercel Static üzerinden geçmez.
 */
export function resolveImageUrl(image?: string | null): string {
  if (!image) return '';

  const value = image.trim();
  const base = getR2PublicUrl();

  const proxyMatch = value.match(/^(?:https?:\/\/[^/]+)?\/api\/images\/(.+)$/);
  if (proxyMatch) {
    return `${base}/${proxyMatch[1]}`;
  }

  if (value.startsWith('/images/')) {
    return `${base}${value}`;
  }

  return value;
}


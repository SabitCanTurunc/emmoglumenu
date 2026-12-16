/**
 * Statik görseller için R2 public URL üretici.
 *
 * public/ altındaki dosyalar `upload-static-to-r2.js` ile R2'ye aynı
 * klasör yapısıyla yüklenir (örn. public/images/x.png -> images/x.png).
 * Bu yardımcı, "/images/..." yollarını doğrudan R2 adresine çevirir.
 *
 * NEXT_PUBLIC_R2_PUBLIC_URL verilirse o kullanılır; aksi halde projede
 * kullanılan public R2 domain'i fallback olarak kullanılır.
 */

export const DEFAULT_R2_PUBLIC_URL = 'https://pub-298ffe16269143d287a49f839a95013a.r2.dev';

export const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  DEFAULT_R2_PUBLIC_URL
).replace(/\/+$/, '');

export function r2Asset(path: string): string {
  if (!path) return '';
  if (/^(?:https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${R2_PUBLIC_BASE}/${path.replace(/^\/+/, '')}`;
}

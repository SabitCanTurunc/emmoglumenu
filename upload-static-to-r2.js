/**
 * public/ altındaki statik görselleri Cloudflare R2'ye yükler.
 *
 * Vercel Fast Data Transfer kotasını korumak için logolar, galeri ve hero
 * görselleri Vercel yerine R2 public domain'inden servis edilir.
 *
 * Kullanım:
 *   node upload-static-to-r2.js          # yükle
 *   node upload-static-to-r2.js --dry-run # sadece listele
 */

const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
require('dotenv').config({ path: '.env' });

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
const SOURCE_DIR = path.join(__dirname, 'public');
const DRY_RUN = process.argv.includes('--dry-run');

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

async function main() {
  if (!DRY_RUN) {
    if (!BUCKET || !PUBLIC_URL) {
      throw new Error('R2_BUCKET_NAME ve R2_PUBLIC_URL env değişkenleri gerekli.');
    }

    if (!fs.existsSync(SOURCE_DIR)) {
      throw new Error(`Klasör bulunamadı: ${SOURCE_DIR}`);
    }
  }

  const files = walk(SOURCE_DIR).filter((file) => MIME_TYPES[path.extname(file).toLowerCase()]);
  console.log(`${files.length} görsel ${DRY_RUN ? 'listeleniyor' : 'R2\'ye yükleniyor'}...\n`);

  let totalBytes = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const relative = path.relative(SOURCE_DIR, file).split(path.sep).join('/');
    const key = relative; // örn. images/gallery/2-32-scaled.jpg
    const ext = path.extname(file).toLowerCase();
    const size = fs.statSync(file).size;
    totalBytes += size;

    console.log(`[${i + 1}/${files.length}] ${key} (${(size / 1024).toFixed(0)} KB)`);

    if (DRY_RUN) continue;

    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: fs.readFileSync(file),
        ContentType: MIME_TYPES[ext],
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
  }

  console.log(`\nToplam: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  if (!DRY_RUN) {
    console.log(`✅ Tamamlandı. Public URL: ${PUBLIC_URL}/{key}`);
  }
}

main().catch((err) => {
  console.error('❌ Hata:', err.message);
  process.exit(1);
});

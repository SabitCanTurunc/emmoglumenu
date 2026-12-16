import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getR2Client, getR2Bucket, buildR2PublicUrl } from '@/lib/r2';
import path from 'path';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const type = formData.get('type') as string; // "category" or "product"

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Dosya boyutu 5 MB sınırını aşıyor' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Güvenli dosya adı ve uzantı oluşturma
    let ext = path.extname(file.name || '').toLowerCase();
    if (!ext || ext.length < 2) {
      const mime = file.type || '';
      if (mime.includes('png')) ext = '.png';
      else if (mime.includes('webp')) ext = '.webp';
      else if (mime.includes('gif')) ext = '.gif';
      else ext = '.jpg';
    }

    const folder = type === 'category' ? 'categories' : 'products';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const key = `${folder}/${uniqueName}`;

    await getR2Client().send(
      new PutObjectCommand({
        Bucket: getR2Bucket(),
        Key: key,
        Body: buffer,
        ContentType: file.type || 'image/jpeg',
        // Dosya adı her yüklemede unique olduğu için içerik değişmez;
        // tarayıcı ve CDN bir yıl boyunca önbelleğe alabilir.
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    // Proxy (/api/images/...) yerine doğrudan R2 public adresi döndürülür.
    const publicUrl = buildR2PublicUrl(key);

    return NextResponse.json({ url: publicUrl });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Upload failed';
    console.error('[/api/upload] R2 upload error:', message);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

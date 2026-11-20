import { NextResponse } from 'next/server';
import { buildR2PublicUrl } from '@/lib/r2';

/**
 * Eski kayıtlarda kalan /api/images/<key> adresleri için geriye dönük uyumluluk.
 *
 * Görsel bytes'ı Vercel üzerinden stream ETMEK yerine 308 ile doğrudan
 * Cloudflare R2 public adresine yönlendiriyoruz. Böylece Fast Data Transfer
 * kotası harcanmaz; tarayıcı görseli R2'den indirir.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await params;
    if (!pathSegments?.length) {
      return new NextResponse('Not found', { status: 404 });
    }

    const key = pathSegments.join('/');
    return NextResponse.redirect(buildR2PublicUrl(key), {
      status: 308,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: any) {
    console.error('[/api/images] R2 redirect failed:', error?.message);
    return new NextResponse('Internal error', { status: 500 });
  }
}

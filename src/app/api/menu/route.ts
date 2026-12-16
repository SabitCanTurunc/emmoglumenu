import { NextResponse } from 'next/server';
import { getMenuTree } from '@/lib/menu';

// Statik/ISR önbellekleme: admin panelinden güncelleme yapıldığında revalidateMenu() ile temizlenir.
export const revalidate = 3600;

// Herkese açık menü: ana kategoriler -> alt kategoriler -> ürünler (gizli olanlar hariç)
export async function GET() {
  try {
    const data = await getMenuTree();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching menu from DB:', error);
    return NextResponse.json({ error: 'Failed to fetch menu data' }, { status: 500 });
  }
}

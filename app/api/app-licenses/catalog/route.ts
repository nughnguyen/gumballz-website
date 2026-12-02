import { NextResponse } from 'next/server';
import { APP_LICENSE_PRODUCTS } from '@/app/lib/app-license-catalog';
import { getAppLicenseCatalog } from '@/app/utils/appLicenseCatalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const catalog = await getAppLicenseCatalog();
    const products = Object.entries(catalog.products).map(([id, config]) => ({
      id,
      title: APP_LICENSE_PRODUCTS[id as keyof typeof APP_LICENSE_PRODUCTS].title,
      ...config,
    }));
    return NextResponse.json({ success: true, products }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('App license catalog load failed:', error);
    return NextResponse.json({ success: false, error: 'License catalog is temporarily unavailable.' }, { status: 503 });
  }
}

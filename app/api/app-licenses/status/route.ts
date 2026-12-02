import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { serverSupabase } from '@/app/utils/supabaseServer';
import { getAuthenticatedUser } from '@/app/utils/adminAuth';
import { rateLimitResponse } from '@/app/utils/rateLimit';
import { checkAppLicenseRateLimit } from '@/app/utils/appLicenseRateLimit';
import { isAppLicenseProduct, issueAppLicenseKey } from '@/app/lib/app-license';
import { APP_LICENSE_PRODUCTS } from '@/app/lib/app-license-catalog';

export const dynamic = 'force-dynamic';

function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  const rate = await checkAppLicenseRateLimit(request, 'app-license-status', 60, 60);
  if (!rate.allowed) return rateLimitResponse(rate);

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ success: false }, { status: 400 });

  const { data: transaction, error } = await serverSupabase.from('transactions')
    .select('id,user_id,status,amount,created_at,metadata')
    .eq('id', id)
    .maybeSingle();
  if (error || !transaction || transaction.metadata?.type !== 'app_license') {
    return NextResponse.json({ success: false, error: 'Khong tim thay don license.' }, { status: 404 });
  }

  const authorization = request.headers.get('authorization') || '';
  const token = request.headers.get('x-activation-token')
    || (authorization.startsWith('Bearer ') ? authorization.slice(7) : '');
  const expectedHash = String(transaction.metadata.activation_token_sha256 || '');
  const suppliedHash = token ? createHash('sha256').update(token).digest('hex') : '';
  const tokenAuthorized = Boolean(expectedHash && suppliedHash && constantTimeEqual(suppliedHash, expectedHash));
  const user = tokenAuthorized ? null : await getAuthenticatedUser(request);
  const ownerAuthorized = Boolean(user && transaction.user_id && user.id === transaction.user_id);
  if (!tokenAuthorized && !ownerAuthorized) {
    return NextResponse.json({ success: false, error: 'Khong co quyen xem don nay.' }, { status: 403 });
  }

  if (transaction.status !== 'success') {
    return NextResponse.json({ success: true, status: transaction.status }, { headers: { 'Cache-Control': 'private, no-store' } });
  }
  const productId = transaction.metadata.app_id;
  const expectedAmount = isAppLicenseProduct(productId)
    ? Number(transaction.metadata.price_vnd ?? APP_LICENSE_PRODUCTS[productId].defaultPriceVnd)
    : 0;
  if (!isAppLicenseProduct(productId) || Number(transaction.amount) !== expectedAmount) {
    return NextResponse.json({ success: false, error: 'Thong tin don license khong hop le.' }, { status: 409 });
  }

  try {
    const key = issueAppLicenseKey({
      productId: transaction.metadata.app_id,
      machineId: String(transaction.metadata.machine_id || ''),
      issuedAt: Date.parse(transaction.created_at),
    });
    return NextResponse.json({ success: true, status: 'success', key, productId: transaction.metadata.app_id }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('App license signing failed:', error);
    return NextResponse.json({ success: false, error: 'May chu chua cau hinh khoa cap license tuong ung.' }, { status: 503 });
  }
}

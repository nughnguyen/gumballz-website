import { randomBytes, createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { serverSupabase } from '@/app/utils/supabaseServer';
import { getAuthenticatedUser } from '@/app/utils/adminAuth';
import { rateLimitResponse } from '@/app/utils/rateLimit';
import { checkAppLicenseRateLimit } from '@/app/utils/appLicenseRateLimit';
import { isAppLicenseProduct, isSupportedMachineId } from '@/app/lib/app-license';
import { getAppLicenseCatalog } from '@/app/utils/appLicenseCatalog';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const rate = await checkAppLicenseRateLimit(request, 'app-license-order', 5, 300);
  if (!rate.allowed) return rateLimitResponse(rate);

  const body = await request.json().catch(() => null);
  const productId = body?.productId;
  const machineId = typeof body?.machineId === 'string' ? body.machineId.trim().toUpperCase() : '';
  if (!isAppLicenseProduct(productId) || !isSupportedMachineId(machineId)) {
    return NextResponse.json({ success: false, error: 'Chon ung dung hop le va nhap dung Machine ID.' }, { status: 400 });
  }

  let catalog;
  try { catalog = await getAppLicenseCatalog(); }
  catch { return NextResponse.json({ success: false, error: 'License catalog is temporarily unavailable.' }, { status: 503 }); }
  const productConfig = catalog.products[productId];
  if (!productConfig.enabled) return NextResponse.json({ success: false, error: 'San pham license dang tam dung ban.' }, { status: 403 });

  const activationToken = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(activationToken).digest('hex');
  const orderCode = `TOOL${randomBytes(6).toString('hex').toUpperCase()}`;
  const user = await getAuthenticatedUser(request);
  const { data: transaction, error } = await serverSupabase.from('transactions').insert({
    user_id: user?.id || null,
    amount: productConfig.priceVnd,
    description: orderCode,
    status: 'pending',
    rewarded: false,
    method: 'Banking',
    metadata: {
      type: 'app_license',
      app_id: productId,
      machine_id: machineId,
      price_vnd: productConfig.priceVnd,
      activation_token_sha256: tokenHash,
      plan: 'perpetual',
      source: user ? 'website' : 'desktop-app',
    },
  }).select('id').single();

  if (error || !transaction) {
    console.error('App license order creation failed:', error);
    return NextResponse.json({ success: false, error: 'Khong tao duoc don mua license.' }, { status: 503 });
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 10 * 60;
  return NextResponse.json({
    success: true,
    id: transaction.id,
    orderCode,
    amount: productConfig.priceVnd,
    activationToken,
    expiresAt,
    paymentUrl: `/payment?amount=${productConfig.priceVnd}&content=${orderCode}&method=Banking&expiry=${expiresAt}&txId=${transaction.id}`,
  }, { headers: { 'Cache-Control': 'no-store' } });
}

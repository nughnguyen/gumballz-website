import { serverSupabase } from '@/app/utils/supabaseServer';
import { DEFAULT_APP_LICENSE_CATALOG, normalizeAppLicenseCatalog } from '@/app/lib/app-license-catalog';

export async function getAppLicenseCatalog() {
  const { data, error } = await serverSupabase.from('site_settings')
    .select('value').eq('key', 'app_license_catalog').maybeSingle();
  if (error) throw new Error('Could not load app license settings.');
  if (!data) return DEFAULT_APP_LICENSE_CATALOG;
  const catalog = normalizeAppLicenseCatalog(data.value);
  if (!catalog) throw new Error('App license settings are invalid.');
  return catalog;
}

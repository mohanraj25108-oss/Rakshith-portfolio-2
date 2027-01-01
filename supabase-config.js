/**
 * Public Supabase client configuration for RAKSHSTUDIO Portfolio.
 * Only public/publishable values belong here — NEVER place secret or service_role keys in frontend code.
 */
export const SUPABASE_URL = 'https://vzpcosqhistlhigzkhzn.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_OGVaYcY2OSAXUj7RlNHS3g_dURIp3Hh';

export const STORAGE_BUCKET_MEDIA = 'portfolio-media';
export const STORAGE_BUCKET_ARCHIVES = 'portfolio-archives';

export const SUBMIT_CONTACT_URL = `${SUPABASE_URL}/functions/v1/submit-contact`;

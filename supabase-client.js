import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.102.0/+esm';
import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  STORAGE_BUCKET_MEDIA,
  SUBMIT_CONTACT_URL
} from './supabase-config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export function getPublicMediaUrl(storagePath) {
  if (!storagePath) return '';
  if (/^https?:\/\//i.test(storagePath)) return storagePath;
  const clean = storagePath.replace(/^\/+/, '');
  const { data } = supabase.storage.from(STORAGE_BUCKET_MEDIA).getPublicUrl(clean);
  return data?.publicUrl || '';
}

/**
 * Fetches all published public portfolio content in a single parallel batch.
 * Used by index.html with graceful fallback to built-in static content.
 */
export async function fetchPortfolioBootstrap() {
  const signal = AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;

  const settingsReq = supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  const expReq = supabase
    .from('experience_chapters')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  const chaptersReq = supabase
    .from('project_chapters')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  const projectsReq = supabase
    .from('projects')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  const servicesReq = supabase
    .from('services')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  if (signal) {
    settingsReq.abortSignal(signal);
    expReq.abortSignal(signal);
    chaptersReq.abortSignal(signal);
    projectsReq.abortSignal(signal);
    servicesReq.abortSignal(signal);
  }

  const [settingsRes, expRes, chaptersRes, projectsRes, servicesRes] = await Promise.all([
    settingsReq,
    expReq,
    chaptersReq,
    projectsReq,
    servicesReq
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (expRes.error) throw expRes.error;
  if (chaptersRes.error) throw chaptersRes.error;
  if (projectsRes.error) throw projectsRes.error;
  if (servicesRes.error) throw servicesRes.error;

  const chaptersById = new Map();
  const projectsByChapterSlug = {};

  for (const ch of chaptersRes.data || []) {
    chaptersById.set(ch.id, ch.slug);
    projectsByChapterSlug[ch.slug] = [];
  }

  for (const p of projectsRes.data || []) {
    const slug = chaptersById.get(p.chapter_id);
    if (!slug) continue;
    projectsByChapterSlug[slug].push(p);
  }

  return {
    settings: settingsRes.data || null,
    experience: expRes.data || [],
    chapters: chaptersRes.data || [],
    projectsByChapterSlug,
    services: servicesRes.data || []
  };
}

/**
 * Submits a validated contact inquiry through the `submit-contact` Edge Function.
 * Never writes directly to Postgres from anonymous clients.
 */
export async function submitContactInquiry(payload) {
  const res = await fetch(SUBMIT_CONTACT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY
    },
    body: JSON.stringify(payload)
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const err = new Error(data.error || 'Could not send your message. Please try again.');
    err.status = res.status;
    throw err;
  }

  return data;
}

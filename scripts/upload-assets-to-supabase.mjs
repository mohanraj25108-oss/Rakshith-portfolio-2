/**
 * Optional CLI script to upload local portfolio images from ./assets/ to Supabase Storage
 * (`portfolio-media` bucket) and update `projects.image_url` / `site_settings` brand URLs.
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_SERVICE_ROLE_KEY = "sb_secret_..."
 *   node scripts/upload-assets-to-supabase.mjs
 *
 * Tip: You can also migrate local assets with ONE CLICK inside admin.html (Storage tab)
 * without needing a service_role key at all!
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vzpcosqhistlhigzkhzn.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = 'portfolio-media';

if (!SERVICE_KEY) {
  console.error('Error: Set SUPABASE_SERVICE_ROLE_KEY in your environment before running this script.');
  console.error('Example (PowerShell): $env:SUPABASE_SERVICE_ROLE_KEY="your-secret-key"; node scripts/upload-assets-to-supabase.mjs');
  process.exit(1);
}

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

const ASSET_MAP = [
  // Brand & About assets
  { local: 'assets/hero_portrait_final.png', remote: 'brand/hero_portrait_final.png' },
  { local: 'assets/hero_portrait.png', remote: 'brand/hero_portrait.png' },
  { local: 'assets/about_starry_castle_hq.jpg', remote: 'brand/about_starry_castle_hq.jpg' },
  { local: 'assets/about_floating_light_uhd.png', remote: 'brand/about_floating_light_uhd.png' },
  // Social Media (12)
  { local: 'assets/social-media/posiflex-gt-7016-bezel.jpg', remote: 'social-media/posiflex-gt-7016-bezel.jpg' },
  { local: 'assets/social-media/quinta-loop-sorter.jpg', remote: 'social-media/quinta-loop-sorter.jpg' },
  { local: 'assets/social-media/portwell-panel-pc.jpg', remote: 'social-media/portwell-panel-pc.jpg' },
  { local: 'assets/social-media/qpos-restaurant-software.jpg', remote: 'social-media/qpos-restaurant-software.jpg' },
  { local: 'assets/social-media/posiflex-kds-4321.jpg', remote: 'social-media/posiflex-kds-4321.jpg' },
  { local: 'assets/social-media/portwell-lynx-612g.jpg', remote: 'social-media/portwell-lynx-612g.jpg' },
  { local: 'assets/social-media/quinta-z-type-sorter.jpg', remote: 'social-media/quinta-z-type-sorter.jpg' },
  { local: 'assets/social-media/qpos-merchant-app.jpg', remote: 'social-media/qpos-merchant-app.jpg' },
  { local: 'assets/social-media/posiflex-ek-kiosk.jpg', remote: 'social-media/posiflex-ek-kiosk.jpg' },
  { local: 'assets/social-media/quinta-letter-sorter.jpg', remote: 'social-media/quinta-letter-sorter.jpg' },
  { local: 'assets/social-media/portwell-wade-8214.jpg', remote: 'social-media/portwell-wade-8214.jpg' },
  { local: 'assets/social-media/quinta-dws-precision.jpg', remote: 'social-media/quinta-dws-precision.jpg' },
  // Magazine (5)
  { local: 'assets/magazine/posiflex-gt-7016-cover.jpg', remote: 'magazine/posiflex-gt-7016-cover.jpg' },
  { local: 'assets/magazine/hoteltalk-fnb-spread.jpg', remote: 'magazine/hoteltalk-fnb-spread.jpg' },
  { local: 'assets/magazine/posiflex-gt-bt-cover.jpg', remote: 'magazine/posiflex-gt-bt-cover.jpg' },
  { local: 'assets/magazine/fhrai-kiosks-spread.jpg', remote: 'magazine/fhrai-kiosks-spread.jpg' },
  { local: 'assets/magazine/hoteltalk-kds-spread.jpg', remote: 'magazine/hoteltalk-kds-spread.jpg' },
  // Expo (8)
  { local: 'assets/expo-exhibition/posiflex-island-booth.jpg', remote: 'expo-exhibition/posiflex-island-booth.jpg' },
  { local: 'assets/expo-exhibition/posiflex-rugtek-stall.jpg', remote: 'expo-exhibition/posiflex-rugtek-stall.jpg' },
  { local: 'assets/expo-exhibition/posiflex-kiosk-panel.jpg', remote: 'expo-exhibition/posiflex-kiosk-panel.jpg' },
  { local: 'assets/expo-exhibition/posiflex-modular-booth-6x3.jpg', remote: 'expo-exhibition/posiflex-modular-booth-6x3.jpg' },
  { local: 'assets/expo-exhibition/posiflex-b1-wall-layout.jpg', remote: 'expo-exhibition/posiflex-b1-wall-layout.jpg' },
  { local: 'assets/expo-exhibition/posiflex-pos-lineup-panel.jpg', remote: 'expo-exhibition/posiflex-pos-lineup-panel.jpg' },
  { local: 'assets/expo-exhibition/posiflex-corner-stall.jpg', remote: 'expo-exhibition/posiflex-corner-stall.jpg' },
  { local: 'assets/expo-exhibition/posiflex-36ft-booth-panorama.jpg', remote: 'expo-exhibition/posiflex-36ft-booth-panorama.jpg' }
];

const authHeaders = {
  Authorization: `Bearer ${SERVICE_KEY}`,
  apikey: SERVICE_KEY
};

function publicUrl(remotePath) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${remotePath}`;
}

async function uploadFile(localRel, remotePath) {
  const fullPath = path.join(ROOT_DIR, localRel);
  const bytes = await fs.readFile(fullPath);
  const ext = path.extname(localRel).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';

  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${remotePath}`, {
    method: 'POST',
    headers: {
      ...authHeaders,
      'Content-Type': contentType,
      'x-upsert': 'true'
    },
    body: bytes
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed for ${remotePath} (${res.status}): ${text}`);
  }
}

async function patchTable(table, filterQuery, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filterQuery}`, {
    method: 'PATCH',
    headers: {
      ...authHeaders,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DB update failed for ${table}?${filterQuery} (${res.status}): ${text}`);
  }
}

async function main() {
  console.log(`Uploading ${ASSET_MAP.length} portfolio assets to ${BUCKET}...`);

  for (const item of ASSET_MAP) {
    await uploadFile(item.local, item.remote);
    const url = publicUrl(item.remote);

    if (!item.remote.startsWith('brand/')) {
      await patchTable(
        'projects',
        `storage_path=eq.${encodeURIComponent(item.remote)}`,
        { image_url: url }
      );
    }
    console.log(`  OK  ${item.remote}`);
  }

  await patchTable('site_settings', 'id=eq.1', {
    hero_portrait_url: publicUrl('brand/hero_portrait_final.png'),
    hero_portrait_fallback_url: publicUrl('brand/hero_portrait.png'),
    about_bg_url: publicUrl('brand/about_starry_castle_hq.jpg'),
    about_media_url: publicUrl('brand/about_floating_light_uhd.png')
  });

  console.log('Done! All assets uploaded to Supabase Storage and database URLs updated.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

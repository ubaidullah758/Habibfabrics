import { requireSupabase } from './supabase';
import { compressImageToWebPBlob } from '../utils/compressImage';

const BUCKET = 'business-assets';

type BusinessAssetType = 'profile' | 'logo' | 'cover' | 'receipt';

const dataUrlToBlob = (dataUrl: string): Blob => {
  const match = dataUrl.match(/^data:([^;,]+)?(?:;base64)?,(.*)$/);
  if (!match) throw new Error('Invalid image data.');
  const mime = match[1] || 'image/webp';
  const payload = match[2];
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

const extractStoragePath = (url: string): string | null => {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
};

export async function uploadBusinessImage(
  businessId: string,
  file: File,
  type: BusinessAssetType,
  maxDimension = 1400,
): Promise<string> {
  const client = requireSupabase();
  const blob = await compressImageToWebPBlob(file, maxDimension);
  const path = `businesses/${businessId}/${type}-${crypto.randomUUID()}.webp`;

  const { error } = await client.storage.from(BUCKET).upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data } = client.storage.from(BUCKET).getPublicUrl(path);
  if (!data.publicUrl) throw new Error('Could not create image URL.');
  return data.publicUrl;
}

/** Migrates an old Base64/data-URL image into Storage. */
export async function migrateBusinessImageDataUrl(
  businessId: string,
  value: string,
  type: BusinessAssetType,
): Promise<string> {
  if (!value?.startsWith('data:image/')) return value;
  const client = requireSupabase();
  const rawBlob = dataUrlToBlob(value);
  const file = new File([rawBlob], `${type}.image`, { type: rawBlob.type || 'image/webp' });
  const blob = await compressImageToWebPBlob(file, type === 'cover' ? 1400 : 700);
  const path = `businesses/${businessId}/${type}-${crypto.randomUUID()}.webp`;
  const { error } = await client.storage.from(BUCKET).upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw new Error(`Image migration failed: ${error.message}`);
  const { data } = client.storage.from(BUCKET).getPublicUrl(path);
  if (!data.publicUrl) throw new Error('Could not create image URL.');
  return data.publicUrl;
}

/** Best-effort cleanup of an old Storage asset after a replacement. */
export async function removeBusinessImageUrl(value?: string | null): Promise<void> {
  if (!value || value.startsWith('data:')) return;
  const path = extractStoragePath(value);
  if (!path) return;
  try {
    await requireSupabase().storage.from(BUCKET).remove([path]);
  } catch {
    // Cleanup is intentionally non-blocking; the new image is already saved.
  }
}

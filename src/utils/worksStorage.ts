import { KitchenLayout, MaterialId, ProductCategory } from '../data/catalogData';
import { requireSupabase } from '../lib/supabase';

export interface CompletedWorkItem {
  id: string;
  mediaType: 'photo' | 'video';
  category: ProductCategory;
  layout?: KitchenLayout;
  material: MaterialId;
  titleEn: string;
  titleAm: string;
  location: string;
  year: string;
  areaM2: number;
  summaryEn: string;
  summaryAm: string;
  coverImage: string;
  galleryImages?: string[];
  videoSrc?: string;
  isUserUploaded?: boolean;
  durationLabel?: string;
}

interface WorkRow {
  id: string;
  media_type: 'photo' | 'video';
  category: ProductCategory;
  layout: KitchenLayout | null;
  material: MaterialId;
  title_en: string;
  title_am: string;
  location: string;
  year: string;
  area_m2: number;
  summary_en: string;
  summary_am: string;
  cover_path: string | null;
  gallery_paths: string[];
  video_path: string | null;
  duration_label: string | null;
}

function throwIfError(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code === 'PGRST205' || error.code === '42P01') {
    throw new Error(
      'Supabase is connected, but the MASHO tables are missing. Apply the SQL migration from the Supabase SQL Editor.'
    );
  }
  throw new Error(error.message);
}

function publicUrl(bucket: string, path: string | null): string | undefined {
  if (!path) return undefined;
  return requireSupabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

function mapWork(row: WorkRow): CompletedWorkItem {
  const galleryImages = row.gallery_paths
    .map((path) => publicUrl('masho-works', path))
    .filter((url): url is string => Boolean(url));
  const coverImage = publicUrl('masho-works', row.cover_path) ?? galleryImages[0] ?? '';

  return {
    id: row.id,
    mediaType: row.media_type,
    category: row.category,
    layout: row.layout ?? undefined,
    material: row.material,
    titleEn: row.title_en,
    titleAm: row.title_am,
    location: row.location,
    year: row.year,
    areaM2: Number(row.area_m2),
    summaryEn: row.summary_en,
    summaryAm: row.summary_am,
    coverImage,
    galleryImages: galleryImages.length > 0 ? galleryImages : coverImage ? [coverImage] : [],
    videoSrc: publicUrl('masho-works', row.video_path),
    isUserUploaded: true,
    durationLabel: row.duration_label ?? undefined,
  };
}

function makeStoragePath(workId: string, file: File): string {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${workId}/${crypto.randomUUID()}-${safeName}`;
}

export async function loadCustomWorksFromDb(): Promise<CompletedWorkItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('completed_works')
    .select('*')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data as WorkRow[]).map(mapWork);
}

export async function saveCustomWorkToDb(
  item: Omit<CompletedWorkItem, 'coverImage' | 'galleryImages' | 'videoSrc'>,
  files: {
    coverFile?: File;
    galleryFiles?: File[];
    videoFile?: File;
  }
): Promise<CompletedWorkItem> {
  const client = requireSupabase();
  const uploadedPaths: string[] = [];
  const upload = async (file: File): Promise<string> => {
    const path = makeStoragePath(item.id, file);
    const { error } = await client.storage.from('masho-works').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    throwIfError(error);
    uploadedPaths.push(path);
    return path;
  };

  try {
    const galleryPaths: string[] = [];
    for (const file of files.galleryFiles ?? []) {
      galleryPaths.push(await upload(file));
    }
    const coverPath = files.coverFile ? await upload(files.coverFile) : galleryPaths[0] ?? null;
    const videoPath = files.videoFile ? await upload(files.videoFile) : null;

    const { data, error } = await client
      .from('completed_works')
      .insert({
        id: item.id,
        media_type: item.mediaType,
        category: item.category,
        layout: item.layout ?? null,
        material: item.material,
        title_en: item.titleEn,
        title_am: item.titleAm,
        location: item.location,
        year: item.year,
        area_m2: item.areaM2,
        summary_en: item.summaryEn,
        summary_am: item.summaryAm,
        cover_path: coverPath,
        gallery_paths: galleryPaths,
        video_path: videoPath,
        duration_label: item.durationLabel ?? null,
      })
      .select('*')
      .single();
    throwIfError(error);
    return mapWork(data as WorkRow);
  } catch (error) {
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await client.storage
        .from('masho-works')
        .remove(uploadedPaths);
      if (cleanupError) {
        throw new Error(
          `${error instanceof Error ? error.message : 'Could not save work.'} Media cleanup also failed: ${cleanupError.message}`
        );
      }
    }
    throw error;
  }
}

export async function deleteCustomWorkFromDb(id: string): Promise<void> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('completed_works')
    .select('cover_path, gallery_paths, video_path')
    .eq('id', id)
    .maybeSingle();
  throwIfError(error);
  if (!data) throw new Error(`Completed work ${id} was not found.`);

  const paths = [
    data.cover_path,
    ...(data.gallery_paths ?? []),
    data.video_path,
  ].filter((path): path is string => Boolean(path));
  if (paths.length > 0) {
    const { error: storageError } = await client.storage.from('masho-works').remove(paths);
    throwIfError(storageError);
  }

  const { data: deleted, error: deleteError } = await client
    .from('completed_works')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwIfError(deleteError);
  if (!deleted) throw new Error(`Completed work ${id} could not be deleted.`);
}

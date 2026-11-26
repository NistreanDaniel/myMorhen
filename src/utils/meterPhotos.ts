import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const PHOTO_DIR = 'meter-photos';
const MAX_WIDTH = 1600;

function photoDir(): Directory {
  const dir = new Directory(Paths.document, PHOTO_DIR);
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
  return dir;
}

/** Downscales a picker/camera image to a reasonable size (faster OCR, smaller storage). */
export async function normalizeMeterPhoto(uri: string): Promise<string> {
  try {
    const ctx = ImageManipulator.manipulate(uri);
    ctx.resize({ width: MAX_WIDTH, height: null });
    const ref = await ctx.renderAsync();
    const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    return out.uri;
  } catch {
    return uri;
  }
}

/**
 * Copies a (temporary) photo into the app's document directory.
 * Returns the file name only — absolute URIs change between iOS app updates.
 */
export async function saveMeterPhoto(tempUri: string, utilityId: string): Promise<string> {
  const name = `${utilityId}-${Date.now()}.jpg`;
  const dest = new File(photoDir(), name);
  await new File(tempUri).copy(dest);
  return name;
}

export function meterPhotoUri(photoPath: string | null | undefined): string | null {
  if (!photoPath) {
    return null;
  }
  return new File(Paths.document, PHOTO_DIR, photoPath).uri;
}

export function deleteMeterPhoto(photoPath: string | null | undefined): void {
  if (!photoPath) {
    return;
  }
  try {
    const file = new File(Paths.document, PHOTO_DIR, photoPath);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Best-effort cleanup.
  }
}

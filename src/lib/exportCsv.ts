import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const DOWNLOADS_URI =
  'content://com.android.externalstorage.documents/document/primary%3ADownload';
const CSV_MIME = 'text/csv';

export type ExportResult =
  | { status: 'saved'; folder: string }
  | { status: 'shared' }
  | { status: 'cancelled' };

function isCancellation(e: unknown): boolean {
  return /cancel/i.test(e instanceof Error ? e.message : String(e));
}

/** Human-readable name of a SAF folder URI. */
function folderLabel(uri: string): string {
  const decoded = decodeURIComponent(uri);
  return decoded.split(/[:/]/).filter(Boolean).pop() ?? decoded;
}

function writeInto(dir: Directory, name: string, csv: string) {
  dir.createFile(name, CSV_MIME).write(csv);
}

/**
 * Save into `savedDir` if it is still accessible, else ask for a folder and
 * report it through `onPicked` so the next export can reuse it.
 */
export async function saveCsv(
  csv: string,
  name: string,
  savedDir?: string,
  onPicked?: (uri: string) => void
): Promise<ExportResult> {
  // The folder picker is Android's; elsewhere use the share sheet.
  if (Platform.OS !== 'android') return shareCsv(csv, name);
  if (savedDir) {
    try {
      writeInto(new Directory(savedDir), name, csv);
      return { status: 'saved', folder: folderLabel(savedDir) };
    } catch {
      // Folder deleted or permission revoked: ask again.
    }
  }
  try {
    const { uri } = await Directory.pickDirectoryAsync(DOWNLOADS_URI);
    writeInto(new Directory(uri), name, csv);
    onPicked?.(uri);
    return { status: 'saved', folder: folderLabel(uri) };
  } catch (e) {
    if (isCancellation(e)) return { status: 'cancelled' };
    throw e;
  }
}

export async function shareCsv(csv: string, name: string): Promise<ExportResult> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(csv);
  if (!(await Sharing.isAvailableAsync())) return { status: 'cancelled' };
  await Sharing.shareAsync(file.uri, {
    mimeType: CSV_MIME,
    dialogTitle: 'Save expenses CSV',
    UTI: 'public.comma-separated-values-text',
  });
  return { status: 'shared' };
}

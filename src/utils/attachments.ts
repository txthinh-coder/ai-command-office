import { AttachmentItem } from '../types/office';

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB per standard file
const MAX_VIDEO_SIZE_BYTES = 24 * 1024 * 1024; // 24 MB per video clip (Gemini Omni Flash)
const MAX_TEXT_CHARS = 24_000;

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'json',
  'yaml',
  'yml',
  'csv',
  'log',
  'xml',
  'html',
  'htm',
  'css',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'sql',
  'sh',
  'bat',
  'ps1',
  'ini',
  'cfg',
  'conf',
  'env',
  'java',
  'go',
  'rs',
  'c',
  'cpp',
  'h',
]);

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Không thể đọc tệp ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Không thể đọc nội dung tệp ${file.name}`));
    reader.readAsText(file, 'utf-8');
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function readFilesToAttachments(
  fileList: FileList | File[]
): Promise<{ items: AttachmentItem[]; errors: string[] }> {
  const files = Array.from(fileList);
  const items: AttachmentItem[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const mime = file.type || '';
    const isVideo =
      mime.startsWith('video/') ||
      ['mp4', 'webm', 'mov', 'm4v', 'avi'].includes(ext);

    if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
      errors.push(
        `"${file.name}" vượt quá 24 MB (khuyên cắt clip ≤ 15 giây 720p cho Gemini Omni 1.2 Flash).`
      );
      continue;
    }
    if (!isVideo && file.size > MAX_FILE_SIZE_BYTES) {
      errors.push(`"${file.name}" vượt quá 8 MB.`);
      continue;
    }

    try {
      if (isVideo) {
        const dataUrl = await readAsDataURL(file);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
        items.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType:
            mime ||
            (ext === 'webm'
              ? 'video/webm'
              : ext === 'mov'
              ? 'video/mov'
              : 'video/mp4'),
          size: file.size,
          kind: 'video',
          dataUrl,
          base64,
        });
      } else if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
        const dataUrl = await readAsDataURL(file);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
        items.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: mime || (ext === 'jpg' ? 'image/jpeg' : `image/${ext || 'png'}`),
          size: file.size,
          kind: 'image',
          dataUrl,
          base64,
        });
      } else if (mime === 'application/pdf' || ext === 'pdf') {
        const dataUrl = await readAsDataURL(file);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
        items.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: 'application/pdf',
          size: file.size,
          kind: 'pdf',
          dataUrl,
          base64,
        });
      } else if (mime.startsWith('text/') || TEXT_EXTENSIONS.has(ext)) {
        const rawText = await readAsText(file);
        items.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: mime || 'text/plain',
          size: file.size,
          kind: 'text',
          textContent: rawText.slice(0, MAX_TEXT_CHARS),
        });
      } else {
        // Fallback: try reading as UTF-8 text snippet
        const rawText = await readAsText(file);
        items.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: mime || 'application/octet-stream',
          size: file.size,
          kind: 'text',
          textContent: rawText.slice(0, 8000),
        });
      }
    } catch (err: unknown) {
      errors.push(err instanceof Error ? err.message : `Lỗi đọc file ${file.name}`);
    }
  }

  return { items, errors };
}

/**
 * Extracts raw runnable HTML from an AI artifact (handles fenced ```html ... ``` blocks or raw <!DOCTYPE html>).
 */
export function extractRunnableHtml(fileName: string, content: string): string | null {
  if (!content) return null;
  const trimmed = content.trim();
  const isHtmlName = /\.html?$/i.test(fileName);

  // Check fenced ```html ... ``` block
  const fenceMatch = trimmed.match(/```(?:html|htm)\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    const inner = fenceMatch[1].trim();
    if (inner.includes('<') && inner.includes('>')) {
      return inner;
    }
  }

  // Raw HTML document or fragment with <html> / <!doctype html> / <canvas> / <script>
  if (
    /<!doctype\s+html/i.test(trimmed) ||
    /<html[\s>]/i.test(trimmed) ||
    (isHtmlName && /<(?:body|div|canvas|script|style|svg)[\s>]/i.test(trimmed))
  ) {
    const doctypeIdx = trimmed.search(/<!doctype\s+html|<html[\s>]/i);
    if (doctypeIdx > 0) {
      return trimmed.slice(doctypeIdx);
    }
    return trimmed;
  }

  return null;
}

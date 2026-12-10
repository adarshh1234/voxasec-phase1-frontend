export const MAX_UPLOAD_FILES = 15;
export const MAX_FILE_SIZE_BYTES = 512 * 1024; // 512 KB per file
export const MAX_TOTAL_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB total

const BLOCKED_BINARY_EXTENSIONS = new Set([
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bin",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".pdf",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".mp4",
  ".mp3",
]);

export function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"|?*\x00-\x1f]/g, "_").replace(/^(\.\.[/\\])+/, "").slice(0, 180) || "untitled.txt";
}

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
}

export function validateUploadedFile(file: { name: string; size: number }): UploadValidationResult {
  const lower = file.name.toLowerCase();
  for (const ext of BLOCKED_BINARY_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      return { valid: false, error: `Binary file "${file.name}" is not supported for code analysis.` };
    }
  }
  if (file.size === 0) {
    return { valid: false, error: `File "${file.name}" is empty.` };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds the 512 KB per-file limit.`,
    };
  }
  return { valid: true };
}

export function isLikelyBinaryContent(content: string): boolean {
  // Check for NUL bytes in the first 1000 chars
  return content.slice(0, 1000).includes("\u0000");
}

import { randomUUID } from "crypto";
import path from "path";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const CAR_UPLOAD_DIR = path.join(process.cwd(), "public", "cars");

function getFileExtension(file: File) {
  switch (file.type) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/jpeg":
    default:
      return ".jpg";
  }
}

export function buildSafeCarImageFileName(file: File) {
  const extension = getFileExtension(file);
  const baseName = path
    .basename(file.name, path.extname(file.name))
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  const uniqueSuffix = randomUUID().slice(0, 8);

  return `${baseName || "image"}-${uniqueSuffix}${extension}`;
}

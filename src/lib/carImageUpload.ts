import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const CAR_UPLOAD_DIR = path.join(process.cwd(), "public", "cars");
const CLOUDINARY_FOLDER = "rentaro/cars";

export type StoredCarImage = {
  url: string;
  storageKey: string;
};

type StoredCarImageReference = {
  url: string;
  storageKey?: string | null;
};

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

export function validateCarImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Поддерживаются только изображения JPEG, PNG и WEBP";
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "Размер файла не должен превышать 5 МБ";
  }

  return null;
}

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function uploadToCloudinary(file: File, fileName: string): Promise<StoredCarImage> {
  configureCloudinary();

  const publicId = `${CLOUDINARY_FOLDER}/${path.parse(fileName).name}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          public_id: publicId,
          resource_type: "image",
          overwrite: false,
        },
        (error, uploadedImage) => {
          if (error || !uploadedImage) {
            reject(error ?? new Error("Cloudinary не вернул результат загрузки"));
            return;
          }

          resolve({
            secure_url: uploadedImage.secure_url,
            public_id: uploadedImage.public_id,
          });
        },
      );

      stream.end(buffer);
    },
  );

  return {
    url: result.secure_url,
    storageKey: `cloudinary:${result.public_id}`,
  };
}

async function uploadLocally(file: File, fileName: string): Promise<StoredCarImage> {
  await mkdir(CAR_UPLOAD_DIR, { recursive: true });

  const url = `/cars/${fileName}`;
  const destinationPath = path.join(CAR_UPLOAD_DIR, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(destinationPath, buffer);

  return {
    url,
    storageKey: `local:${url}`,
  };
}

export async function uploadCarImage(file: File): Promise<StoredCarImage> {
  const validationError = validateCarImage(file);

  if (validationError) {
    throw new Error(validationError);
  }

  const fileName = buildSafeCarImageFileName(file);

  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(file, fileName);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Cloudinary не настроен: добавьте CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY и CLOUDINARY_API_SECRET",
    );
  }

  return uploadLocally(file, fileName);
}

export async function deleteCarImage(image: StoredCarImageReference) {
  if (image.storageKey?.startsWith("cloudinary:")) {
    if (!isCloudinaryConfigured()) {
      console.warn(`Cloudinary не настроен, изображение не удалено: ${image.url}`);
      return;
    }

    configureCloudinary();
    const publicId = image.storageKey.slice("cloudinary:".length);
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
    return;
  }

  const localUrl = image.storageKey?.startsWith("local:")
    ? image.storageKey.slice("local:".length)
    : image.url;

  if (
    localUrl.startsWith("http://") ||
    localUrl.startsWith("https://") ||
    !localUrl.startsWith("/cars/")
  ) {
    return;
  }

  try {
    const filePath = path.join(process.cwd(), "public", localUrl);
    await unlink(filePath);
  } catch (fileError) {
    const error = fileError as NodeJS.ErrnoException;

    if (error.code === "ENOENT") {
      console.warn(`Файл уже удален с диска или не найден: ${localUrl}`);
      return;
    }

    throw error;
  }
}

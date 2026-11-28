import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSafeCarImageFileName,
  MAX_FILE_SIZE_BYTES,
  validateCarImage,
} from "../src/lib/carImageUpload";

test("accepts supported car image formats", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    const file = new File(["image"], "car.jpg", { type });
    assert.equal(validateCarImage(file), null);
  }
});

test("rejects unsupported car image formats", () => {
  const file = new File(["image"], "car.gif", { type: "image/gif" });

  assert.equal(
    validateCarImage(file),
    "Поддерживаются только изображения JPEG, PNG и WEBP",
  );
});

test("rejects car images larger than five megabytes", () => {
  const file = {
    name: "large.jpg",
    type: "image/jpeg",
    size: MAX_FILE_SIZE_BYTES + 1,
  } as File;

  assert.equal(validateCarImage(file), "Размер файла не должен превышать 5 МБ");
});

test("builds a safe unique file name with extension derived from MIME type", () => {
  const file = new File(["image"], "машина ../ photo.exe", {
    type: "image/webp",
  });
  const fileName = buildSafeCarImageFileName(file);

  assert.match(fileName, /^[a-zA-Z0-9_-]+-[a-f0-9]{8}\.webp$/);
  assert.doesNotMatch(fileName, /\.\.|\//);
});

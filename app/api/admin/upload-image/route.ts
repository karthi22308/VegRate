import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getBlobStore } from "@/src/lib/server/blobStore";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";
import {
  detectImageTypeFromMagicBytes,
  MAX_IMAGE_UPLOAD_BYTES,
  sanitizeImageBaseName,
} from "@/src/lib/server/imageValidation";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore({ error: "Request must be multipart/form-data." }, 400);
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return jsonNoStore({ error: "Image file field 'file' is required." }, 400);
  }

  if (file.size <= 0) {
    return jsonNoStore({ error: "Uploaded image file is empty." }, 400);
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return jsonNoStore(
      { error: "Image file exceeds maximum allowed size of 5 MB." },
      413
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageTypeFromMagicBytes(buffer);
  if (!detected) {
    return jsonNoStore(
      {
        error:
          "Unsupported image format. Upload a valid JPG, PNG, or WebP image.",
      },
      400
    );
  }

  const hintName =
    typeof formData.get("productId") === "string"
      ? String(formData.get("productId"))
      : file.name;
  const safeBase = sanitizeImageBaseName(hintName);
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = `${safeBase}-${uniqueSuffix}.${detected.ext}`;
  const blobPath = `product-images/${filename}`;

  try {
    const store = getBlobStore();
    await store.uploadBinary(blobPath, buffer, detected.mime);
    return jsonNoStore(
      {
        imageUrl: `/api/images/${blobPath}`,
        blobPath,
        contentType: detected.mime,
        size: buffer.byteLength,
      },
      201
    );
  } catch (err) {
    console.error("Admin image upload failed:", err);
    return jsonNoStore({ error: "Failed to upload product image." }, 500);
  }
}

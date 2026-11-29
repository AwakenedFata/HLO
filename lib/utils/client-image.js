import { convertToPixelCrop } from "react-image-crop"

function replaceExtension(fileName, nextExt) {
  const base = (fileName || "image").replace(/\.[^/.]+$/, "")
  return `${base}.${nextExt}`
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

/**
 * Accurately crops an image from react-image-crop without devicePixelRatio upscaling,
 * caps resolution to maxWidth/maxHeight, and exports genuine WebP (or JPEG fallback)
 * with a filename extension and MIME type that always match the encoded bytes.
 *
 * @param {HTMLImageElement} image
 * @param {import("react-image-crop").Crop} completedCrop
 * @param {string} [originalName="image.webp"]
 * @param {{ maxWidth?: number; maxHeight?: number; quality?: number }} [options]
 * @returns {Promise<File>}
 */
export async function createCroppedImageFile(
  image,
  completedCrop,
  originalName = "image.webp",
  { maxWidth = 1600, maxHeight = 1600, quality = 0.88 } = {},
) {
  if (!image || !completedCrop) {
    throw new Error("Gambar atau area crop tidak tersedia")
  }

  // Convert to displayed-pixel coordinates (handles both '%' and 'px' crop units accurately)
  const displayedCrop = convertToPixelCrop(completedCrop, image.width, image.height)

  const scaleX = image.naturalWidth / image.width
  const scaleY = image.naturalHeight / image.height

  const srcX = Math.max(0, Math.round(displayedCrop.x * scaleX))
  const srcY = Math.max(0, Math.round(displayedCrop.y * scaleY))
  const srcW = Math.max(
    1,
    Math.min(image.naturalWidth - srcX, Math.round(displayedCrop.width * scaleX)),
  )
  const srcH = Math.max(
    1,
    Math.min(image.naturalHeight - srcY, Math.round(displayedCrop.height * scaleY)),
  )

  // Cap output dimensions without upscaling (never multiply by window.devicePixelRatio)
  const downscale = Math.min(1, maxWidth / srcW, maxHeight / srcH)
  const outW = Math.max(1, Math.round(srcW * downscale))
  const outH = Math.max(1, Math.round(srcH * downscale))

  const canvas = document.createElement("canvas")
  canvas.width = outW
  canvas.height = outH

  const ctx = canvas.getContext("2d")
  if (!ctx) {
    throw new Error("No 2d context")
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, srcX, srcY, srcW, srcH, 0, 0, outW, outH)

  // Prefer genuine WebP; fall back to JPEG if browser cannot encode WebP (avoids silent PNG bloat)
  let blob = await canvasToBlob(canvas, "image/webp", quality)
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", quality)
  }

  if (!blob) {
    throw new Error("Failed to create image blob from canvas")
  }

  const ext =
    blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg"
  const safeName = replaceExtension(originalName, ext)

  return new File([blob], safeName, {
    type: blob.type,
    lastModified: Date.now(),
  })
}

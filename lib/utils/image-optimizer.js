import sharp from "sharp"

export class ImageOptimizationError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = "ImageOptimizationError"
    this.statusCode = statusCode
  }
}

const SUPPORTED_INPUT_FORMATS = new Set([
  "jpeg",
  "png",
  "webp",
  "avif",
  "heif",
  "gif",
  "tiff",
])

/**
 * Per-folder optimization presets tuned for crisp display (2x retina) with minimal file size.
 * All presets use `fit: "inside"` and `withoutEnlargement: true` so aspect ratios are preserved
 * and smaller images are never upscaled.
 */
export const UPLOAD_IMAGE_PRESETS = {
  gallery: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 82,
    alphaQuality: 90,
    effort: 5,
  },
  banner: {
    maxWidth: 1920,
    maxHeight: 1080,
    quality: 84,
    alphaQuality: 90,
    effort: 5,
  },
  frames: {
    maxWidth: 1000,
    maxHeight: 1400,
    quality: 85,
    alphaQuality: 95,
    effort: 5,
  },
  articles: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 82,
    alphaQuality: 90,
    effort: 5,
  },
}

const DEFAULT_PRESET = UPLOAD_IMAGE_PRESETS.gallery
const MAX_INPUT_PIXELS = 100_000_000 // 100 MP decompression-bomb guard

/**
 * Validates actual image magic bytes via sharp, auto-orients EXIF rotation,
 * caps dimensions to the folder preset, strips bloated metadata, and encodes genuine WebP
 * (preserving alpha transparency for PNG/AVIF/WebP overlays such as frames).
 *
 * @param {Buffer} inputBuffer
 * @param {string} [folder="gallery"]
 */
export async function optimizeImageBuffer(inputBuffer, folder = "gallery") {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new ImageOptimizationError("Buffer gambar kosong atau tidak valid", 400)
  }

  const preset = UPLOAD_IMAGE_PRESETS[folder] || DEFAULT_PRESET

  let metadata
  try {
    metadata = await sharp(inputBuffer, {
      failOn: "none",
      limitInputPixels: MAX_INPUT_PIXELS,
    }).metadata()
  } catch (err) {
    throw new ImageOptimizationError(
      `File bukan gambar yang valid atau rusak: ${err.message}`,
      400,
    )
  }

  if (!metadata?.format || !SUPPORTED_INPUT_FORMATS.has(metadata.format)) {
    throw new ImageOptimizationError(
      `Format gambar tidak didukung (${metadata?.format || "tidak dikenal"}). Gunakan JPG, PNG, WebP, atau AVIF.`,
      400,
    )
  }

  if (!metadata.width || !metadata.height) {
    throw new ImageOptimizationError("Dimensi gambar tidak dapat dibaca", 400)
  }

  try {
    const { data, info } = await sharp(inputBuffer, {
      failOn: "none",
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .rotate() // Respect EXIF orientation before stripping EXIF metadata
      .resize({
        width: preset.maxWidth,
        height: preset.maxHeight,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({
        quality: preset.quality,
        alphaQuality: preset.alphaQuality,
        effort: preset.effort,
        smartSubsample: true,
      })
      .toBuffer({ resolveWithObject: true })

    return {
      buffer: data,
      contentType: "image/webp",
      extension: "webp",
      width: info.width,
      height: info.height,
      hasAlpha: Boolean(metadata.hasAlpha),
      originalFormat: metadata.format,
      originalWidth: metadata.width,
      originalHeight: metadata.height,
      originalSize: inputBuffer.length,
      optimizedSize: data.length,
    }
  } catch (err) {
    throw new ImageOptimizationError(
      `Gagal mengoptimasi gambar: ${err.message}`,
      500,
    )
  }
}

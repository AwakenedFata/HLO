import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"
import { optimizeImageBuffer } from "./image-optimizer"

const DEFAULT_R2_PUBLIC_URL = "https://pub-82ea31cba2884e6f9eb6a652c0e2b97c.r2.dev"

// Configure Cloudflare R2 Client (compatible with S3 API v3)
const r2Client = new S3Client({
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
  region: "auto", // R2 uses 'auto' for region
  endpoint: process.env.R2_ENDPOINT, // https://<account_id>.r2.cloudflarestorage.com
})

function getPublicBaseUrl() {
  const configured = (process.env.R2_PUBLIC_URL || "").trim()
  if (configured) {
    return configured.replace(/\/+$/, "")
  }
  return DEFAULT_R2_PUBLIC_URL
}

/**
 * Optimizes an uploaded image buffer with sharp (real WebP conversion, resize cap, EXIF rotation/stripping)
 * and uploads it to Cloudflare R2 with guaranteed matching extension and Content-Type.
 */
export const uploadToR2 = async (file, folder = "gallery") => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new Error("Invalid file buffer provided for R2 upload")
  }

  // Always validate actual binary image bytes and transcode to optimized WebP
  const optimized = await optimizeImageBuffer(file.buffer, folder)

  const uniqueToken = Math.random().toString(36).substring(2, 13)
  const fileName = `${folder}/${Date.now()}-${uniqueToken}.${optimized.extension}`

  const params = {
    Bucket: process.env.R2_BUCKET_NAME,
    Key: fileName,
    Body: optimized.buffer,
    ContentType: optimized.contentType,
    CacheControl: "public, max-age=31536000, immutable",
  }

  try {
    const command = new PutObjectCommand(params)
    await r2Client.send(command)

    const baseUrl = getPublicBaseUrl()
    const url = `${baseUrl}/${params.Key}`

    const savedPercent =
      optimized.originalSize > 0
        ? Math.round((1 - optimized.optimizedSize / optimized.originalSize) * 100)
        : 0

    console.log("R2 upload optimized & successful:", {
      url,
      folder,
      format: `${optimized.originalFormat} -> ${optimized.extension}`,
      dimensions: `${optimized.originalWidth}x${optimized.originalHeight} -> ${optimized.width}x${optimized.height}`,
      size: `${(optimized.originalSize / 1024).toFixed(1)}KB -> ${(optimized.optimizedSize / 1024).toFixed(1)}KB (${savedPercent}% saved)`,
    })

    return {
      url,
      key: params.Key,
      size: optimized.optimizedSize,
      originalSize: optimized.originalSize,
      contentType: optimized.contentType,
      width: optimized.width,
      height: optimized.height,
      originalFormat: optimized.originalFormat,
    }
  } catch (error) {
    console.error("R2 upload error:", error)
    throw new Error(`R2 upload failed: ${error.message}`)
  }
}

export const deleteFromR2 = async (key) => {
  const params = {
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
  }

  try {
    const command = new DeleteObjectCommand(params)
    await r2Client.send(command)
    console.log("R2 delete successful:", key)
    return true
  } catch (error) {
    console.error("R2 delete error:", error)
    throw new Error(`R2 delete failed: ${error.message}`)
  }
}

// Backward compatibility: export S3-named functions
export const uploadToS3 = uploadToR2
export const deleteFromS3 = deleteFromR2

export default r2Client

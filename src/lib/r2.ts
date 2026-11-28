import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const accountId = process.env.R2_ACCOUNT_ID || "";
const accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
const bucketName = process.env.R2_BUCKET_NAME || "lecture-slides";
const publicDomain = process.env.R2_PUBLIC_DOMAIN || "";

export const s3Client = new S3Client({
  region: "auto",
  endpoint: accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

/**
 * Generate a presigned PUT URL for client-side upload directly to Cloudflare R2
 */
export async function getPresignedUploadUrl(key: string, contentType: string = "application/pdf") {
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: contentType,
  });

  // Valid for 1 hour
  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  return { uploadUrl, key };
}

/**
 * Generate a viewable/downloadable URL for a file
 */
export async function getFileViewUrl(key: string) {
  // Only use publicDomain if it's a real public CDN/R2.dev domain (not the internal S3 API endpoint)
  if (
    publicDomain &&
    !publicDomain.includes("placeholder") &&
    !publicDomain.includes("r2.cloudflarestorage.com")
  ) {
    const cleanDomain = publicDomain.replace(/\/$/, "");
    return `${cleanDomain}/${key}`;
  }

  // Generate presigned GET URL (valid for 24 hours)
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  return await getSignedUrl(s3Client, command, { expiresIn: 86400 });
}

/**
 * Upload buffer directly from server to R2 (CORS-immune fallback)
 */
export async function uploadBufferToR2(
  key: string,
  buffer: Buffer,
  contentType: string = "application/pdf"
) {
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  });

  await s3Client.send(command);
  const viewUrl = await getFileViewUrl(key);
  return { key, viewUrl };
}

/**
 * Download file as buffer from R2 (used by the extraction API)
 */
export async function getFileBuffer(key: string): Promise<Buffer> {
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  const response = await s3Client.send(command);
  if (!response.Body) {
    throw new Error("Empty body received from R2");
  }

  const byteArray = await response.Body.transformToByteArray();
  return Buffer.from(byteArray);
}

/**
 * List objects in R2 under a prefix (e.g. "slides/")
 */
export async function listFilesInR2(prefix: string = "slides/") {
  const files: Array<{ key: string; size: number | null; lastModified: string | null }> = [];
  let continuationToken: string | undefined;

  do {
    const command = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    });
    const response = await s3Client.send(command);
    for (const item of response.Contents ?? []) {
      if (item.Key && item.Key.toLowerCase().endsWith(".pdf")) {
        files.push({
          key: item.Key,
          size: typeof item.Size === "number" ? item.Size : null,
          lastModified: item.LastModified ? item.LastModified.toISOString() : null,
        });
      }
    }
    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
  } while (continuationToken);

  return files;
}

/**
 * Delete a file from R2
 */
export async function deleteFileFromR2(key: string) {
  const command = new DeleteObjectCommand({
    Bucket: bucketName,
    Key: key,
  });
  return await s3Client.send(command);
}

import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import fs from 'node:fs';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const API_KEY = process.env.CLOUDINARY_API_KEY?.trim();
const API_SECRET = process.env.CLOUDINARY_API_SECRET?.trim();
const CLOUDINARY_URL = process.env.CLOUDINARY_URL?.trim();

let isConfigured = false;

if (CLOUDINARY_URL || (CLOUD_NAME && API_KEY && API_SECRET)) {
  try {
    if (CLOUDINARY_URL) {
      cloudinary.config({ url: CLOUDINARY_URL });
    } else {
      cloudinary.config({
        cloud_name: CLOUD_NAME,
        api_key: API_KEY,
        api_secret: API_SECRET,
        secure: true,
      });
    }
    isConfigured = true;
    console.log(`[Cloudinary] Configured successfully for cloud: "${CLOUD_NAME || 'active_cloud'}". Dish uploads will stream to Cloudinary CDN.`);
  } catch (err) {
    console.warn('[Cloudinary] Failed to initialize Cloudinary config:', err);
    isConfigured = false;
  }
} else {
  console.log('[Cloudinary] Cloudinary credentials not detected. Operating in resilient local storage mode (/uploads).');
}

export function isCloudinaryConfigured(): boolean {
  return isConfigured;
}

export function getCloudinaryStatus(): {
  configured: boolean;
  cloudName: string | null;
} {
  return {
    configured: isConfigured,
    cloudName: isConfigured ? (CLOUD_NAME || 'configured') : null,
  };
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

/**
 * Uploads a file from local path to Cloudinary
 * Automatically cleans up the temporary local file on success
 */
export async function uploadToCloudinary(
  localFilePath: string,
  options: {
    folder?: string;
    publicId?: string;
    tags?: string[];
  } = {},
): Promise<CloudinaryUploadResult | null> {
  if (!isConfigured) return null;

  try {
    const uploadRes: UploadApiResponse = await cloudinary.uploader.upload(
      localFilePath,
      {
        folder: options.folder || 'aahar_dishes',
        public_id: options.publicId,
        tags: options.tags || ['aahar_dining', 'menu_dish'],
        resource_type: 'image',
        overwrite: true,
      },
    );

    // Remove local file once safely stored on Cloudinary CDN
    fs.unlink(localFilePath, (err) => {
      if (err) {
        // Ignore unlink error
      }
    });

    return {
      url: uploadRes.secure_url,
      publicId: uploadRes.public_id,
      width: uploadRes.width,
      height: uploadRes.height,
      format: uploadRes.format,
      bytes: uploadRes.bytes,
    };
  } catch (err) {
    console.warn('[Cloudinary] Upload to Cloudinary failed, falling back to local file storage:', err);
    return null;
  }
}

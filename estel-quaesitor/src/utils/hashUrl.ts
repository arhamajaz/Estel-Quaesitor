import crypto from "crypto";

/**
 * Generates a stable MD5 hash for a given URL.
 * Normalizes the URL by removing trailing slashes and converting to lowercase.
 */
export function generateUrlHash(url: string): string {
  if (!url) return "";
  
  // Basic normalization: remove trailing slash, lowercase everything
  const normalizedUrl = url.trim().toLowerCase().replace(/\/$/, "");
  
  return crypto.createHash("md5").update(normalizedUrl).digest("hex");
}

// Pure rules for the avatar studio (no storage), shared by the API routes, the studio script and tests.

/** Uploads are resized on the phone first; this cap stays well under Vercel's 4.5 MB request limit. */
export const MAX_PHOTO_BYTES = 3_000_000;
/** Each player gets this many studio requests, so nobody burns the Higgsfield credits by accident. */
export const MAX_REQUESTS = 3;

export type AvatarState = "none" | "pending" | "ready";
export type AvatarStatus = {
  state: AvatarState;
  /** How many photos this player has sent to the studio so far. */
  requests: number;
  requestedAt: number | null;
  /** Bumped on every published avatar so the phone fetches the new image instead of a cached one. */
  version: number;
};

export const EMPTY_STATUS: AvatarStatus = { state: "none", requests: 0, requestedAt: null, version: 0 };

export type ImageType = "image/jpeg" | "image/png" | "image/webp";

/** Identifies an image by its first bytes; the client-sent content type is never trusted. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  const riff = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF";
  if (riff && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export type UploadCheck = { ok: true; type: ImageType } | { ok: false; error: "empty" | "too_large" | "not_image" | "limit" | "pending" };

/** Whether a new photo may be accepted for this player right now. */
export function checkUpload(status: AvatarStatus, bytes: Uint8Array): UploadCheck {
  if (status.state === "pending") return { ok: false, error: "pending" };
  if (status.requests >= MAX_REQUESTS) return { ok: false, error: "limit" };
  if (bytes.length === 0) return { ok: false, error: "empty" };
  if (bytes.length > MAX_PHOTO_BYTES) return { ok: false, error: "too_large" };
  const type = detectImageType(bytes);
  return type ? { ok: true, type } : { ok: false, error: "not_image" };
}

/** Reads a stored status defensively; anything malformed counts as no request yet. */
export function parseStatus(raw: unknown): AvatarStatus {
  if (!raw || typeof raw !== "object") return EMPTY_STATUS;
  const r = raw as Record<string, unknown>;
  const state: AvatarState = r.state === "pending" || r.state === "ready" ? r.state : "none";
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return { state, requests: num(r.requests), requestedAt: typeof r.requestedAt === "number" ? r.requestedAt : null, version: num(r.version) };
}

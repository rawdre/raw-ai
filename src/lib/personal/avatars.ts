// Server-only storage for the avatar studio. A player's photo and finished avatar live in the
// PRIVATE Blob store; the photo is deleted as soon as the avatar is published (scripts/avatar-studio.mjs).
import "server-only";
import { del, get, put } from "@vercel/blob";
import { ROOT } from "./accounts";
import { readJson, writeJson } from "./store";
import { parseStatus, type AvatarStatus, type ImageType } from "./avatarRules";

export const avatarDir = (id: string) => `${ROOT}/avatars/${id}`;
const statusPath = (id: string) => `${avatarDir(id)}/status.json`;
export const photoPath = (id: string) => `${avatarDir(id)}/photo`;
export const avatarPath = (id: string) => `${avatarDir(id)}/avatar.webp`;

export async function readAvatarStatus(id: string): Promise<AvatarStatus> {
  return parseStatus(await readJson<unknown>(statusPath(id)));
}

/** Stores the photo, then marks the request pending (photo first, so a pending status always has a photo). */
export async function savePhoto(id: string, bytes: Uint8Array, type: ImageType, previous: AvatarStatus): Promise<AvatarStatus> {
  await put(photoPath(id), Buffer.from(bytes), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: type });
  const next: AvatarStatus = { ...previous, state: "pending", requests: previous.requests + 1, requestedAt: Date.now() };
  await writeJson(statusPath(id), next);
  return next;
}

/** Withdraws a waiting request: the photo is deleted and the request does not count against the limit. */
export async function cancelRequest(id: string, previous: AvatarStatus): Promise<AvatarStatus> {
  await del(photoPath(id));
  const next: AvatarStatus = { ...previous, state: previous.version > 0 ? "ready" : "none", requests: Math.max(0, previous.requests - 1), requestedAt: null };
  await writeJson(statusPath(id), next);
  return next;
}

/** The stored file as a stream with its content type, or null when there is none. */
export async function readPrivateImage(pathname: string): Promise<{ stream: ReadableStream<Uint8Array>; type: string } | null> {
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res?.stream) return null;
  return { stream: res.stream, type: res.blob.contentType || "application/octet-stream" };
}

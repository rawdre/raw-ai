"use client";

import { useCallback, useEffect, useState } from "react";
import { EMPTY_STATUS, MAX_REQUESTS, type AvatarStatus } from "@/lib/personal/avatarRules";

const ENDPOINT = "/api/personal/avatar";
const MAX_SIDE = 1280; // enough detail for the studio, small enough to upload fast on mobile data
const JPEG_QUALITY = 0.88;

const ERRORS: Record<string, string> = {
  pending: "Sua foto já está na fila do estúdio.",
  limit: `Você já usou os ${MAX_REQUESTS} pedidos de avatar.`,
  too_large: "Foto grande demais. Tente outra.",
  not_image: "Esse arquivo não é uma foto.",
  empty: "Foto vazia. Tente outra.",
  no_store: "O estúdio está fora do ar agora.",
  unauthorized: "Entre de novo para mandar a foto.",
};

const message = (code: string | undefined) => (code && ERRORS[code]) || "Não deu certo. Tente de novo em instantes.";

/** Resizes on the phone and re-encodes as JPEG, which also drops the photo's location metadata. */
function toJpeg(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const g = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!g) return reject(new Error("canvas"));
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", JPEG_QUALITY);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

type Result = { ok: boolean; status?: AvatarStatus; error?: string };

export type AvatarStudio = {
  status: AvatarStatus;
  loaded: boolean;
  busy: boolean;
  error: string | null;
  /** The finished avatar's URL (cache-busted per version), or null while there is none. */
  avatarSrc: string | null;
  send: (file: File) => Promise<void>;
  cancel: () => Promise<void>;
};

export function useAvatar(enabled: boolean): AvatarStudio {
  const [status, setStatus] = useState<AvatarStatus>(EMPTY_STATUS);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch(ENDPOINT, { signal: controller.signal, cache: "no-store" })
      .then((r) => r.json() as Promise<Result>)
      .then((r) => {
        if (r.ok && r.status) setStatus(r.status);
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoaded(true);
      });
    return () => controller.abort();
  }, [enabled]);

  const run = useCallback(async (init: RequestInit) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(ENDPOINT, init);
      const body = (await res.json()) as Result;
      if (body.ok && body.status) setStatus(body.status);
      else setError(message(body.error));
    } catch {
      setError(message(undefined));
    } finally {
      setBusy(false);
    }
  }, []);

  const send = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        setError(ERRORS.not_image);
        return;
      }
      let jpeg: Blob;
      try {
        jpeg = await toJpeg(file);
      } catch {
        setError("Não consegui ler essa foto. Tente outra.");
        return;
      }
      await run({ method: "POST", headers: { "Content-Type": "image/jpeg" }, body: jpeg });
    },
    [run],
  );

  const cancel = useCallback(() => run({ method: "DELETE" }), [run]);

  const avatarSrc = status.version > 0 ? `${ENDPOINT}/avatar?v=${status.version}` : null;
  return { status, loaded, busy, error, avatarSrc, send, cancel };
}

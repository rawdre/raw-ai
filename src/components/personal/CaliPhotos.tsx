"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";

// Real photos never leave this device: they are resized in the browser and kept in localStorage,
// never uploaded and never part of the site's files (the repo and /public are public).
const BASE_KEY = "raw-personal-cali-photos-v1";
// André keeps the original key; everyone else gets their own, so a shared phone never mixes photos.
const keyFor = (scope?: string) => (scope ? `${BASE_KEY}:${scope}` : BASE_KEY);
const MAX_SIDE = 900;
const JPEG_QUALITY = 0.82;

type SlotId = "before" | "after" | "family";
type Photo = { date: string; src: string };
type Photos = Partial<Record<SlotId, Photo>>;

function readPhotos(key: string): Photos {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Photos) : {};
  } catch {
    return {};
  }
}

function shrink(file: File): Promise<string> {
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
      resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

type Props = { today: string; avatarSrc?: string; scope?: string };

export function CaliPhotos({ today, avatarSrc, scope }: Props) {
  const key = keyFor(scope);
  const [photos, setPhotos] = useState<Photos>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setPhotos(readPhotos(key)), [key]);

  function save(next: Photos) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      setPhotos(next);
      setError(null);
    } catch {
      setError("Sem espaço neste navegador para salvar a foto.");
    }
  }

  async function pick(slot: SlotId, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Escolha uma imagem.");
      return;
    }
    try {
      const src = await shrink(file);
      save({ ...photos, [slot]: { date: today, src } });
    } catch {
      setError("Não consegui ler essa foto. Tente outra.");
    }
  }

  function remove(slot: SlotId) {
    const next = { ...photos };
    delete next[slot];
    save(next);
  }

  return (
    <section>
      <h2 className="pz-poster pz-h2">
        {avatarSrc ? "Antes · Meta · Depois" : "Antes · Depois"} <small>as fotos ficam só neste aparelho</small>
      </h2>
      <div className={avatarSrc ? "cz-photos" : "cz-photos two"}>
        <Slot label="Antes" hint="Tire no dia 1, mesma luz e pose" photo={photos.before} onPick={(f) => pick("before", f)} onRemove={() => remove("before")} />
        {avatarSrc && (
          <figure className="cz-photo cz-photo-goal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={avatarSrc} alt="Avatar: a versão dia 28" />
            <figcaption>
              <strong>Meta</strong>
              <span>Seu avatar, versão dia 28</span>
            </figcaption>
          </figure>
        )}
        <Slot label="Depois" hint="Tire no dia 28, mesma pose do antes" photo={photos.after} onPick={(f) => pick("after", f)} onRemove={() => remove("after")} />
      </div>
      <div className="cz-family">
        <Slot label="Por quem eu treino" hint="Uma foto da família para lembrar o porquê" photo={photos.family} onPick={(f) => pick("family", f)} onRemove={() => remove("family")} wide />
      </div>
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

type SlotProps = { label: string; hint: string; photo?: Photo; onPick: (file: File | undefined) => void; onRemove: () => void; wide?: boolean };

function Slot({ label, hint, photo, onPick, onRemove, wide }: SlotProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <figure className={wide ? "cz-photo wide" : "cz-photo"}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={label} />
      ) : (
        <button type="button" className="cz-photo-empty" onClick={() => input.current?.click()}>
          <Camera size={26} aria-hidden="true" />
          <span>Adicionar foto</span>
        </button>
      )}
      <figcaption>
        <strong>{label}</strong>
        <span>{photo ? `Foto de ${photo.date.slice(8)}/${photo.date.slice(5, 7)}` : hint}</span>
        {photo && (
          <span className="cz-photo-actions">
            <button type="button" className="pz-link" onClick={() => input.current?.click()}>
              Trocar
            </button>
            <button type="button" className="pz-icon-btn" onClick={onRemove} aria-label={`Apagar foto: ${label}`}>
              <Trash2 size={14} />
            </button>
          </span>
        )}
      </figcaption>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture={wide ? undefined : "user"}
        hidden
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </figure>
  );
}

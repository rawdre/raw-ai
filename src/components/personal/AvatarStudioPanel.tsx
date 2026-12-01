"use client";

import { useRef } from "react";
import { Camera, Clock, Sparkles, X } from "lucide-react";
import { MAX_REQUESTS } from "@/lib/personal/avatarRules";
import type { AvatarStudio } from "./useAvatar";

/** "Crie seu personagem": send a photo, wait for the studio, then see the finished avatar. */
export function AvatarStudioPanel({ studio }: { studio: AvatarStudio }) {
  const input = useRef<HTMLInputElement>(null);
  const { status, loaded, busy, error, avatarSrc } = studio;
  if (!loaded) return null;

  const left = Math.max(0, MAX_REQUESTS - status.requests);
  const pending = status.state === "pending";
  const canSend = !pending && left > 0 && !busy;

  return (
    <section className="az-studio">
      <h2 className="pz-poster pz-h2">
        Seu personagem <small>estúdio de avatar</small>
      </h2>
      <div className="az-card">
        <div className="az-art">
          {pending ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/api/personal/avatar/photo" alt="A foto que você mandou" className="az-sent" />
          ) : avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarSrc} alt="Seu avatar" />
          ) : (
            <div className="az-empty" aria-hidden>
              <Sparkles size={28} />
            </div>
          )}
          {pending && (
            <span className="az-badge">
              <Clock size={13} aria-hidden /> Na fila do estúdio
            </span>
          )}
        </div>
        <div className="az-copy">
          {pending ? (
            <>
              <p className="pz-poster az-title">Foto recebida</p>
              <p>O estúdio vai transformar essa foto no seu personagem, no estilo do jogo. Quando ficar pronto, ele aparece aqui e na sua meta do dia 28.</p>
            </>
          ) : avatarSrc ? (
            <>
              <p className="pz-poster az-title">Personagem pronto</p>
              <p>Esse é você no jogo. Ele também virou a sua meta do dia 28, ao lado das fotos de antes e depois.</p>
            </>
          ) : (
            <>
              <p className="pz-poster az-title">Vire personagem</p>
              <p>Mande uma foto sua e o estúdio cria o seu avatar no estilo do jogo, de óculos escuros e pôr do sol.</p>
            </>
          )}
          <ul className="az-tips">
            <li>Só você, rosto bem visível, de frente, com boa luz</li>
            <li>Corpo até a cintura ou inteiro fica melhor</li>
            <li>Só mande foto sua, nunca de outra pessoa</li>
          </ul>
          <div className="az-actions">
            {!pending && (
              <button type="button" className="pz-btn pz-btn-hot" disabled={!canSend} onClick={() => input.current?.click()}>
                <Camera size={16} aria-hidden /> {busy ? "Enviando…" : avatarSrc ? "Pedir outro" : "Mandar minha foto"}
              </button>
            )}
            {pending && (
              <button type="button" className="pz-btn" disabled={busy} onClick={() => void studio.cancel()}>
                <X size={16} aria-hidden /> Cancelar pedido
              </button>
            )}
            <span className="pz-fine">
              {left} de {MAX_REQUESTS} pedidos restantes
            </span>
          </div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void studio.send(file);
            }}
          />
          {error && (
            <p className="pz-err" role="alert">
              {error}
            </p>
          )}
          <p className="pz-fine">
            Privado: a foto fica guardada só para o estúdio, com acesso restrito, e é apagada assim que o avatar fica pronto. Só você vê o seu avatar.
          </p>
        </div>
      </div>
    </section>
  );
}

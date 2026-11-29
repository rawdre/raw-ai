"use client";

import { useState } from "react";
import { Copy, Share2, UserPlus } from "lucide-react";

const ERRORS: Record<string, string> = {
  bad_name: "Use só o primeiro nome (letras e números).",
  exists: "Essa pessoa já tem conta. Ela entra com o nome e a senha dela.",
  no_store: "O armazenamento de contas ainda não está ligado no servidor.",
};

/** André only: makes a one-time invite link so someone can create their own login. */
export function InvitePanel({ enabled }: { enabled: boolean }) {
  const [name, setName] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    setLink(null);
    try {
      const res = await fetch("/api/personal/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && typeof json.url === "string") setLink(json.url);
      else setError(ERRORS[json.error] ?? "Não consegui criar o convite. Tente de novo.");
    } catch {
      setError("Sem conexão. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!link) return;
    const text = `Seu acesso ao treino de 15 minutos (Operação Shape). Abra no celular e crie sua senha:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "RAW Treino", text, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // share sheet dismissed: nothing to do
    }
  }

  return (
    <section className="cz-invite" aria-label="Convidar alguém">
      <h2 className="pz-poster pz-h2">
        Treinar junto <small>cada pessoa tem login, metas e pontos próprios · vê Hoje, Calistenia e Placar</small>
      </h2>
      {!enabled ? (
        <p className="pz-fine">Convites ficam disponíveis quando o armazenamento de contas estiver ligado no servidor.</p>
      ) : (
        <form className="cz-invite-form" onSubmit={create}>
          <input
            className="pz-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Primeiro nome (ex.: Diana)"
            aria-label="Primeiro nome de quem você vai convidar"
            autoCapitalize="words"
            autoComplete="off"
            maxLength={40}
          />
          <button type="submit" className="pz-btn" disabled={busy || !name.trim()}>
            <UserPlus size={15} aria-hidden="true" /> {busy ? "Criando…" : "Criar convite"}
          </button>
        </form>
      )}
      {link && (
        <div className="cz-invite-link">
          <p className="pz-fine">Link de uso único, vale 7 dias. Mande só para essa pessoa.</p>
          <button type="button" className="pz-btn pz-btn-hot" onClick={share}>
            {typeof navigator !== "undefined" && "share" in navigator ? <Share2 size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? "Link copiado" : "Enviar convite"}
          </button>
        </div>
      )}
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

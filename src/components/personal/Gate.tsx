"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

const MIN_PASSWORD = 6;

type Props = {
  configured: boolean;
  /** A valid invite from the link: show "create your password" instead of the login. */
  invite?: { token: string; id: string } | null;
  inviteBroken?: boolean;
};

const INVITE_ERRORS: Record<string, string> = {
  used_invite: "Esse convite já foi usado. Entre com seu nome e senha.",
  invalid_invite: "Convite vencido. Peça um novo ao André.",
  weak_password: `A senha precisa de pelo menos ${MIN_PASSWORD} caracteres.`,
};

export function Gate({ configured, invite, inviteBroken }: Props) {
  const router = useRouter();
  const [name, setName] = useState(invite ? capitalize(invite.id) : "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(inviteBroken ? INVITE_ERRORS.invalid_invite : null);
  const [busy, setBusy] = useState(false);
  const creating = Boolean(invite);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !password || busy) return;
    if (creating && password.length < MIN_PASSWORD) return setError(INVITE_ERRORS.weak_password);
    if (creating && password !== confirm) return setError("As duas senhas não são iguais.");
    setBusy(true);
    setError(null);
    try {
      const res = creating
        ? await fetch("/api/personal/invite", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: invite?.token, name, password }),
          })
        : await fetch("/api/personal/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, password }),
          });
      if (res.ok) {
        // Drop the invite token from the address bar before showing the area.
        router.replace("/personal");
        router.refresh();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (creating) setError(INVITE_ERRORS[json.error] ?? "Não consegui criar a conta. Tente de novo.");
      else setError(res.status === 401 ? "Nome ou senha incorretos." : res.status === 429 ? "Muitas tentativas erradas. Espere 30 minutos." : "Área indisponível no momento.");
      setPassword("");
      setConfirm("");
    } catch {
      setError("Sem conexão. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pz-gate">
      <div className="pz-gate-bg" aria-hidden="true" />
      <form className="pz-gate-card" onSubmit={submit}>
        <Link href="/" className="pz-back">
          <ArrowLeft size={14} /> Raw AI
        </Link>
        <div className="pz-gate-lock">
          <Lock size={26} />
        </div>
        <h1 className="pz-poster pz-gate-title">{creating ? "Seu acesso" : "Personal"}</h1>
        <p className="pz-gate-sub">
          {creating ? "Crie sua senha. Seu progresso fica no seu celular e na sua conta." : "Entre com seu nome (ou e-mail) e sua senha."}
        </p>
        {configured ? (
          <>
            <input
              type="text"
              name="username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome ou e-mail"
              aria-label="Seu nome ou e-mail"
              autoComplete="username"
              autoCapitalize="words"
              autoCorrect="off"
              spellCheck={false}
              readOnly={creating}
              autoFocus={!creating}
              className="pz-input pz-gate-input"
            />
            <input
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={creating ? `Nova senha (mín. ${MIN_PASSWORD})` : "Senha"}
              aria-label={creating ? "Nova senha" : "Senha"}
              autoComplete={creating ? "new-password" : "current-password"}
              autoFocus={creating}
              className="pz-input pz-gate-input"
            />
            {creating && (
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repita a senha"
                aria-label="Repita a senha"
                autoComplete="new-password"
                className="pz-input pz-gate-input"
              />
            )}
            <button type="submit" disabled={busy || !name.trim() || !password} className="pz-btn pz-btn-hot pz-gate-btn">
              {busy ? "Abrindo…" : creating ? "Criar conta e entrar" : "Entrar"}
            </button>
            {creating && <p className="pz-fine">Dica: depois toque em Compartilhar → “Adicionar à Tela de Início” para usar como app.</p>}
          </>
        ) : (
          <p className="pz-gate-err">Área ainda não configurada neste servidor.</p>
        )}
        {error && (
          <p className="pz-gate-err" role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}

function capitalize(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

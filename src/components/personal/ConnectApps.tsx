"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Link2, RefreshCw, Watch } from "lucide-react";

type Status = { linked: boolean; name: string | null; owner: boolean };

type Props = {
  status: Status;
  /** ?strava=… after coming back from Strava. */
  result: string | null;
  syncedCount: number;
  feedStatus: "off" | "ok" | "error";
};

const RESULTS: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Strava conectado! Suas caminhadas e pedaladas agora entram sozinhas." },
  negado: { ok: false, text: "A conexão foi cancelada no Strava. Toque em Conectar Strava para tentar de novo." },
  permissao: { ok: false, text: "Faltou a permissão das atividades. Tente de novo e deixe marcada a opção de ver suas atividades." },
  limite: { ok: false, text: "O Strava ainda não liberou vaga para mais uma pessoa. Avise o André: ele precisa pedir mais vagas no Strava." },
  expirou: { ok: false, text: "A conexão demorou demais. Toque em Conectar Strava de novo." },
  indisponivel: { ok: false, text: "A conexão com o Strava não está disponível agora." },
  erro: { ok: false, text: "Não consegui conectar com o Strava. Tente de novo em alguns minutos." },
};

/** Link Strava (and, through Strava, any watch or fitness app) so walks and rides count by themselves. */
export function ConnectApps({ status, result, syncedCount, feedStatus }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const banner = result ? RESULTS[result] ?? RESULTS.erro : null;

  // Drop ?strava=… from the address bar so a reload does not repeat the message.
  useEffect(() => {
    if (result) router.replace("/personal", { scroll: false });
  }, [result, router]);

  async function unlink() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/personal/strava", { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      router.refresh();
    } catch {
      setError("Não consegui desconectar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gz-connect" aria-labelledby="gz-connect-title">
      <h2 id="gz-connect-title" className="pz-poster pz-h2">
        <Link2 size={18} aria-hidden="true" /> Strava e relógio <small>caminhada e pedal entram sozinhos</small>
      </h2>

      {banner && (
        <p className={banner.ok ? "gz-banner ok" : "gz-banner bad"} role="status">
          {banner.text}
        </p>
      )}

      {status.linked ? (
        <div className="gz-linked">
          <CheckCircle2 size={20} aria-hidden="true" />
          <div>
            <strong>Strava conectado{status.name ? ` · ${status.name}` : ""}</strong>
            <span>
              {feedStatus === "error"
                ? "O Strava não respondeu agora. As atividades voltam ao recarregar."
                : `${syncedCount} ${syncedCount === 1 ? "atividade sincronizada" : "atividades sincronizadas"} · recarregue a página para puxar as novas`}
            </span>
          </div>
          {status.owner ? null : (
            <button type="button" className="pz-link" onClick={unlink} disabled={busy}>
              Desconectar
            </button>
          )}
        </div>
      ) : (
        <a className="pz-btn pz-btn-hot gz-strava-btn" href="/api/personal/strava/connect">
          <RefreshCw size={16} aria-hidden="true" /> Conectar Strava
        </a>
      )}
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}

      <details className="gz-guide" open={!status.linked}>
        <summary>
          <Watch size={15} aria-hidden="true" /> Passo a passo para ligar Strava, relógio ou app de saúde
        </summary>
        <ol className="gz-steps">
          <li>
            <strong>Crie sua conta no Strava (grátis).</strong> Baixe o app Strava na loja do celular e entre com seu e-mail ou Google.
          </li>
          <li>
            <strong>Ligue o seu relógio ou app ao Strava</strong> (pule se você grava as caminhadas direto no Strava):
            <ul>
              <li>
                <b>iPhone / Apple Watch:</b> no app Strava, abra Configurações → Aplicativos, serviços e dispositivos → Saúde, e ative o envio de atividades.
              </li>
              <li>
                <b>Garmin:</b> no app Garmin Connect, abra Configurações → Apps conectados → Strava → Conectar.
              </li>
              <li>
                <b>Samsung Health / Galaxy Watch:</b> no Samsung Health, abra Configurações → Serviços conectados → Strava.
              </li>
              <li>
                <b>Outros relógios (Amazfit, Polar, Coros, Suunto, Fitbit…):</b> procure “Strava” em Apps conectados ou Parceiros no app do relógio.
              </li>
            </ul>
          </li>
          <li>
            <strong>Volte aqui e toque em “Conectar Strava”.</strong> Na tela do Strava, deixe marcada a opção de ver suas atividades e toque em Autorizar.
          </li>
          <li>
            <strong>Pronto.</strong> Toda caminhada ou pedalada gravada aparece no jogo sozinha: conta para a missão do dia e dá pontos no placar. Não precisa
            registrar à mão. Os nomes dos menus podem mudar um pouco conforme a versão do app.
          </li>
        </ol>
        <p className="pz-fine">O jogo só lê suas atividades. Nada é publicado no seu Strava, e você pode desconectar quando quiser.</p>
      </details>
    </section>
  );
}

import { Lock, Trophy } from "lucide-react";
import type { Saga } from "@/lib/personal/types";

const LEVEL_TAG = { ok: "Vitória", warn: "Em jogo", bad: "Chefão" } as const;

/** The dossier told as a season: episodes, unlocked achievements and the next episode's quests. */
export function DossierSaga({ saga }: { saga: Saga }) {
  const unlocked = saga.achievements.filter((a) => a.done).length;
  return (
    <section className="pz-saga">
      <h2 className="pz-poster pz-h2">
        {saga.title} <small>{saga.episodes.length} episódios</small>
      </h2>
      <p className="pz-fine">{saga.intro}</p>

      <ol className="pz-episodes">
        {saga.episodes.map((ep) => (
          <li key={ep.n} className={`pz-episode ${ep.level}`}>
            <div className="pz-ep-num" aria-hidden>
              {String(ep.n).padStart(2, "0")}
            </div>
            <div className="pz-ep-body">
              <p className="pz-ep-kicker">
                Ep. {ep.n} · {ep.date} <span className={`pz-ep-tag ${ep.level}`}>{LEVEL_TAG[ep.level]}</span>
              </p>
              <h3 className="pz-poster pz-ep-title">{ep.title}</h3>
              <p>{ep.text}</p>
              {ep.stats.length > 0 && (
                <dl className="pz-ep-stats">
                  {ep.stats.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {ep.loot && (
                <p className="pz-ep-loot">
                  <Trophy size={14} aria-hidden /> Conquista: {ep.loot}
                </p>
              )}
            </div>
          </li>
        ))}
        <li className="pz-episode next">
          <div className="pz-ep-num" aria-hidden>
            {String(saga.episodes.length + 1).padStart(2, "0")}
          </div>
          <div className="pz-ep-body">
            <p className="pz-ep-kicker">Em breve</p>
            <h3 className="pz-poster pz-ep-title">{saga.next.title}</h3>
            <ul className="pz-quests">
              {saga.next.quests.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        </li>
      </ol>

      <h2 className="pz-poster pz-h2">
        Conquistas{" "}
        <small>
          {unlocked}/{saga.achievements.length} desbloqueadas
        </small>
      </h2>
      <ul className="pz-badges">
        {saga.achievements.map((a) => (
          <li key={a.name} className={a.done ? "done" : "locked"}>
            {a.done ? <Trophy size={18} aria-hidden /> : <Lock size={18} aria-hidden />}
            <strong>{a.name}</strong>
            <span>{a.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

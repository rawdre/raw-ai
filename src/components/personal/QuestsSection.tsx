"use client";

import { Check, ChevronDown, Crown, FileText } from "lucide-react";
import { docUrl } from "@/lib/personal/docs";
import type { Quest } from "@/lib/personal/types";
import { FUND_NOTE, dateKey, fundStatus, questItemKey, questProgress } from "./game";
import type { TabProps } from "./MissionsTab";

type Props = Omit<TabProps, "data"> & { quests: Quest[] };

/** Priority missions with their own checklist, pinned above everything else in Missões. */
export function QuestsSection({ quests, state, update, celebrate }: Props) {
  if (quests.length === 0) return null;

  const toggle = (id: string) =>
    update((prev) => ({ ...prev, story: prev.story.includes(id) ? prev.story.filter((s) => s !== id) : [...prev.story, id] }));

  function finish(quest: Quest) {
    const wasDone = state.story.includes(quest.id);
    toggle(quest.id);
    if (!wasDone) celebrate(quest.boss ? "CHEFÃO DERROTADO" : "Missão principal cumprida", `${quest.name} · +${quest.xp} XP`);
  }

  const setNote = (key: string, value: string) => update((prev) => ({ ...prev, notes: { ...prev.notes, [key]: value } }));

  return (
    <section>
      <h2 className="pz-poster pz-h2">
        <Crown size={18} aria-hidden="true" /> Missões principais
      </h2>
      <div className="pz-quests">
        {quests.map((q) => {
          const done = state.story.includes(q.id);
          const { done: ticked, total } = questProgress(q, state);
          return (
            <details key={q.id} className={`pz-quest${q.boss ? " boss" : ""}${done ? " done" : ""}`} open={!done}>
              <summary>
                <span className="pz-quest-title">
                  {q.boss && <span className="pz-boss-badge">Chefão final</span>}
                  <strong>{q.name}</strong>
                  <span className="pz-when">{q.when}</span>
                  <span className="pz-xp">+{q.xp}</span>
                </span>
                <span className="pz-quest-count">
                  {done ? "Cumprida" : `${ticked}/${total}`}
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </summary>

              <div className="pz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={ticked} aria-label={`Progresso: ${q.name}`}>
                <div className="pz-bar-fill pz-bar-cyan" style={{ width: `${total ? (ticked / total) * 100 : 0}%` }} />
              </div>
              <p className="pz-quest-goal">{q.goal}</p>
              {q.fund && <FundMeter fund={q.fund} saved={state.notes[`${q.id}:${FUND_NOTE}`]} onSaved={(v) => setNote(`${q.id}:${FUND_NOTE}`, v)} />}

              {q.docs && q.docs.length > 0 && <QuestDocs docs={q.docs} />}

              {q.steps.map((step) => (
                <div key={step.title} className="pz-quest-step">
                  <h3>{step.title}</h3>
                  <ul className="pz-checks">
                    {step.items.map((item) => {
                      const key = questItemKey(q, item.id);
                      const on = state.story.includes(key);
                      return (
                        <li key={item.id}>
                          <button type="button" onClick={() => toggle(key)} className={on ? "pz-check on" : "pz-check"} aria-pressed={on}>
                            <span className="pz-box">{on && <Check size={14} />}</span>
                            <span className="pz-check-name">{item.text}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              {q.facts?.map((f) => (
                <div key={f.title} className="pz-quest-facts">
                  <h3>{f.title}</h3>
                  <ul>
                    {f.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}

              {q.script && (
                <div className="pz-quest-facts">
                  <h3>O que dizer no atendimento</h3>
                  <blockquote className="pz-quest-script">{q.script}</blockquote>
                </div>
              )}

              {q.notes && q.notes.length > 0 && (
                <div className="pz-quest-facts">
                  <h3>Anotações</h3>
                  {q.notes.map((n) => {
                    const key = `${q.id}:${n.id}`;
                    return (
                      <label key={n.id} className="pz-quest-note">
                        <span>{n.label}</span>
                        <input className="pz-input" value={state.notes[key] ?? ""} maxLength={500} onChange={(e) => setNote(key, e.target.value)} />
                      </label>
                    );
                  })}
                </div>
              )}

              <button type="button" className={done ? "pz-quest-done on" : "pz-quest-done"} onClick={() => finish(q)} aria-pressed={done}>
                <Check size={16} aria-hidden="true" /> {done ? "Missão cumprida" : "Marcar missão como cumprida"}
              </button>
            </details>
          );
        })}
      </div>
    </section>
  );
}

function money(n: number, currency: "BRL" | "USD"): string {
  return n.toLocaleString(currency === "BRL" ? "pt-BR" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 });
}

type FundProps = { fund: NonNullable<Quest["fund"]>; saved: string | undefined; onSaved: (value: string) => void };

/** How much is saved toward the goal, what is left and how much per day until the deadline. */
function FundMeter({ fund, saved, onSaved }: FundProps) {
  const s = fundStatus(fund, saved, dateKey());
  const pct = Math.min(100, (s.saved / fund.target) * 100);
  const deadline = `${fund.deadline.slice(8)}/${fund.deadline.slice(5, 7)}`;
  return (
    <div className="pz-fund">
      <div className="pz-fund-head">
        <strong>
          {money(s.saved, fund.currency)} <span>de {money(fund.target, fund.currency)}</span>
        </strong>
        <span>{s.left === 0 ? "Meta batida!" : `Faltam ${money(s.left, fund.currency)}`}</span>
      </div>
      <div className="pz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={fund.target} aria-valuenow={Math.min(s.saved, fund.target)} aria-label="Dinheiro juntado">
        <div className="pz-bar-fill pz-fund-fill" style={{ width: `${pct}%` }} />
      </div>
      {s.left > 0 && (
        <p className="pz-fund-pace">
          {s.days > 0 ? `${s.days} ${s.days === 1 ? "dia" : "dias"} até ${deadline} · juntar ${money(Math.ceil(s.perDay), fund.currency)} por dia` : `O prazo de ${deadline} passou.`}
        </p>
      )}
      <label className="pz-quest-note">
        <span>Quanto já juntei</span>
        <input className="pz-input" inputMode="decimal" placeholder="Ex.: 1.500" value={saved ?? ""} maxLength={20} onChange={(e) => onSaved(e.target.value)} />
      </label>
    </div>
  );
}

/** Links to the quest's private PDFs (open in a new tab; only the owner's session can load them). */
function QuestDocs({ docs }: { docs: NonNullable<Quest["docs"]> }) {
  return (
    <div className="pz-quest-docs">
      {docs.map((d) => {
        const href = docUrl(d.id);
        if (!href) return null;
        return (
          <a key={d.id} className="pz-quest-doc" href={href} target="_blank" rel="noopener noreferrer">
            <FileText size={16} aria-hidden="true" /> {d.label}
          </a>
        );
      })}
    </div>
  );
}

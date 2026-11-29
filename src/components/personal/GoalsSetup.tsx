"use client";

import { useState } from "react";
import { Bike, Dumbbell, Footprints, Swords, Target, Timer } from "lucide-react";
import { CALI_LABEL, GOALS, MAX_MISSIONS, SPORTS, SPORT_IDS, type GoalId, type MealPlan, type Mission, type MissionKind, type Profile, type SportId, type Unit } from "./score";

const MEAL_PLANS: { id: MealPlan; label: string; blurb: string }[] = [
  { id: "all", label: "As 3 refeições", blurb: "Café, almoço e jantar · +5 pontos cada foto" },
  { id: "lunch", label: "Só o almoço", blurb: "Uma foto por dia · +5 pontos" },
  { id: "none", label: "Sem fotos", blurb: "Só os treinos" },
];

export const SPORT_ICONS: Record<MissionKind, typeof Bike> = { cali: Timer, walk: Footprints, bike: Bike, fight: Swords, gym: Dumbbell };

type Props = { name: string; current: Profile | null; onSave: (profile: Profile) => void; onCancel?: () => void };

function defaultMission(kind: MissionKind): Mission {
  if (kind === "cali") return { kind, unit: "min", target: 15 };
  const sport = SPORTS[kind];
  return { kind, unit: "min", target: sport.min[1] ?? sport.min[0] };
}

/** First visit: ask each person what they want, so their daily missions fit their own goals. */
export function GoalsSetup({ name, current, onSave, onCancel }: Props) {
  const [goal, setGoal] = useState<GoalId | null>(current?.goal ?? null);
  const [missions, setMissions] = useState<Mission[]>(current?.missions ?? []);
  const [meals, setMeals] = useState<MealPlan>(current?.meals ?? "all");

  const picked = (kind: MissionKind) => missions.find((m) => m.kind === kind);

  function toggle(kind: MissionKind) {
    setMissions((prev) => (prev.some((m) => m.kind === kind) ? prev.filter((m) => m.kind !== kind) : prev.length >= MAX_MISSIONS ? prev : [...prev, defaultMission(kind)]));
  }

  function change(kind: SportId, patch: Partial<Mission>) {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.kind !== kind) return m;
        const next = { ...m, ...patch };
        // Switching min ↔ km resets the target to a sensible value for that unit.
        if (patch.unit && patch.unit !== m.unit) next.target = (patch.unit === "km" ? SPORTS[kind].km : SPORTS[kind].min)[1];
        return next;
      }),
    );
  }

  const ready = goal !== null && missions.length > 0;

  return (
    <section className="gz-setup" aria-labelledby="gz-setup-title">
      <p className="pz-kicker">
        <Target size={13} aria-hidden="true" /> {current ? "Suas metas" : "Antes de começar"}
      </p>
      <h2 id="gz-setup-title" className="pz-poster gz-setup-title">
        {name}, qual é a sua missão?
      </h2>
      <p className="pz-fine">Suas escolhas viram as suas missões de todo dia. Tudo o que você registrar dá pontos, mesmo fora das missões. Dá para mudar depois.</p>

      <fieldset className="gz-field">
        <legend>1 · Seu objetivo principal</legend>
        <div className="gz-options">
          {GOALS.map((g) => (
            <button key={g.id} type="button" className={goal === g.id ? "gz-opt on" : "gz-opt"} aria-pressed={goal === g.id} onClick={() => setGoal(g.id)}>
              <strong>{g.label}</strong>
              <span>{g.blurb}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="gz-field">
        <legend>2 · O que você quer fazer todo dia? (escolha uma ou mais)</legend>
        <div className="gz-sports">
          <SportToggle kind="cali" label={CALI_LABEL} hint="O desafio de 28 dias, com a história." on={Boolean(picked("cali"))} onToggle={() => toggle("cali")} />
          {SPORT_IDS.map((id) => {
            const mission = picked(id);
            const sport = SPORTS[id];
            return (
              <div key={id} className={mission ? "gz-sport on" : "gz-sport"}>
                <SportToggle kind={id} label={sport.label} hint={sport.hint} on={Boolean(mission)} onToggle={() => toggle(id)} />
                {mission && (
                  <div className="gz-sport-goal">
                    {sport.units.length > 1 && (
                      <div className="gz-chips" role="group" aria-label={`Medir ${sport.label} em`}>
                        {sport.units.map((u: Unit) => (
                          <button key={u} type="button" className={mission.unit === u ? "gz-chip on" : "gz-chip"} aria-pressed={mission.unit === u} onClick={() => change(id, { unit: u })}>
                            {u === "km" ? "Quilômetros" : "Minutos"}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="gz-chips" role="group" aria-label={`Meta diária de ${sport.label}`}>
                      {(mission.unit === "km" ? sport.km : sport.min).map((t) => (
                        <button key={t} type="button" className={mission.target === t ? "gz-chip on" : "gz-chip"} aria-pressed={mission.target === t} onClick={() => change(id, { target: t })}>
                          {t} {mission.unit}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="gz-field">
        <legend>3 · Fotos do que você come</legend>
        <div className="gz-options">
          {MEAL_PLANS.map((p) => (
            <button key={p.id} type="button" className={meals === p.id ? "gz-opt on" : "gz-opt"} aria-pressed={meals === p.id} onClick={() => setMeals(p.id)}>
              <strong>{p.label}</strong>
              <span>{p.blurb}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="gz-setup-actions">
        <button type="button" className="pz-btn pz-btn-hot cz-big-btn" disabled={!ready} onClick={() => goal && onSave({ goal, missions, meals, at: Date.now() })}>
          {current ? "Salvar metas" : "Começar o jogo"}
        </button>
        {onCancel && (
          <button type="button" className="pz-link" onClick={onCancel}>
            Cancelar
          </button>
        )}
        {!ready && <span className="pz-fine">Escolha o objetivo e pelo menos uma missão.</span>}
      </div>
    </section>
  );
}

function SportToggle({ kind, label, hint, on, onToggle }: { kind: MissionKind; label: string; hint: string; on: boolean; onToggle: () => void }) {
  const Icon = SPORT_ICONS[kind];
  return (
    <button type="button" className={on ? "gz-opt gz-sport-toggle on" : "gz-opt gz-sport-toggle"} aria-pressed={on} onClick={onToggle}>
      <Icon size={20} aria-hidden="true" />
      <span className="gz-sport-text">
        <strong>{label}</strong>
        <span>{hint}</span>
      </span>
    </button>
  );
}

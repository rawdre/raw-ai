"use client";

import { useState } from "react";
import { Target } from "lucide-react";
import { GOALS, WALK_OPTIONS, type GoalId, type MealPlan, type Profile } from "./score";

const MEAL_PLANS: { id: MealPlan; label: string; blurb: string }[] = [
  { id: "all", label: "As 3 refeições", blurb: "Café, almoço e jantar · +5 pontos cada foto" },
  { id: "lunch", label: "Só o almoço", blurb: "Uma foto por dia · +5 pontos" },
  { id: "none", label: "Sem fotos", blurb: "Só treino e caminhada" },
];

type Props = { name: string; current: Profile | null; onSave: (profile: Profile) => void; onCancel?: () => void };

/** First visit: ask each person what they want, so their daily missions fit their own goals. */
export function GoalsSetup({ name, current, onSave, onCancel }: Props) {
  const [goal, setGoal] = useState<GoalId | null>(current?.goal ?? null);
  const [walkMin, setWalkMin] = useState<number>(current?.walkMin ?? 20);
  const [meals, setMeals] = useState<MealPlan>(current?.meals ?? "all");

  return (
    <section className="gz-setup" aria-labelledby="gz-setup-title">
      <p className="pz-kicker">
        <Target size={13} aria-hidden="true" /> Antes de começar
      </p>
      <h2 id="gz-setup-title" className="pz-poster gz-setup-title">
        {name}, qual é a sua missão?
      </h2>
      <p className="pz-fine">Suas respostas viram as suas missões de todo dia. Dá para mudar depois.</p>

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
        <legend>2 · Caminhada (ou pedal) por dia</legend>
        <div className="gz-chips">
          {WALK_OPTIONS.map((m) => (
            <button key={m} type="button" className={walkMin === m ? "gz-chip on" : "gz-chip"} aria-pressed={walkMin === m} onClick={() => setWalkMin(m)}>
              {m} min
            </button>
          ))}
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
        <button type="button" className="pz-btn pz-btn-hot cz-big-btn" disabled={!goal} onClick={() => goal && onSave({ goal, walkMin, meals, at: Date.now() })}>
          {current ? "Salvar metas" : "Começar o jogo"}
        </button>
        {onCancel && (
          <button type="button" className="pz-link" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </section>
  );
}

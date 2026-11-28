// Elegir cuántos saltos de +0,5 subir.
import { MAX_VIRTUAL_STEPS, STEP_MULT } from "../../config/constants.js";
import { formatDecimal } from "../../lib/format.js";

export function StepPicker({ steps, setSteps, multFrom }) {
  const label = n => `×${formatDecimal(multFrom + n * STEP_MULT, 2)}`;
  return (
    <div className="stepper">
      <button type="button" className="btn ghost" disabled={steps <= 1} onClick={() => setSteps(steps - 1)} aria-label="Un salto menos">−</button>
      <div className="stepper-v">
        <b>{steps} {steps === 1 ? "salto" : "saltos"}</b>
        <span className="sub">{label(0)} → {label(steps)}</span>
      </div>
      <button type="button" className="btn ghost" disabled={steps >= MAX_VIRTUAL_STEPS} onClick={() => setSteps(steps + 1)} aria-label="Un salto más">+</button>
    </div>
  );
}

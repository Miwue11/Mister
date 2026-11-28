// Subida virtual: solo para jugadores que ya están en el tope gratis de Mister (×4).
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { FundsCheck, useFundsState } from "../../components/FundsCheck.jsx";
import { NeedIdentity } from "../../components/NeedIdentity.jsx";
import { MAX_FREE_MULT, STEP_MULT } from "../../config/constants.js";
import { calcSubida, effectiveClause, freeStepsTotal, validatorsFor, virtualBlockReason } from "../../lib/clauses.js";
import { displayName, formatMoney, formatRatio } from "../../lib/format.js";
import { requestSubida } from "../../services/operations.js";
import { useAction } from "../../hooks/useAction.js";
import { useLiga } from "../../state/LigaProvider.jsx";
import { StepPicker } from "./StepPicker.jsx";
import { SubidaResult } from "./SubidaResult.jsx";

function SubidaForm({ me, eligible, onDone }) {
  const { ratio, pending } = useLiga();
  const [playerId, setPlayerId] = useState(eligible[0].id);
  const [steps, setSteps] = useState(1);
  const [funds, setFunds] = useState({ saldo: "", valor: "" });
  const budget = useFundsState(me, funds, setFunds);
  const { run, busy } = useAction();

  const player = eligible.find(p => p.id === playerId) || eligible[0];
  const calc = calcSubida({ player, steps, ratio, budget });
  const validators = validatorsFor({ solicitante: me }).map(displayName).join(" o ");

  const submit = async () => {
    const ok = await run(() => requestSubida({ player, me, calc, steps, pending }), "Enviado. Falta que un admin lo valide");
    if (ok) { setSteps(1); onDone(); }
  };

  return (
    <Card title="Subir cláusula virtual">
      <label htmlFor="sb-player">Jugador en el tope gratis de Mister</label>
      <select id="sb-player" value={player.id} onChange={e => { setPlayerId(e.target.value); setSteps(1); }}>
        {eligible.map(p => <option key={p.id} value={p.id}>{p.nombre} · {formatMoney(effectiveClause(p))}</option>)}
      </select>
      <label>Saltos de +{formatRatio(STEP_MULT)} sobre el multiplicador</label>
      <StepPicker steps={steps} setSteps={setSteps} multFrom={calc.multFrom} />
      <SubidaResult calc={calc} budget={budget} />
      <FundsCheck idPrefix="sb" funds={funds} setFunds={setFunds} />
      <div className="btns"><button className="btn ok" disabled={!calc.valid || busy} onClick={submit}>Pedir validación</button></div>
      <div className="note">Igual que en Mister: cada salto suma +{formatRatio(STEP_MULT)} al multiplicador y cada 1 € pagado sube {formatRatio(ratio)} € de cláusula. La virtual sigue al precio del jugador. Lo valida {validators} después de quitarte el dinero en Mister.</div>
    </Card>
  );
}

function NotEligible({ players }) {
  if (!players.length) return null;
  return (
    <Card title="Aún pueden subir gratis en Mister">
      <div className="sub">La app es solo para jugadores en el tope gratis (×{MAX_FREE_MULT}, {freeStepsTotal} saltos). Estos súbelos primero en Mister:</div>
      {players.map(p => (
        <div className="pl row" key={p.id}>
          <div className="pn">{p.nombre}</div>
          <span className="sub">{virtualBlockReason(p)?.split(":")[0]}</span>
        </div>
      ))}
    </Card>
  );
}

export function SubirSection({ goTo }) {
  const { me, players } = useLiga();
  const squad = players.filter(p => p.dueno === me);
  const eligible = squad.filter(p => !virtualBlockReason(p));
  const rest = squad.filter(p => virtualBlockReason(p));
  return (
    <NeedIdentity>
      {!squad.length && <Empty>No tienes jugadores registrados.</Empty>}
      {squad.length > 0 && !eligible.length && (
        <Empty>Ninguno de tus jugadores está en el tope gratis de Mister (×{MAX_FREE_MULT}). Mientras puedas subirlos gratis, hazlo en Mister.</Empty>
      )}
      {eligible.length > 0 && <SubidaForm me={me} eligible={eligible} onDone={() => goTo("pendientes")} />}
      <NotEligible players={rest} />
    </NeedIdentity>
  );
}

// Activar o quitar los avisos en este móvil.
import { useEffect, useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAction } from "../../hooks/useAction.js";
import { disablePush, enablePush, pushStatus } from "../../services/push.js";
import { useLiga } from "../../state/LigaProvider.jsx";

const TEXT = {
  "ios-install": "Instálala en la pantalla de inicio para activarlos",
  unsupported: "Este navegador no admite avisos",
  denied: "Bloqueados en los ajustes del navegador"
};

export function PushSettings() {
  const { me } = useLiga();
  const { run, busy } = useAction();
  const [status, setStatus] = useState(null);
  const refresh = () => pushStatus().then(setStatus);
  useEffect(() => { refresh(); }, []);

  return (
    <Card title="Avisos en el móvil">
      {TEXT[status] && <div className="note">{TEXT[status]}</div>}
      {!me && <div className="note">Elige quién eres</div>}
      {status === "granted" ? (
        <button className="btn ghost" disabled={busy} onClick={() => run(() => disablePush(me).then(refresh), "Avisos quitados en este móvil")}>Quitar avisos en este móvil</button>
      ) : status === "default" && (
        <button className="btn" disabled={busy || !me} onClick={() => run(() => enablePush(me).then(refresh), "Avisos activados")}>Activar avisos</button>
      )}
    </Card>
  );
}

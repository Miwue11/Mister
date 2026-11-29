// Activar o quitar los avisos en este móvil.
import { useEffect, useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAction } from "../../hooks/useAction.js";
import { disablePush, enablePush, pushStatus } from "../../services/push.js";
import { useLiga } from "../../state/LigaProvider.jsx";

const TEXT = {
  "ios-install": "En iPhone los avisos solo funcionan con la app instalada: añádela a la pantalla de inicio y ábrela desde el icono.",
  unsupported: "Este navegador no admite avisos. Prueba con Chrome en Android o con la app instalada en iPhone.",
  denied: "Has bloqueado los avisos para esta web. Actívalos en los ajustes del navegador y vuelve aquí."
};

export function PushSettings() {
  const { me } = useLiga();
  const { run, busy } = useAction();
  const [status, setStatus] = useState(null);
  const refresh = () => pushStatus().then(setStatus);
  useEffect(() => { refresh(); }, []);

  return (
    <Card title="Avisos en el móvil">
      <div className="sub">
        Te llega un aviso cuando: te clausulan o fichas en Mister · tienes una operación por validar (admins) ·
        validan o rechazan la tuya · empieza la jornada (3 h antes) · Mister paga los premios de la jornada.
      </div>
      {TEXT[status] && <div className="note">{TEXT[status]}</div>}
      {!me && <div className="note">Primero elige quién eres arriba.</div>}
      {status === "granted" ? (
        <button className="btn ghost" disabled={busy} onClick={() => run(() => disablePush(me).then(refresh), "Avisos quitados en este móvil")}>Quitar avisos en este móvil</button>
      ) : status === "default" && (
        <button className="btn" disabled={busy || !me} onClick={() => run(() => enablePush(me).then(refresh), "Avisos activados")}>Activar avisos</button>
      )}
    </Card>
  );
}

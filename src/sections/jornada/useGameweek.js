// Jornada elegida: la actual sale en directo de jornada/actual; las pasadas, del archivo jornadas/{n}.
import { useState } from "react";
import { useDoc } from "../../hooks/useDoc.js";
import { useLiga } from "../../state/LigaProvider.jsx";

export function useGameweek() {
  const { jornada, equipos, premios } = useLiga();
  const current = jornada?.numero ?? null;
  const [picked, setPicked] = useState(null);
  const numero = picked ?? current;
  const isCurrent = numero === current;
  const { data: archived, loading } = useDoc(!isCurrent && numero ? `jornadas/${numero}` : null);

  const data = isCurrent
    ? { ...(jornada || {}), equipos: equipos?.equipos || {}, premios: premios?.[numero] || null }
    : archived
      ? { ...archived, enDirecto: false, premios: archived.premios || premios?.[numero] || null }
      : null;

  return { numero, current, isCurrent, data, loading, go: n => setPicked(n === current ? null : n) };
}

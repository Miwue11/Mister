// Ficha de jugador a pantalla completa: cualquier sección la abre con useSheet().open(jugador).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PlayerSheet } from "../components/player-sheet/PlayerSheet.jsx";

const SheetContext = createContext({ open: () => {}, close: () => {} });

// Normaliza lo que llega de cada sección (jugador de plantilla, de partido o del once ideal).
const toRef = p => ({
  id: String(p.misterId || p.id || ""),
  nombre: p.nombre || "",
  pos: p.pos ?? p.posicion ?? null,
  equipo: p.equipo ?? null,
  foto: p.foto || null,
  pts: p.pts ?? null,
  jugado: p.jugado,
  vivo: !!p.vivo,
  eventos: p.eventos || [],
  dueno: p.dueno || null
});

export function SheetProvider({ children }) {
  const [player, setPlayer] = useState(null);
  const open = useCallback(p => p && (p.misterId || p.id) && setPlayer(toRef(p)), []);
  const close = useCallback(() => setPlayer(null), []);
  useEffect(() => {
    if (!player) return;
    const onKey = e => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("noscroll");
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("noscroll"); };
  }, [player, close]);
  const value = useMemo(() => ({ open, close }), [open, close]);
  return (
    <SheetContext.Provider value={value}>
      {children}
      {player && <PlayerSheet player={player} onClose={close} />}
    </SheetContext.Provider>
  );
}

export const useSheet = () => useContext(SheetContext);

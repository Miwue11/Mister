// Elegir modo claro, oscuro o el del móvil (se guarda en este dispositivo).
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { getThemePref, setThemePref } from "../../lib/theme.js";

const OPTIONS = [{ value: "light", label: "Claro" }, { value: "dark", label: "Oscuro" }, { value: "auto", label: "Como el móvil" }];

export function ThemeSettings() {
  const [pref, setPref] = useState(getThemePref);
  const pick = v => { setThemePref(v); setPref(v); };
  return (
    <Card title="Apariencia">
      <div className="seg seg3 theme-pick">
        {OPTIONS.map(o => <button key={o.value} type="button" className={pref === o.value ? "on" : ""} onClick={() => pick(o.value)}>{o.label}</button>)}
      </div>
      <div className="sub" style={{ marginTop: 8 }}>Solo cambia en este móvil.</div>
    </Card>
  );
}

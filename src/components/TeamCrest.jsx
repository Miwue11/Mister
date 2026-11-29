import { useState } from "react";
import { MISTER_CDN } from "../config/constants.js";

export function TeamCrest({ teamId, laliga, size = 28 }) {
  const [failed, setFailed] = useState(false);
  const url = laliga?.equipos?.[teamId]?.escudo || (teamId ? `${MISTER_CDN}file/cdn-common/teams/${teamId}.png` : null);
  if (!url || failed || !url.startsWith(MISTER_CDN)) return <span className="crest-ph" style={{ width: size, height: size }} />;
  return <img className="crest" alt="" width={size} height={size} src={url} onError={() => setFailed(true)} />;
}

export const teamName = (teamId, laliga) => laliga?.equipos?.[teamId]?.nombre || `Equipo ${teamId}`;

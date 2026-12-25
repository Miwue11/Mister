# Datos de Mister para La Liguilla

La app de cláusulas virtuales se ha retirado. Este repo solo lee Mister (solo lectura) y copia a Firebase
los datos que usa [La Liguilla](https://github.com/Miwue11/Mister-Juego). El contrato de esos datos está en
`docs/CONTRATO-DATOS.md` de aquel repo.

| Workflow | Qué hace |
|---|---|
| `sync-jornada.yml` (cada 5 min) | Partidos y puntos en directo, calendario, premios, fuentes de notas y fichas pedidas |
| `sync-mister.yml` (cada 3 h) | Jugadores (`pool/actual`), fichas, tabla de LaLiga y respaldo de valores |
| `diag-*.yml`, `probar-respaldo.yml` | Diagnósticos de solo lectura |

La app web está en el historial de git (hasta el commit `bfaf270`).

// Datos fijos de la liga. Cambiar aquí si entra o sale alguien.
export const MEMBERS = ["Miguel", "Agustin", "Jaime", "Carlos", "David"];
export const ADMINS = ["Agustin", "David"];
// Admins que pueden validar sus propias operaciones.
export const SELF_VALIDATORS = [];

// Mister: cada 1 € pagado sube la cláusula 2,5 € (sale de las capturas del juego).
export const DEFAULT_RATIO = 2.5;
// Multiplicador de cláusula en Mister: base ×1,5, +0,5 por salto, tope gratis ×4 (5 saltos).
// La app solo permite subir de forma virtual a jugadores que ya están en el tope gratis.
export const BASE_MULT = 1.5;
export const STEP_MULT = 0.5;
export const MAX_FREE_MULT = 4;
export const MAX_VIRTUAL_STEPS = 10;

// Puja máxima = saldo + 25 % del valor del equipo.
export const DEBT_FRACTION = 0.25;

export const POSITIONS = { 1: "PT", 2: "DF", 3: "MC", 4: "DL" };
export const MISTER_CDN = "https://cdn-mister.mundodeportivo.com/";

export const TABS = [
  { id: "jornada", label: "Jornada" },
  { id: "clasificacion", label: "Clasificación" },
  { id: "plantillas", label: "Plantillas" },
  { id: "subir", label: "Subir cláusula" },
  { id: "clausulazo", label: "Clausulazo" },
  { id: "pendientes", label: "Pendientes" },
  { id: "rankings", label: "Rankings" },
  { id: "historial", label: "Historial" },
  { id: "liga", label: "Liga" }
];

// Clave pública de avisos (Firebase → Configuración del proyecto → Cloud Messaging → Certificados web push).
// No es secreta. Vacía = el botón de avisos explica que falta configurarla.
export const VAPID_KEY = "BLQ_Gt-j8x-tcHBnkQZPnHwqxBNiFrWDNkkxa8z1XPiHLPuJrfVrIQ8rP5bAn_qccwmcziTUF8kC3DNZweBm-L0";

// Premios de jornada de la liga (los paga Mister): por puesto + 1 M por cada jugador en el once ideal.
export const PRIZE_BY_RANK = [7000000, 6500000, 6000000, 5500000, 5000000];
export const IDEAL_BONUS = 1000000;

// Color de cada miembro: marca sus jugadores en toda la app.
export const MEMBER_COLORS = { Miguel: "#e03131", Agustin: "#ffffff", Jaime: "#1f8ef0", Carlos: "#f2c230", David: "#2fa84f" };

// Avisos al móvil con Firebase Cloud Messaging. El token de cada móvil se guarda en avisos/{miembro}
// y la lectura de Mister (GitHub Actions) envía los avisos.
import { getMessaging, getToken, deleteToken, isSupported } from "firebase/messaging";
import { arrayRemove, arrayUnion, doc, setDoc } from "firebase/firestore";
import { app, db } from "../config/firebase.js";
import { VAPID_KEY } from "../config/constants.js";
import { UserError } from "../lib/errors.js";

const KEY = "avisosToken";
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

// "granted" | "denied" | "default" | "ios-install" | "unsupported"
export async function pushStatus() {
  if (isIos() && !isStandalone()) return "ios-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  if (!(await isSupported().catch(() => false))) return "unsupported";
  if (Notification.permission === "granted" && !localStorage.getItem(KEY)) return "default";
  return Notification.permission;
}

export async function enablePush(member) {
  if (!member) throw new UserError("Primero elige quién eres");
  if (!VAPID_KEY) throw new UserError("Falta configurar la clave de avisos de Firebase");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new UserError("Avisos bloqueados: actívalos en los ajustes del navegador");
  const reg = await navigator.serviceWorker.register("./sw.js");
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  if (!token) throw new UserError("El navegador no ha dado permiso para avisos");
  await setDoc(doc(db, "avisos", member), { tokens: arrayUnion(token), actualizado: Date.now() }, { merge: true });
  localStorage.setItem(KEY, token);
  reg.showNotification("Avisos activados", { body: "Te avisaremos de clausulazos, operaciones y premios.", icon: "icono-192.png", tag: "avisos-ok" });
}

export async function disablePush(member) {
  const token = localStorage.getItem(KEY);
  if (token && member) await setDoc(doc(db, "avisos", member), { tokens: arrayRemove(token) }, { merge: true });
  await deleteToken(getMessaging(app)).catch(() => {});
  localStorage.removeItem(KEY);
}

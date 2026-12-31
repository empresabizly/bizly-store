/**
 * Instalar Bizly Store como app desde el navegador. El navegador avisa una sola vez,
 * muy al principio, que se puede instalar: por eso se escucha desde main.tsx.
 * (Las tiendas de los clientes se instalan aparte: storePwa.ts e InstallBanner.)
 */
import { useEffect, useState } from 'react';

/** Cuando la app esté en Google Play, pega aquí su enlace y los botones irán allá en Android. */
export const PLAY_URL = '';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const KEY = 'bizly-app';
let ready: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

// En una tienda, el aviso es para instalar esa tienda y no Bizly.
const isOurs = () => document.querySelector('link[rel="manifest"]')?.getAttribute('href') === '/manifest.json';

function remember(installed: boolean) {
  try {
    if (installed) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Sin almacenamiento solo se pierde el recuerdo.
  }
}

export function listenForInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    if (!isOurs()) return;
    e.preventDefault();
    ready = e as InstallEvent;
    remember(false); // si se ofrece, es que no está (o la quitaron)
    changed();
  });
  window.addEventListener('appinstalled', () => {
    if (!isOurs()) return;
    ready = null;
    remember(true);
    changed();
  });
}

export function registerWorker() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}

export type Device = 'android' | 'iphone' | 'computadora';

export function deviceOf(ua: string, touchPoints = 0): Device {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1)) return 'iphone';
  return 'computadora';
}

/** Navegador metido en otra app (Instagram, Facebook, TikTok...): desde ahí no se puede instalar. */
export const isInsideApp = (ua: string) => /FBAN|FBAV|FB_IAB|Instagram|musical_ly|TikTok|BytedanceWebview|; wv\)/i.test(ua);

export const isAppOpen = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

function read() {
  let saved = false;
  try {
    saved = localStorage.getItem(KEY) === '1';
  } catch {
    // Igual que si no estuviera instalada.
  }
  const open = isAppOpen();
  return { device: deviceOf(navigator.userAgent, navigator.maxTouchPoints), insideApp: isInsideApp(navigator.userAgent), open, installed: open || saved, canInstall: !!ready };
}

/** Estado de la instalación. Es null hasta que la página se dibuja en un navegador de verdad. */
export function useInstall() {
  const [state, setState] = useState<ReturnType<typeof read> | null>(null);
  useEffect(() => {
    const update = () => setState(read());
    update();
    listeners.add(update);
    return () => void listeners.delete(update);
  }, []);
  return state;
}

/** Abre la ventana de instalar del navegador. */
export async function install() {
  const event = ready;
  if (!event) return;
  ready = null; // cada aviso sirve una vez; si lo cancelan, el navegador manda otro
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === 'accepted') remember(true);
  changed();
}

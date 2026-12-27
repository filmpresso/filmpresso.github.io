// Ekranlar arası gezinme. Telefonun geri tuşu da çalışır.
import { useEffect, useState } from './lib.js';

export const ROOTS = ['home', 'mine', 'profile'];
let stack = [{ name: 'home', params: {} }];
const listeners = new Set();
const changed = () => listeners.forEach((f) => f());
const remember = (how) => { try { history[how]({ depth: stack.length }, ''); } catch { /* gömülü görünümde izin olmayabilir */ } };

export const route = () => stack.at(-1);
export const snapshot = () => stack.map(({ name, params }) => ({ name, params }));
export function restore(saved) { if (Array.isArray(saved) && saved.length) { stack = saved; changed(); } }

export function go(name, params = {}, { replace = false } = {}) {
  if (ROOTS.includes(name)) { const deeper = stack.length > 1; stack = [{ name, params }]; if (deeper) remember('replaceState'); }
  else if (replace) stack = [...stack.slice(0, -1), { name, params }];
  else { stack = [...stack, { name, params }]; remember('pushState'); }
  changed();
}
export function back() {
  if (stack.length > 1) { stack = stack.slice(0, -1); remember('replaceState'); }
  else stack = [{ name: 'home', params: {} }];
  changed();
}
addEventListener('popstate', () => { if (stack.length > 1) { stack = stack.slice(0, -1); changed(); } });

// Geri dönüldüğünde ekranın hatırlaması gereken küçük bilgiler için
export const patchParams = (patch) => Object.assign(route().params, patch);

export function useRoute() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return route();
}

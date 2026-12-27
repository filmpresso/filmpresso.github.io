// Uygulamanın durumu ve ondan okunan bilgiler. Deneme sürümü de gerçek sunucu da aynı durumu doldurur;
// ekranlar yalnızca burayı okur. Kendi numaran her yerde "me" olarak geçer.
import { useEffect, useState } from './lib.js';
import { canReview, isPast, standing } from './rules.js';

export const empty = () => ({ v: 1, me: null, people: [], meetups: [], requests: [], messages: [], blocked: [], friends: [], seen: {}, photos: {}, drafts: {}, filter: 'all' });
let state = empty();
let save = () => {};
const listeners = new Set();
export const get = () => state;
export const saveWith = (f) => { save = f; }; // durumu cihazda saklayan işlev
export function set(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  save(state);
  listeners.forEach((f) => f());
}
export function useStore() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return state;
}
export const draft = (name, fallback) => ({ ...fallback, ...state.drafts[name] });
export const setDraft = (name, patch) => set((s) => ({ drafts: { ...s.drafts, [name]: patch && { ...s.drafts[name], ...patch } } }));

/* ---- okuma ---- */
// Hesabını silen ya da artık göremediğin birinin eski mesajı kalmış olabilir; ekranlar yine de çalışsın.
const gone = (id) => ({ id, name: 'Eski üye', age: '', district: '', films: [], gone: true });
export const person = (pid) => (pid === 'me' ? state.me : state.people.find((p) => p.id === pid));
export const someone = (pid) => person(pid) || gone(pid);
// Fotoğraf ya cihazdaki resmin kendisidir ("data:") ya da sunucudaki dosyanın adı; dosyanın geçici adresi state.photos'ta durur.
export const photoUrl = (photo) => (!photo ? '' : photo.startsWith('data:') ? photo : state.photos[photo]?.url || '');
export const meetup = (mid) => state.meetups.find((m) => m.id === mid);
export const myRequest = (mid) => state.requests.find((r) => r.meetup === mid && r.from === 'me' && r.status !== 'withdrawn');
export const standingOf = (m) => standing({ meetup: m, me: state.me, request: myRequest(m.id), blocked: state.blocked });
export const pendingFor = (mid) => state.requests.filter((r) => r.meetup === mid && r.from !== 'me' && r.status === 'pending' && !state.blocked.includes(r.from));
export const messagesOf = (mid) => state.messages.filter((x) => x.meetup === mid);
export const unread = (mid) => messagesOf(mid).filter((x) => x.from !== 'me' && x.at > (state.seen[mid] || 0)).length;
export const visibleMeetups = () => state.meetups.filter((m) => !m.cancelled && m.at > Date.now() && !m.members.some((p) => state.blocked.includes(p))).sort((a, b) => a.at - b.at);
export const myMeetups = () => state.meetups.filter((m) => m.members.includes('me') || myRequest(m.id)).sort((a, b) => a.at - b.at);
// Arkadaşlar: state.friends içinde { id, state: 'friend' | 'sent' | 'got' }
export const friendOf = (pid) => state.friends.find((f) => f.id === pid)?.state || '';
const pals = (st) => state.friends.filter((f) => f.state === st && !state.blocked.includes(f.id)).map((f) => person(f.id)).filter(Boolean);
export const friends = () => pals('friend').sort((a, b) => a.name.localeCompare(b.name, 'tr'));
export const friendAsks = () => pals('got');
export const hasMet = (pid) => state.meetups.some((m) => !m.cancelled && m.members.includes('me') && m.members.includes(pid));
export const toReview = () => state.meetups.filter((m) => canReview(m, 'me')).sort((a, b) => b.at - a.at);
export const attention = () => toReview().length + myMeetups().filter((m) => m.members.includes('me') && !m.cancelled).reduce((n, m) => n + unread(m.id) + (m.host === 'me' && !isPast(m) ? pendingFor(m.id).length : 0), 0);

// Deneme sürümü: her şey yalnızca bu cihazda durur, karşı taraf örnek kişilerdir.
import { PEOPLE, REPLIES, sampleMeetups } from './demo-data.js';
import { ageOn, checkMeetup, checkProfile, freeSeats, isAdult, isPast, STANDING_TEXT } from './rules.js';
import { empty, get, meetup, messagesOf, myRequest, person, saveWith, set, standingOf, unread } from './state.js';

export const DEMO = true;
export const DEMO_CODE = '123456';
export const GOOGLE = false;
const KEY = 'filmpresso.deneme.1';
const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const fresh = () => ({ ...empty(), people: PEOPLE, meetups: sampleMeetups(Date.now()), reports: [], queue: [] });

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.v === 1) {
      const now = Date.now();
      // Geçmiş örnek ilanları at, yerlerine yenilerini koy; kullanıcının içinde olduğu buluşmalara dokunma.
      const keep = s.meetups.filter((m) => !m.sample || m.members.includes('me') || m.at > now);
      const live = keep.filter((m) => m.sample && m.at > now).map((m) => m.host);
      return { ...fresh(), ...s, people: PEOPLE, meetups: [...keep, ...sampleMeetups(now).filter((m) => !live.includes(m.host))] };
    }
  } catch { /* kayıt yoksa ya da okunamıyorsa baştan başla */ }
  return fresh();
}
set(read());
saveWith((state) => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* saklanamıyorsa oturum boyunca çalışmaya devam eder */ } });

// Sayfa yenilenirken cihazda kayıt tutulamadıysa eldeki durumla devam et.
export async function prepare(saved) { if (saved?.v === 1 && !get().me && !Object.keys(get().drafts).length) set({ ...saved, people: PEOPLE }); }
export const look = () => {};
export function begin(tell) { const t = setInterval(() => runQueue(tell), 700); return () => clearInterval(t); }

/* ---- yardımcılar ---- */
const fail = (text) => { throw new Error(text); };
const patchMeetup = (mid, patch) => set((s) => ({ meetups: s.meetups.map((m) => (m.id === mid ? { ...m, ...patch(m) } : m)) }));
const patchRequest = (rid, patch) => set((s) => ({ requests: s.requests.map((r) => (r.id === rid ? { ...r, ...patch } : r)) }));
const say = (mid, from, text) => set((s) => ({ messages: [...s.messages, { id: id(), meetup: mid, from, text, at: Date.now() }] }));
const later = (seconds, job) => set((s) => ({ queue: [...s.queue, { ...job, at: Date.now() + seconds * 1000 }] }));
const removeMember = (mid, pid) => patchMeetup(mid, (m) => ({ members: m.members.filter((x) => x !== pid) }));

/* ---- yapılabilecek işler ---- */
export const api = {
  async sendCode() { /* denemede SMS gönderilmez */ },
  async checkCode(phone, code) { if (code !== DEMO_CODE) fail('Kod yanlış, bir daha dene.'); return false; },
  async loadPerson() { /* örnek kişiler zaten tam */ },
  async signUp({ birth, name, district, bio, films, habits, photo }) { // fotoğraf denemede cihazdan çıkmaz
    if (!isAdult(birth)) fail('Filmpresso 18 yaş ve üzeri içindir.');
    const problem = checkProfile({ name, district, bio });
    if (problem) fail(problem);
    // Telefon numarası bilerek kaydedilmiyor; denemede gerek yok.
    set({ me: { id: 'me', name: name.trim(), birth, age: ageOn(birth), district, bio: (bio || '').trim(), films, habits, favs: {}, photo, color: 'yellow', verified: false }, drafts: {} });
  },
  async updateMe(patch) {
    const next = { ...get().me, ...patch };
    const problem = checkProfile(next);
    if (problem) fail(problem);
    set((s) => ({ me: { ...next, name: next.name.trim(), bio: next.bio.trim() }, drafts: { ...s.drafts, edit: undefined } }));
  },
  async verify() { set((s) => ({ me: { ...s.me, verified: true } })); },

  async createMeetup(input) {
    if (!get().me?.verified) fail(STANDING_TEXT.unverified);
    const problem = checkMeetup(input);
    if (problem) fail(problem);
    const m = { id: id(), host: 'me', members: ['me'], film: input.film.trim(), filmId: input.filmId || null, poster: input.poster || '', venue: input.venue.trim(), at: input.at, seats: input.seats, ticket: input.ticket, popcorn: input.popcorn, coffee: input.coffee, note: (input.note || '').trim() };
    set((s) => ({ meetups: [...s.meetups, m], drafts: { ...s.drafts, create: undefined } }));
    ['selin', 'kaan', 'zeynep'].filter((p) => !get().blocked.includes(p)).slice(0, input.seats).forEach((p, i) => later(4 + i * 5, { kind: 'ask', meetup: m.id, from: p }));
    return m.id;
  },
  async cancelMeetup(mid) {
    if (meetup(mid)?.host !== 'me') fail('Yalnızca kendi buluşmanı iptal edebilirsin.');
    patchMeetup(mid, () => ({ cancelled: true }));
    set((s) => ({ requests: s.requests.map((r) => (r.meetup === mid && r.status === 'pending' ? { ...r, status: 'closed' } : r)), queue: s.queue.filter((q) => q.meetup !== mid) }));
  },
  async leaveMeetup(mid) {
    removeMember(mid, 'me');
    set((s) => ({ requests: s.requests.map((r) => (r.meetup === mid && r.from === 'me' ? { ...r, status: 'withdrawn' } : r)), queue: s.queue.filter((q) => q.meetup !== mid) }));
  },

  async requestJoin(mid, note = '') {
    const m = meetup(mid);
    const st = m ? standingOf(m) : 'cancelled';
    if (st !== 'open') fail(STANDING_TEXT[st]);
    set((s) => ({ requests: [...s.requests, { id: id(), meetup: mid, from: 'me', note: note.trim().slice(0, 140), status: 'pending', at: Date.now() }] }));
    later(4, { kind: 'accept', meetup: mid });
  },
  async withdraw(mid) {
    const r = myRequest(mid);
    if (r?.status === 'pending') patchRequest(r.id, { status: 'withdrawn' });
  },
  // status: 'accepted' | 'rejected' | 'pending' (reddi geri almak için)
  async decide(rid, status) {
    const r = get().requests.find((x) => x.id === rid);
    const m = r && meetup(r.meetup);
    if (!m || m.host !== 'me' || m.cancelled || r.status !== (status === 'pending' ? 'rejected' : 'pending')) fail('Bu istek artık geçerli değil.');
    if (status !== 'accepted') return patchRequest(rid, { status });
    if (freeSeats(m) <= 0) fail(STANDING_TEXT.full);
    patchRequest(rid, { status: 'accepted' });
    patchMeetup(m.id, (x) => ({ members: [...x.members, r.from] }));
    if (freeSeats(meetup(m.id)) <= 0) set((s) => ({ requests: s.requests.map((x) => (x.meetup === m.id && x.status === 'pending' ? { ...x, status: 'closed' } : x)) }));
    later(2, { kind: 'say', meetup: m.id, from: r.from, text: REPLIES.guest[r.from] || REPLIES.more[0] });
  },

  async send(mid, text) {
    const body = text.trim();
    const m = meetup(mid);
    if (!body) return;
    if (!m?.members.includes('me') || m.cancelled) fail('Bu sohbet artık açık değil.');
    if (body.length > 500) fail('Mesajın en fazla 500 harf olabilir.');
    say(mid, 'me', body);
    const others = m.members.filter((p) => p !== 'me');
    const n = messagesOf(mid).filter((x) => x.from === 'me').length;
    if (others.length && n <= REPLIES.more.length) later(2.5, { kind: 'say', meetup: mid, from: others[(n - 1) % others.length], text: REPLIES.more[n - 1] });
  },
  markSeen(mid) { if (unread(mid)) set((s) => ({ seen: { ...s.seen, [mid]: Date.now() } })); },

  // Örnek kişiler isteği birkaç saniye sonra kabul eder.
  async addFriend(pid) {
    if (get().friends.some((f) => f.id === pid && f.state !== 'got')) return;
    const st = get().friends.some((f) => f.id === pid) ? 'friend' : 'sent';
    set((s) => ({ friends: [...s.friends.filter((f) => f.id !== pid), { id: pid, state: st }] }));
    if (st === 'sent') later(4, { kind: 'friend', from: pid });
  },
  async declineFriend(pid) { set((s) => ({ friends: s.friends.filter((f) => f.id !== pid) })); },
  async removeFriend(pid) { set((s) => ({ friends: s.friends.filter((f) => f.id !== pid) })); },
  async reviewMeetup(mid) { patchMeetup(mid, () => ({ reviewed: true })); },

  async block(pid) {
    set((s) => ({
      friends: s.friends.filter((f) => f.id !== pid),
      blocked: [...new Set([...s.blocked, pid])],
      queue: s.queue.filter((q) => q.from !== pid),
      requests: s.requests.map((r) => (r.from === pid && r.status === 'pending' ? { ...r, status: 'closed' } : r))
    }));
    // Ortak buluşmalar: benimkilerden çıkar, onunkilerden ben çıkarım.
    for (const m of get().meetups.filter((x) => x.members.includes('me') && x.members.includes(pid) && !isPast(x))) {
      if (m.host === 'me') removeMember(m.id, pid); else await api.leaveMeetup(m.id);
    }
  },
  async unblock(pid) { set((s) => ({ blocked: s.blocked.filter((x) => x !== pid) })); },
  async report({ person: pid, meetup: mid, reason, detail = '' }) {
    if (!reason) fail('Bir sebep seç.');
    set((s) => ({ reports: [...s.reports, { id: id(), person: pid, meetup: mid, reason, detail: detail.trim().slice(0, 500), at: Date.now() }] }));
  },
  async removeAccount() { set(fresh()); }
};

/* ---- örnek kişilerin hareketleri ---- */
function runQueue(notify) {
  const due = get().queue.filter((q) => q.at <= Date.now());
  if (!due.length) return;
  set((s) => ({ queue: s.queue.filter((q) => !due.includes(q)) }));
  for (const q of due) {
    if (q.kind === 'friend') {
      if (!get().friends.some((f) => f.id === q.from && f.state === 'sent')) continue;
      set((s) => ({ friends: s.friends.map((f) => (f.id === q.from ? { ...f, state: 'friend' } : f)) }));
      notify({ text: `${person(q.from).name} artık arkadaşın.`, action: 'Gör', to: ['person', { id: q.from }] });
      continue;
    }
    const m = meetup(q.meetup);
    if (!m || m.cancelled) continue;
    const who = person(q.from || m.host);
    if (get().blocked.includes(who.id)) continue;
    if (q.kind === 'accept') {
      const r = myRequest(m.id);
      if (r?.status !== 'pending' || freeSeats(m) <= 0) continue;
      patchRequest(r.id, { status: 'accepted' });
      patchMeetup(m.id, (x) => ({ members: [...x.members, 'me'] }));
      say(m.id, m.host, REPLIES.hello[m.host] || REPLIES.more[0]);
      notify({ text: `${who.name} isteğini kabul etti.`, action: 'Sohbeti aç', to: ['chat', { id: m.id }] });
    } else if (q.kind === 'ask' && freeSeats(m) > 0) {
      set((s) => ({ requests: [...s.requests, { id: id(), meetup: m.id, from: who.id, note: who.ask, status: 'pending', at: Date.now() }] }));
      notify({ text: `${who.name} buluşmana katılmak istiyor.`, action: 'İsteği gör', to: ['requests', { id: m.id }] });
    } else if (q.kind === 'say' && m.members.includes('me') && m.members.includes(who.id)) {
      say(m.id, who.id, q.text);
      notify({ text: `${who.name}: ${q.text}`, action: 'Aç', to: ['chat', { id: m.id }] });
    }
  }
}

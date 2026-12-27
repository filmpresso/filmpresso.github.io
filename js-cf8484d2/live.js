// Gerçek sunucu (Supabase): giriş telefonla, veriler sunucuda, haberler kişiye özel kanaldan gelir.
// Kuralların asıl denetimi veritabanındadır; buradaki denetimler yalnızca erken ve anlaşılır uyarı içindir.
import { SERVER } from './config.js';
import { createClient } from './vendor/supabase.js';
import { checkMeetup, checkProfile, isAdult, phoneDigits, STANDING_TEXT } from './rules.js';
import { empty, friendOf, get, meetup, messagesOf, myRequest, saveWith, set, setDraft, someone, standingOf, unread } from './state.js';

export const DEMO = false;
export const DEMO_CODE = null;
export const GOOGLE = Boolean(SERVER.google);

const KEY = 'filmpresso.1', SESSION = 'filmpresso.oturum', SIGNUP = 'filmpresso.kayit';
const db = createClient(SERVER.url, SERVER.key, { auth: { storageKey: SESSION, detectSessionInUrl: false } });
let uid = null; // giriş yapan kişinin sunucudaki numarası; ekranlarda "me"

/* ---- cihazda saklanan son durum: uygulama hemen açılsın, bağlantı yokken de plan görünsün ---- */
const stored = (store, key) => { try { return JSON.parse(window[store].getItem(key)); } catch { return null; } };
const keep = (store, key, value) => { try { if (value) window[store].setItem(key, JSON.stringify(value)); else window[store].removeItem(key); } catch { /* saklanamıyorsa oturum boyunca çalışmaya devam eder */ } };
saveWith((s) => {
  const { signup, ...drafts } = s.drafts;
  keep('localStorage', KEY, s.me && { ...s, drafts, messages: s.messages.filter((x) => !x.pending), down: false });
  // Kayıt sırasında SMS uygulamasına geçince sayfa yenilenebilir; yazılanlar sekme kapanana kadar durur.
  keep('sessionStorage', SIGNUP, signup);
});

/* ---- hata sözleri ---- */
const OFFLINE = 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.';
const AUTH = {
  otp_expired: 'Kod yanlış ya da süresi dolmuş. Bir daha dene.', invalid_credentials: 'Kod yanlış, bir daha dene.',
  over_sms_send_rate_limit: 'Çok sık kod istedin. Bir dakika sonra yeniden dene.', over_request_rate_limit: 'Çok sık denedin. Biraz sonra yeniden dene.',
  sms_send_failed: 'SMS gönderilemedi. Numaranı kontrol edip biraz sonra yeniden dene.',
  phone_provider_disabled: 'Telefonla giriş şu an kapalı.', provider_disabled: 'Google ile giriş şu an kapalı.', manual_linking_disabled: 'Google hesabı bağlama şu an kapalı.',
  identity_already_exists: 'Bu Google hesabıyla zaten başka bir Filmpresso hesabı var.', email_exists: 'Bu Google hesabıyla zaten başka bir Filmpresso hesabı var.', signup_disabled: 'Yeni kayıt şu an kapalı.', user_banned: 'Bu hesap kapatıldı.'
};
const words = (e) => {
  if (e.code === 'P0001') return e.message; // veritabanı kuralları zaten Türkçe konuşur
  if (AUTH[e.code]) return AUTH[e.code];
  if (e.name === 'AuthRetryableFetchError' || /fetch|network|load failed|abort|timed? ?out/i.test(e.message || '')) return OFFLINE;
  return 'Bir sorun oldu, biraz sonra yeniden dene.';
};
const fail = (text) => { throw new Error(text); };
const check = ({ data, error }) => { if (error) throw Object.assign(new Error(words(error)), { code: error.code }); return data; };

// Yavaş bağlantıda üstte ince bir çizgi görünür. Aynı işe iki kez basılırsa ikincisi yeni istek açmaz.
let flying = 0;
async function ask(query) {
  document.documentElement.toggleAttribute('data-busy', ++flying > 0);
  try { return check(await (AbortSignal.timeout && query.abortSignal ? query.abortSignal(AbortSignal.timeout(20000)) : query)); }
  finally { document.documentElement.toggleAttribute('data-busy', --flying > 0); }
}
const rpc = (name, args) => ask(db.rpc(name, args));
const same = new Map();
const once = (name, run) => (...args) => {
  const key = name + JSON.stringify(args);
  if (!same.has(key)) same.set(key, run(...args).finally(() => same.delete(key)));
  return same.get(key);
};

/* ---- sunucudan gelen durum → ekranların durumu ---- */
const COLORS = ['yellow', 'green', 'blue'];
const own = (id) => (id === uid ? 'me' : id);
const when = (t) => (t ? Date.parse(t) : 0);
const color = (id) => COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const toMessage = (x) => ({ id: x.id, meetup: x.meetup, from: own(x.from), text: x.text, at: when(x.at) });
// Yolda olan kendi mesajın, sunucudan aynısı gelince listeden çıkar.
function merge(list, fresh) {
  const have = new Set(fresh.map((x) => x.id));
  const mine = fresh.filter((x) => x.from === 'me');
  const rest = list.filter((x) => {
    if (!x.pending) return !have.has(x.id);
    const i = mine.findIndex((m) => m.meetup === x.meetup && m.text === x.text && !list.some((o) => o.id === m.id));
    if (i >= 0) mine.splice(i, 1);
    return i < 0;
  });
  return [...rest, ...fresh].sort((a, b) => (a.pending ? 1 : 0) - (b.pending ? 1 : 0) || a.id - b.id);
}

/* ---- fotoğraflar: dosyalar kapalı bir kovada durur, ekranda görünmesi için kısa süreli adres istenir ---- */
const TTL = 6 * 3600; // adresin geçerli olduğu saniye
const files = () => db.storage.from('fotograflar');
const patient = (promise) => Promise.race([promise, new Promise((ok) => setTimeout(() => ok({ data: null, error: { message: 'timeout' } }), 40000))]);
const signing = new Set();
async function sign(paths) {
  const now = Date.now(), { photos } = get();
  const want = [...new Set(paths)].filter((p) => p && !signing.has(p) && !(photos[p]?.until > now + 6e5));
  if (!want.length) return;
  want.forEach((p) => signing.add(p));
  try {
    const list = check(await files().createSignedUrls(want, TTL));
    const fresh = Object.fromEntries(list.map((x) => [x.path, x.signedUrl ? { url: x.signedUrl, until: now + TTL * 1000 } : { url: '', until: now + 9e5 }])); // açılamayanı hemen yeniden sorma
    set((s) => ({ photos: { ...Object.fromEntries(Object.entries(s.photos).filter(([, x]) => x.until > now)), ...fresh } }));
  } finally { want.forEach((p) => signing.delete(p)); }
}
const seePhotos = () => { const { me, people } = get(); return quietly(sign([me?.photo, ...people.map((p) => p.photo)])); };
const toBlob = (dataUrl) => new Blob([Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
// Kendi klasöründeki, artık kullanılmayan dosyaları siler.
async function tidy(keep) {
  const list = check(await patient(files().list(uid, { limit: 100 })));
  const old = list.map((f) => `${uid}/${f.name}`).filter((p) => !keep.includes(p));
  if (old.length) check(await patient(files().remove(old)));
}
const used = () => { const { me } = get(); return [me?.approved, me?.photoStatus?.waiting].filter(Boolean); };
async function savePhoto(photo) {
  if (photo) {
    const path = `${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}.jpg`;
    await quietly(tidy(used())); // yarım kalmış eski yüklemeler yer tutmasın
    try { await ask(patient(files().upload(path, toBlob(photo), { contentType: 'image/jpeg', cacheControl: '31536000' }))); } catch (e) { fail(e.message === OFFLINE ? OFFLINE : 'Fotoğraf yüklenemedi, yeniden dene.'); }
    set((s) => ({ photos: { ...s.photos, [path]: { url: photo, until: Date.now() + 36e5 } } })); // kendi ekranında beklemeden görünsün
    await rpc('offer_photo', { p_path: path });
  } else await rpc('remove_photo');
  await quietly(refresh());
  quietly(tidy(used()));
}

let last = 0;       // bilinen en son mesaj numarası
let stamp = 0;      // son güncellemenin zamanı
const dirty = new Set(); // değişmiş ama henüz sunucuya yazılmamış alanlar (films, favs)
const unsaved = (me) => Object.fromEntries([...dirty].map((k) => [k, me[k]]));
async function load(full) {
  const who = uid;
  const s = await rpc('my_state', { p_since: full ? 0 : Math.max(0, last - 50) });
  if (who !== uid) return; // bu arada çıkış yapıldı
  stamp = Date.now();
  const before = get();
  if (!s.me) return set({ me: null, down: false });
  const inside = new Set(s.meetups.filter((m) => m.members.includes(uid)).map((m) => m.id));
  const known = new Map(before.people.map((p) => [p.id, p]));
  // Bir sohbete yeni katıldıysan ya da biri ayrıldıysa mesajlar baştan alınır.
  const members = new Map(s.meetups.map((m) => [m.id, m.members.map(own)]));
  const changed = before.me && !full && (
    [...inside].some((id) => !before.meetups.some((m) => m.id === id && m.members.includes('me')))
    || before.meetups.some((m) => m.members.includes('me') && members.has(m.id) && m.members.some((p) => !members.get(m.id).includes(p))));
  const fresh = s.messages.map(toMessage);
  set({
    down: false,
    // Kendin için bekleyen fotoğrafın, yoksa onaylanan görünür.
    me: { ...s.me, id: 'me', uid, color: 'yellow', approved: s.me.photo, photo: s.me.photoStatus?.waiting || s.me.photo, google: linked, ...unsaved(before.me || {}) },
    people: s.people.map((p) => ({ ...known.get(p.id), ...p, color: color(p.id) })),
    meetups: s.meetups.map(({ seen, ...m }) => ({ ...m, host: own(m.host), members: m.members.map(own), at: when(m.at) })),
    requests: s.requests.map((r) => ({ ...r, from: own(r.from), at: when(r.at) })),
    messages: merge(full ? before.messages.filter((x) => x.pending) : before.messages.filter((x) => inside.has(x.meetup)), fresh),
    seen: Object.fromEntries(s.meetups.filter((m) => m.seen).map((m) => [m.id, Math.max(before.seen[m.id] || 0, when(m.seen))])),
    blocked: s.blocked,
    friends: s.friends || []
  });
  last = Math.max(full ? 0 : last, ...fresh.map((x) => x.id));
  announce(before, get());
  seePhotos();
  if (changed) await load(true);
}
let linked = false; // bu hesap Google'a bağlı mı?
const hasGoogle = (user) => Boolean(user?.app_metadata?.providers?.includes('google'));
let running = null, queued = null, wantFull = false;
// Bir güncelleme sürerken yenisi istenirse sıraya girer; bekleyen kişi en güncel durumu görür.
function refresh(full = false) {
  if (!running) return (running = load(full).finally(() => { running = null; }));
  wantFull ||= full;
  return (queued ||= running.catch(() => {}).then(() => { queued = null; const f = wantFull; wantFull = false; return refresh(f); }));
}
const quietly = (promise) => promise.catch(() => {}); // arka plandaki güncelleme olmazsa bir sonrakini bekle

/* ---- haberler ---- */
let tell = () => {};
const hear = (x) => tell({ text: `${someone(x.from).name}: ${x.text}`, action: 'Aç', to: ['chat', { id: x.meetup }] });
function announce(old, now) {
  if (!old.me || !now.me) return;
  const was = new Map(old.requests.map((r) => [r.id, r.status]));
  for (const r of now.requests) {
    const m = now.meetups.find((x) => x.id === r.meetup);
    if (!m) continue;
    if (r.from !== 'me' && r.status === 'pending' && !was.has(r.id)) tell({ text: `${someone(r.from).name} buluşmana katılmak istiyor.`, action: 'İsteği gör', to: ['requests', { id: m.id }] });
    if (r.from === 'me' && r.status === 'accepted' && was.get(r.id) === 'pending') tell({ text: `${someone(m.host).name} isteğini kabul etti.`, action: 'Sohbeti aç', to: ['chat', { id: m.id }] });
  }
  for (const m of now.meetups) if (m.cancelled && m.host !== 'me' && old.meetups.some((x) => x.id === m.id && !x.cancelled)) tell({ text: `${m.film} buluşması iptal edildi.`, action: 'Gör', to: ['meetup', { id: m.id }] });
  const pals = new Map(old.friends.map((f) => [f.id, f.state]));
  for (const f of now.friends) {
    if (f.state === 'got' && !pals.has(f.id)) tell({ text: `${someone(f.id).name} seni arkadaş olarak eklemek istiyor.`, action: 'Gör', to: ['person', { id: f.id }] });
    if (f.state === 'friend' && pals.get(f.id) === 'sent') tell({ text: `${someone(f.id).name} artık arkadaşın.`, action: 'Gör', to: ['person', { id: f.id }] });
  }
  for (const m of now.meetups) if (friendOf(m.host) === 'friend' && !m.cancelled && m.at > Date.now() && !old.meetups.some((x) => x.id === m.id)) tell({ text: `Arkadaşın ${someone(m.host).name} buluşma kurdu: ${m.film}`, action: 'Gör', to: ['meetup', { id: m.id }] });
  if (now.me.verified && !old.me.verified) tell({ text: 'Kimliğin doğrulandı, artık buluşabilirsin.' });
  if (old.me.photoStatus?.waiting && !now.me.photoStatus?.waiting) {
    if (now.me.approved === old.me.photoStatus.waiting) tell({ text: 'Fotoğrafın onaylandı, artık herkes görüyor.' });
    else if (now.me.photoStatus?.refused) tell({ text: 'Fotoğrafın onaylanmadı. Başka bir tane deneyebilirsin.', action: 'Değiştir', to: ['edit', {}] });
  }
  if ((now.me.todo || 0) > (old.me.todo || 0)) tell({ text: 'Yönetimde seni bekleyen yeni bir iş var.', action: 'Aç', to: ['admin', {}] });
  const ids = new Set(old.messages.map((x) => x.id));
  const news = now.messages.filter((x) => x.from !== 'me' && !ids.has(x.id) && x.at > (now.seen[x.meetup] || 0));
  if (news.length) hear(news.at(-1));
}

/* ---- anlık bağlantı ---- */
let channel = null, online = false, timer;
const soon = () => { clearTimeout(timer); timer = setTimeout(() => quietly(refresh()), 250); };
function receive({ payload }) {
  const x = toMessage(payload);
  const s = get();
  if (s.messages.some((m) => m.id === x.id)) return;
  if (!s.meetups.some((m) => m.id === x.meetup && m.members.includes('me')) || (x.from !== 'me' && !s.people.some((p) => p.id === x.from))) return soon();
  set({ messages: merge(s.messages, [x]) });
  last = Math.max(last, x.id);
  if (x.from !== 'me') hear(x);
}
async function listen() {
  if (channel) return;
  const mine = (channel = db.channel(`kisi:${uid}`, { config: { private: true } }));
  mine.on('broadcast', { event: 'mesaj' }, receive).on('broadcast', { event: 'degisti' }, soon);
  await quietly(db.realtime.setAuth());
  if (channel === mine) mine.subscribe((status) => { online = status === 'SUBSCRIBED'; if (online) soon(); }); // bağlantı kopup gelince arada kaçanları al
}
const unlisten = () => { if (channel) quietly(db.removeChannel(channel)); channel = null; online = false; clearTimeout(timer); };

/* ---- Google: kişi Google sayfasına gider, Google imzalı bir kimlik belgesiyle bu sayfaya geri yollar ---- */
// Yalnızca e-posta adresi istenir; ad, soyad ve profil fotoğrafı istenmez.
// state, dönüşün bu cihazdan başlatılan girişe ait olduğunu; nonce, belgenin bir kez kullanıldığını gösterir.
const TRIP = 'filmpresso.google';
const hex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
async function toGoogle(link = false) {
  const [state, nonce] = [0, 1].map(() => hex(crypto.getRandomValues(new Uint8Array(24))));
  keep('localStorage', TRIP, { state, nonce, link, at: Date.now() });
  const hashed = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: SERVER.google, redirect_uri: `${location.origin}/`, response_type: 'id_token', scope: 'openid email', nonce: hashed, state, prompt: 'select_account' })}`);
}
let greeting = null; // dönüşte söylenecek söz; uygulama açılınca gösterilir
async function fromGoogle() {
  const back = new URLSearchParams(location.hash.slice(1));
  if (!back.has('id_token') && !back.has('error')) return;
  history.replaceState(null, '', location.pathname); // belge adres çubuğunda ve geçmişte kalmasın
  const trip = stored('localStorage', TRIP);
  keep('localStorage', TRIP, null);
  if (back.has('error')) { if (back.get('error') !== 'access_denied') greeting = { text: 'Google ile giriş tamamlanamadı, yeniden dene.' }; return; }
  if (!trip || trip.state !== back.get('state') || Date.now() - trip.at > 15 * 60e3) { greeting = { text: 'Google ile giriş yarım kaldı, yeniden dene.' }; return; }
  const card = { provider: 'google', token: back.get('id_token'), nonce: trip.nonce };
  try {
    check(await (trip.link ? db.auth.linkIdentity(card) : db.auth.signInWithIdToken(card)));
    if (trip.link) greeting = { text: 'Google hesabın bağlandı. Artık onunla da girebilirsin.' };
  } catch (e) { greeting = { text: e.message }; }
}

/* ---- açılış ---- */
let saveTimer;
function forget() {
  unlisten();
  uid = null; last = 0; dirty.clear(); confirmed = ''; linked = false;
  clearTimeout(saveTimer);
  set({ ...empty(), down: false });
}
db.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT' && uid) setTimeout(forget); });

export async function prepare() {
  const kept = stored('localStorage', KEY), signup = stored('sessionStorage', SIGNUP); // durum değişince ikisi de yeniden yazılır, önce oku
  await fromGoogle();
  const { data, error } = await db.auth.getSession();
  if (!data.session && !error) { // giriş yapılmamış
    keep('localStorage', KEY, null);
    if (signup) setDraft('signup', { ...signup, step: signup.step === 'code' ? 'code' : 'phone' });
    return;
  }
  const user = data.session?.user;
  uid = user?.id || kept?.me?.uid || null;
  linked = hasGoogle(user);
  if (kept?.v === 1 && kept.me?.uid === uid) {
    set({ ...empty(), ...kept });
    last = Math.max(0, ...kept.messages.map((x) => x.id));
    listen();
    quietly(refresh(true));
    return;
  }
  try { await refresh(true); } catch { return set({ down: true }); }
  // Girişi onaylı ama profili yok: kayıt, ad ve doğum tarihiyle sürer.
  if (get().me) listen(); else setDraft('signup', { ...signup, step: signup?.step === 'films' ? 'films' : 'you', google: linked });
}

async function saveLists() {
  clearTimeout(saveTimer);
  if (!dirty.size || !get().me) return;
  const patch = unsaved(get().me);
  dirty.clear();
  try { await write(patch); } catch (e) { Object.keys(patch).forEach((k) => dirty.add(k)); throw e; }
}
const write = (patch) => ask(db.from('profiles').update(patch).eq('id', uid));

// Ana ekranlardan birine geçince liste eskiyse tazele
export const look = () => { if (get().me && Date.now() - stamp > 8000) quietly(refresh()); };

export function begin(say) {
  tell = say;
  if (greeting) { tell(greeting); greeting = null; }
  let tried = 0;
  const wake = () => {
    if (document.visibilityState !== 'visible') return void quietly(saveLists());
    if (!get().me || Date.now() - Math.max(stamp, tried) < 5000) return;
    tried = Date.now();
    if (dirty.size) quietly(saveLists());
    quietly(refresh());
  };
  // Anlık bağlantı çalışırken dakikada bir, çalışmıyorken 12 saniyede bir yoklar.
  const tick = setInterval(() => { if (Date.now() - Math.max(stamp, tried) > (online ? 60e3 : 12e3)) wake(); }, 3000);
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake);
  return () => { clearInterval(tick); document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); };
}

async function leave() {
  await quietly(db.auth.signOut({ scope: 'local' }));
  keep('localStorage', SESSION, null); // bağlantı yokken de bu cihazdan çıkılsın
  forget();
}

/* ---- yapılabilecek işler ---- */
let confirmed = ''; // SMS koduyla onaylanan numara
const intl = (phone) => `+90${phoneDigits(phone)}`;
const then = async (promise) => { const x = await promise; await quietly(refresh()); return x; }; // işlem oldu; ekran yenilenemezse yine de hata sayma
const actions = {
  google: () => toGoogle(),
  linkGoogle: () => toGoogle(true),
  async sendCode(phone) { check(await db.auth.signInWithOtp({ phone: intl(phone) })); },
  // true: bu numaranın hesabı var, içeri girildi. false: kayıt sürüyor.
  async checkCode(phone, code) {
    if (confirmed !== intl(phone)) { // kod bir kez kullanılır; sonraki adımda bağlantı koparsa yeniden sorulmaz
      const { user } = check(await db.auth.verifyOtp({ phone: intl(phone), token: code, type: 'sms' }));
      uid = user.id;
      linked = hasGoogle(user);
      confirmed = intl(phone);
    }
    await refresh(true);
    if (!get().me) return false;
    set({ drafts: {} });
    listen();
    return true;
  },
  async signUp({ birth, name, district, bio, films, habits, photo }) {
    if (!isAdult(birth)) fail('Filmpresso 18 yaş ve üzeri içindir.');
    const problem = checkProfile({ name, district, bio });
    if (problem) fail(problem);
    await rpc('sign_up', { p_name: name.trim(), p_birth: birth, p_district: district, p_bio: (bio || '').trim(), p_films: films, p_habits: habits });
    await refresh(true);
    set({ drafts: {} });
    listen();
    if (photo) savePhoto(photo).catch(() => tell({ text: 'Fotoğrafın yüklenemedi. Profilinden yeniden ekleyebilirsin.', action: 'Aç', to: ['edit', {}] }));
  },
  async signOut() {
    await quietly(saveLists());
    await leave();
  },
  // Google ile girip kaydı bitirmeden vazgeçen kişinin yarım hesabı da silinir. Kaydını başka cihazda bitirdiyse içeri girer.
  async giveUp() {
    await refresh(true);
    if (get().me) { set({ drafts: {} }); return listen(); }
    await rpc('delete_account');
    await leave();
  },
  async removeAccount() {
    await tidy([]); // önce fotoğraflar; silinemezse hesap durur ve hata görünür
    await rpc('delete_account');
    await leave();
  },
  async updateMe(patch) {
    const next = { ...get().me, ...patch };
    const problem = checkProfile(next);
    if (problem) fail(problem);
    if (Object.keys(patch).every((k) => ['films', 'favs'].includes(k))) { // seçim yaparken her dokunuş ayrı istek olmasın
      set({ me: next });
      Object.keys(patch).forEach((k) => dirty.add(k));
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveLists().catch(() => tell({ text: 'Seçimlerin kaydedilemedi. Bağlantı gelince yeniden denenecek.' })), 800);
      return;
    }
    const clean = { district: next.district, bio: next.bio.trim(), habits: next.habits, ...(!next.verified && { name: next.name.trim() }) };
    await write(clean);
    set((s) => ({ me: { ...s.me, ...clean } }));
    if ('photo' in patch) await savePhoto(patch.photo);
    set((s) => ({ drafts: { ...s.drafts, edit: undefined } }));
  },
  askVerification: (contact) => then(rpc('ask_verification', contact ? { p_contact: intl(contact) } : {})),
  async loadPerson(pid) {
    const p = await rpc('person_card', { p_person: pid });
    if (!p) return;
    set((s) => ({ people: [...s.people.filter((x) => x.id !== pid), { ...p, color: color(pid) }] }));
    seePhotos();
  },

  async createMeetup(input) {
    if (!get().me?.verified) fail(STANDING_TEXT.unverified);
    const problem = checkMeetup(input);
    if (problem) fail(problem);
    const id = await then(rpc('create_meetup', { p_film: input.film.trim(), p_venue: input.venue.trim(), p_starts_at: new Date(input.at).toISOString(), p_seats: input.seats, p_ticket: input.ticket, p_popcorn: input.popcorn, p_coffee: input.coffee, p_note: (input.note || '').trim(), p_film_id: input.filmId || null, p_poster: input.poster || '' }));
    setDraft('create', undefined);
    return id;
  },
  cancelMeetup: (mid) => then(rpc('cancel_meetup', { p_meetup: mid })),
  leaveMeetup: (mid) => then(rpc('leave_meetup', { p_meetup: mid })),
  async requestJoin(mid, note = '') {
    const m = meetup(mid);
    const st = m ? standingOf(m) : 'cancelled';
    if (st !== 'open') fail(STANDING_TEXT[st]);
    await then(rpc('request_join', { p_meetup: mid, p_note: note.trim().slice(0, 140) }));
  },
  async withdraw(mid) { if (myRequest(mid)?.status === 'pending') await then(rpc('withdraw_request', { p_meetup: mid })); },
  decide: (rid, status) => then(rpc('decide_request', { p_request: rid, p_status: status })),

  async send(mid, text) {
    const body = text.trim();
    const m = meetup(mid);
    if (!body) return;
    if (!m?.members.includes('me') || m.cancelled) fail('Bu sohbet artık açık değil.');
    if (body.length > 500) fail('Mesajın en fazla 500 harf olabilir.');
    const temp = { id: `yolda-${Date.now()}`, meetup: mid, from: 'me', text: body, at: Date.now(), pending: true };
    set((s) => ({ messages: [...s.messages, temp] }));
    try {
      const id = await rpc('send_message', { p_meetup: mid, p_body: body });
      set((s) => ({ messages: merge(s.messages.filter((x) => x.id !== temp.id), s.messages.some((x) => x.id === id) ? [] : [{ ...temp, id, pending: false }]) }));
      last = Math.max(last, id);
    } catch (e) {
      set((s) => ({ messages: s.messages.filter((x) => x.id !== temp.id) }));
      throw e;
    }
  },
  markSeen(mid) {
    if (!unread(mid)) return;
    set((s) => ({ seen: { ...s.seen, [mid]: Math.max(Date.now(), ...messagesOf(mid).filter((x) => !x.pending).map((x) => x.at)) } }));
    quietly(rpc('mark_seen', { p_meetup: mid }));
  },

  addFriend: (pid) => then(rpc('add_friend', { p_person: pid })), // o da eklemişse arkadaş olunur
  declineFriend: (pid) => then(rpc('decline_friend', { p_person: pid })),
  removeFriend: (pid) => then(rpc('remove_friend', { p_person: pid })),
  reviewMeetup: (mid, people) => then(rpc('review_meetup', { p_meetup: mid, p_people: people })),

  block: (pid) => then(rpc('block_person', { p_person: pid })),
  unblock: (pid) => then(ask(db.from('blocks').delete().eq('blocker', uid).eq('blocked', pid))),
  async report({ person: pid, meetup: mid, reason, detail = '' }) {
    if (!reason) fail('Bir sebep seç.');
    await rpc('report_person', { p_person: pid, p_reason: reason, p_detail: detail.trim().slice(0, 500), p_meetup: mid || null });
  },

  // Yalnızca Filmpresso ekibi; yetkiyi veritabanı denetler.
  async adminState() {
    const s = await rpc('admin_state');
    quietly(sign(s.photos.map((p) => p.path)));
    if (s.leftover.length) quietly(files().remove(s.leftover)); // hesabını silenlerden ya da yarım kalan yüklemelerden artan dosyalar
    return s;
  },
  async adminPhoto(pid, path, ok) { const old = await rpc('admin_photo', { p_person: pid, p_path: path, p_ok: ok }); if (old) await quietly(files().remove([old])); quietly(refresh()); },
  adminConfirm: (pid, birth) => then(rpc('admin_confirm', { p_person: pid, p_birth: birth })),
  adminCloseReport: (rid) => then(rpc('admin_close_report', { p_report: rid })),
  adminSuspend: (pid, on) => then(rpc('admin_suspend', { p_person: pid, p_on: on }))
};
export const api = Object.fromEntries(Object.entries(actions).map(([name, run]) => [name, name === 'markSeen' ? run : once(name, async (...args) => run(...args))]));

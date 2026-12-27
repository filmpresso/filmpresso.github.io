// Filmpresso kuralları. Burada ekran ya da veri kaydı yok, yalnızca mantık var; bu yüzden test edilmesi kolay.

export const MIN_AGE = 18;
export const SEATS = [2, 3, 4, 5, 6]; // kuran kişi dahil
export const TREAT = { host: 'Benden', guest: 'Senden', own: 'Herkes kendi' };
export const ITEMS = [
  { id: 'ticket', one: 'Bilet', many: 'Biletler', object: 'bileti' },
  { id: 'popcorn', one: 'Mısır', many: 'Mısırlar', object: 'mısırı' },
  { id: 'coffee', one: 'Kahve', many: 'Kahveler', object: 'kahveyi' }
];
export const DISTRICTS = ['Muratpaşa', 'Konyaaltı', 'Kepez', 'Döşemealtı', 'Aksu', 'Serik', 'Manavgat', 'Alanya', 'Kemer', 'Kumluca', 'Finike', 'Demre', 'Kaş', 'Korkuteli', 'Elmalı', 'Gazipaşa', 'Akseki', 'Gündoğmuş', 'İbradı'];
export const HABITS = ['Altyazılı izler', 'Dublajlı izler', 'Orta sıra', 'Arka sıra', 'Jeneriği sonuna kadar izler', 'Filmden sonra kahve', 'Yeni arkadaşlar arıyor'];
export const REPORT_REASONS = ['Rahatsız edici mesaj', 'Sahte profil', '18 yaşından küçük', 'Para istedi', 'Buluşmaya gelmedi', 'Başka bir sebep'];

export const lower = (s) => s.toLocaleLowerCase('tr-TR');
// Büyük küçük harf, ı/i ve şapka farkını yok sayar: "KIŞ UYKUSU", "kis uykusu" ve "Kış Uykusu" aynı filmdir.
export const titleKey = (s) => lower(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* ---- yaş ---- */
export function ageOn(birth, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth || '');
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || y < 1900) return null;
  const t = local(now);
  return t.y - y - (t.m < mo || (t.m === mo && t.d < d) ? 1 : 0);
}
export const isAdult = (birth, now) => (ageOn(birth, now) ?? 0) >= MIN_AGE;

// Elle yazılan tarih: "5.3.1999" ya da "05031999" → "05.03.1999"
export function formatBirth(text) {
  const d = (text || '').replace(/(^|\D)(\d)(?=\D)/g, '$10$2').replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.');
}
export const birthIso = (text) => (/^\d{2}\.\d{2}\.\d{4}$/.test(text || '') ? text.split('.').reverse().join('-') : '');

// Elle yazılan saat: "2000" ya da "9.30" → "20.00", "09.30"
export function formatClock(text) {
  let d = (text || '').replace(/(^|\D)(\d)(?=\D)/g, '$10$2').replace(/\D/g, '');
  if (/^[3-9]/.test(d)) d = `0${d}`;
  return [d.slice(0, 2), d.slice(2, 4)].filter(Boolean).join('.');
}
export function clockParts(text) {
  const m = /^([01]\d|2[0-3])\.([0-5]\d)$/.exec(text || '');
  return m && [+m[1], +m[2]];
}

/* ---- telefon ---- */
export function phoneDigits(text) {
  let d = (text || '').replace(/\D/g, '').replace(/^0+/, '');
  if (/^90./.test(d)) d = d.slice(2).replace(/^0+/, ''); // +90 ile yazılmışsa
  return d.slice(0, 10);
}
export const isPhone = (text) => /^5\d{9}$/.test(phoneDigits(text));
export function formatPhone(text) {
  const d = phoneDigits(text);
  if (!d) return (text || '').startsWith('0') ? '0' : '';
  return ['0' + d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(' ');
}

/* ---- tarih: Türkiye saati bütün yıl UTC+3 ---- */
const H = 3600e3, OFFSET = 3 * H;
export const DAY = 24 * H;
const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAYS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const two = (n) => String(n).padStart(2, '0');
export function local(ms) {
  const t = new Date(ms + OFFSET);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay(), hh: t.getUTCHours(), mm: t.getUTCMinutes() };
}
export const toMs = (y, m, d, hh = 0, mm = 0) => Date.UTC(y, m - 1, d, hh, mm) - OFFSET;
export const dayStart = (ms) => { const t = local(ms); return toMs(t.y, t.m, t.d); };
export const atTime = (day, hh, mm) => dayStart(day) + hh * H + mm * 60e3;
export function nextWeekday(now, weekday, hh, mm) {
  let day = dayStart(now);
  for (let i = 0; i < 9; i++, day += DAY) if (local(day).w === weekday && atTime(day, hh, mm) > now + 3 * H) return atTime(day, hh, mm);
}
export const time = (ms) => { const t = local(ms); return `${two(t.hh)}.${two(t.mm)}`; };
export const dayShort = (ms) => DAYS[local(ms).w];
export const dayNumber = (ms) => local(ms).d;
export const dayLong = (ms) => DAYS_LONG[local(ms).w];
export const month = (ms) => MONTHS[local(ms).m - 1];
export const dayMonth = (ms) => `${dayNumber(ms)} ${month(ms)}`;
export const duration = (min) => [min >= 60 && `${Math.floor(min / 60)} saat`, min % 60 && `${min % 60} dakika`].filter(Boolean).join(' ');
export const fullDay = (ms) => `${dayMonth(ms)} ${DAYS_LONG[local(ms).w]}`;
export function nearDay(ms, now = Date.now()) {
  const diff = Math.round((dayStart(ms) - dayStart(now)) / DAY);
  return diff === 0 ? 'Bugün' : diff === 1 ? 'Yarın' : fullDay(ms);
}

/* ---- Türkçe ekler: Deniz’den, Mert’ten, Kaan’dan ---- */
export function from(name) {
  const s = lower(name.trim());
  const vowel = [...s].reverse().find((c) => 'aeıioöuüâîû'.includes(c)) || 'e';
  const back = 'aıouâû'.includes(vowel);
  const hard = 'fstkçşhp'.includes(s.at(-1));
  return `${name.trim()}’${hard ? 't' : 'd'}${back ? 'a' : 'e'}n`;
}

/* ---- kim ne ısmarlıyor ---- */
// İlandaki etiketler buluşmayı kuranın ağzından yazılır: "Biletler benden".
export function listingTags(m) {
  const paid = ITEMS.filter((i) => m[i.id] !== 'own').map((i) => ({ kind: m[i.id], text: `${i.many} ${m[i.id] === 'host' ? 'benden' : 'senden'}` }));
  if (!paid.length) return [{ kind: 'own', text: 'Herkes kendi öder' }];
  if (m.ticket === 'own') paid.push({ kind: 'own', text: 'Bilet: herkes kendi' });
  return paid;
}
// Aynı bilginin, bakan kişiye göre söylenişi: "Biletler Deniz’den".
export function personalTags(m, { isHost, host, guests }) {
  const guestWord = guests.length === 1 ? from(guests[0]) : 'katılanlardan';
  const tags = ITEMS.filter((i) => m[i.id] !== 'own').map((i) => {
    const hostPays = m[i.id] === 'host';
    const who = isHost ? (hostPays ? 'senden' : guestWord) : hostPays ? from(host) : 'senden';
    return { kind: who === 'senden' ? 'host' : 'guest', text: `${i.many} ${who}` };
  });
  return tags.length ? tags : [{ kind: 'own', text: 'Herkes kendi öder' }];
}
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ve ${a.at(-1)}`);
export function treatSentence(m, hostName) {
  const parts = [];
  const by = (kind) => ITEMS.filter((i) => m[i.id] === kind).map((i) => lower(i.many));
  if (by('host').length) parts.push(`${list(by('host'))} ${hostName ? from(hostName) : 'benden'}`);
  if (by('guest').length) parts.push(`${list(by('guest'))} senden`);
  const own = ITEMS.filter((i) => m[i.id] === 'own');
  if (own.length === ITEMS.length) return 'Herkes kendi biletini, mısırını ve kahvesini alır.';
  if (own.length) parts.push(`${list(own.map((i) => i.object))} herkes kendi alır`);
  const s = parts.join(', ');
  return s[0].toLocaleUpperCase('tr-TR') + s.slice(1) + '.';
}

/* ---- koltuklar ve katılma ---- */
export const freeSeats = (m) => m.seats - m.members.length;
export function seatText(m) {
  const free = freeSeats(m);
  if (free <= 0) return 'Koltuklar doldu';
  return m.seats === 2 ? '1 koltuk boş' : `${m.seats} kişilik, ${free} boş`;
}
export const meetAt = (m) => m.at - 30 * 60e3;
export const isPast = (m, now = Date.now()) => m.at + 3 * H < now;

// Bir kişinin buluşmaya göre durumu; hem ekranlar hem kayıt aynı cevabı kullanır.
export function standing({ meetup: m, me, request, blocked = [], now = Date.now() }) {
  if (m.cancelled) return 'cancelled';
  if (me && m.host === me.id) return isPast(m, now) ? 'past' : 'host';
  if (me && m.members.includes(me.id)) return isPast(m, now) ? 'past' : 'member';
  if (m.members.some((id) => blocked.includes(id))) return 'blocked';
  if (request?.status === 'pending') return 'pending';
  if (request?.status === 'rejected') return 'rejected';
  if (m.at <= now) return 'started';
  if (freeSeats(m) <= 0) return 'full';
  if (!me?.verified) return 'unverified';
  return 'open';
}
export const STANDING_TEXT = {
  cancelled: 'Bu buluşma iptal edildi.', past: 'Bu buluşma geçti.', blocked: 'Bu buluşma sana kapalı.', rejected: 'Bu buluşma için isteğin kabul edilmedi.',
  started: 'Bu buluşma başladı.', full: 'Koltuklar doldu.', unverified: 'Önce kimliğini doğrulaman gerekiyor.', pending: 'İsteğin zaten gönderildi.', host: 'Bu senin buluşman.', member: 'Bu buluşmaya zaten katılıyorsun.'
};

export function checkMeetup(input, now = Date.now()) {
  if (!input.film?.trim()) return 'Hangi filme gideceğinizi yaz.';
  if (input.film.trim().length > 60) return 'Film adı en fazla 60 harf olabilir.';
  if (!input.venue?.trim()) return 'Sinemayı seç.';
  if (!(input.at > now + H)) return 'En az bir saat sonrası için bir saat seç.';
  if (input.at > now + 30 * DAY) return 'En fazla 30 gün sonrası için buluşma kurabilirsin.';
  if (!SEATS.includes(input.seats)) return `Kişi sayısı ${SEATS[0]} ile ${SEATS.at(-1)} arasında olmalı.`;
  if (ITEMS.some((i) => !TREAT[input[i.id]])) return 'Kimin ne ısmarladığını seç.';
  if ((input.note || '').length > 140) return 'Notun en fazla 140 harf olabilir.';
  return null;
}
export function checkProfile({ name, district, bio = '' }) {
  if (!/^[\p{L}][\p{L} '’-]{1,29}$/u.test((name || '').trim())) return 'Adını harflerle yaz, en az 2 harf.';
  if (!DISTRICTS.includes(district)) return 'İlçeni seç.';
  if (bio.length > 200) return 'Tanıtım yazın en fazla 200 harf olabilir.';
  return null;
}
/* ---- film sonrası değerlendirme ---- */
// Kısa adlar veritabanında saklanır; hepsi olumludur, profilde sayı olarak görünür.
export const REVIEW_TAGS = { sohbet: 'Sohbeti güzel', dakik: 'Zamanında gelir', bilgi: 'Filmden anlar', nazik: 'Nazik' };
export const NOTE_MAX = 140;
// Film bittikten sonra 14 gün içinde, en az iki kişinin olduğu buluşmalar değerlendirilir.
export const canReview = (m, meId, now = Date.now()) => !m.cancelled && !m.reviewed && m.members.includes(meId) && m.members.length > 1 && isPast(m, now) && m.at > now - 14 * DAY;
export const ratedFilm = (films, film) => films.find((f) => filmKey(f) === filmKey(film) || titleKey(f.title) === titleKey(film.title));
// Yıldız ve yorumu listedeki filme yazar; film listede yoksa önce ekler.
export function rateFilm(films, film, { stars = 0, note = '' }) {
  const list = ratedFilm(films, film) ? films : addFilm(films, film);
  const text = note.trim().slice(0, NOTE_MAX);
  const target = ratedFilm(list, film);
  return list.map((f) => { if (f !== target) return f; const { note: _, ...rest } = f; return { ...rest, stars, ...(text && { note: text }) }; });
}
// Afişli kaynaktan gelen filmin numarası vardır; elle eklenen film adıyla tanınır.
export const filmKey = (f) => (f.id ? `film-${f.id}` : titleKey(f.title));
export function addFilm(films, film) {
  const f = typeof film === 'string' ? { title: film } : film;
  const title = (f.title || '').trim().replace(/\s+/g, ' ').slice(0, 90);
  if (!titleKey(title) || films.length >= 200 || films.some((x) => filmKey(x) === filmKey({ ...f, title }))) return films;
  const { id, year = '', poster = '', kind = 'own' } = f;
  return [...films, { title, stars: 0, ...(id && { id, year, poster, kind }) }];
}
// Aynı film mi? Numarası varsa numarasına, yoksa adına bakılır. İlanda film adı en fazla 60 harftir.
export const shortTitle = (f) => f.title.slice(0, 60);
export const isAbout = (m, f) => (m.filmId && f.id ? m.filmId === f.id : titleKey(m.film) === titleKey(shortTitle(f)));
export function commonFilms(a = [], b = []) {
  const keys = new Set(b.flatMap((f) => [filmKey(f), titleKey(f.title)]));
  return a.filter((f) => keys.has(filmKey(f)) || keys.has(titleKey(f.title))).map((f) => f.title);
}

export function planText(m, others) {
  const w = others.length ? `${list(others)} ile ` : '';
  return `Filmpresso buluşmam: ${m.film}, ${m.venue}, ${fullDay(m.at)} saat ${time(m.at)}. ${w}${time(meetAt(m))}’da sinema girişinde buluşuyoruz.`;
}

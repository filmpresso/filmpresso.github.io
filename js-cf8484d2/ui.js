// Ekranların ortak parçaları
import { html, useEffect, useRef, useState } from './lib.js';
import { back, go } from './nav.js';
import { api, DEMO, photoUrl, someone as person } from './store.js';
import { dayLong, dayMonth, HABITS, REPORT_REASONS, time } from './rules.js';

/* ---- ikonlar ---- */
const PATHS = {
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  popcorn: 'M5 10l2 11h10l2-11zM10 10l.6 11M14 10l-.6 11M5 10a3 3 0 0 1 3-4 4 4 0 0 1 8 0 3 3 0 0 1 3 4',
  coffee: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M13 3v3',
  chat: 'M3 5h18v12h-9l-4 4v-4H3zM8 11h.01M12 11h.01M16 11h.01',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20.5 20.5L16 16',
  person: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  mail: 'M3 6h18v12H3zM3.500 7l8.500 6.500L20.500 7',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  camera: 'M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4zM12 10a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z',
  heart: 'M12 20C6 15.500 3.500 12.500 3.500 9a4.400 4.400 0 0 1 8.500-1.600A4.400 4.400 0 0 1 20.500 9c0 3.500-2.500 6.500-8.500 11z',
  pin: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  shield: 'M12 3l7.500 3v5.500c0 4.600-3.200 8.100-7.500 9.500-4.300-1.400-7.500-4.900-7.500-9.500V6zM8.500 12l2.500 2.500 4.500-5'
};
export const Icon = ({ name, size = 22, weight = 2 }) => html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${weight} stroke-linecap="round" stroke-linejoin="round"><path d=${PATHS[name]} /></svg>`;
export const Star = ({ size = 24 }) => html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8z" /></svg>`;

/* ---- kişi ---- */
// Fotoğraf yoksa ya da açılmazsa adının ilk harfi görünür.
export function Face({ who, size = '' }) {
  const src = photoUrl(who.photo);
  const [bad, setBad] = useState('');
  return html`<span class=${`face ${size}`} style=${{ background: `var(--${who.color || 'yellow'})` }} aria-hidden="true">${src && src !== bad ? html`<img src=${src} alt="" onError=${() => setBad(src)} />` : [...who.name][0]}</span>`;
}
export const openPerson = (pid) => (pid === 'me' ? go('profile') : go('person', { id: pid }));
export const Verified = ({ who }) => (who.verified ? html`<span class="tag ok">Kimliği doğrulandı</span>` : html`<span class="tag plain">Kimliği henüz doğrulanmadı</span>`);


/* ---- buluşma ---- */
export const Tags = ({ items }) => html`<ul class="tags">${items.map((t) => html`<li key=${t.text} class=${`tag ${t.kind}`}>${t.text}</li>`)}</ul>`;
export const Pass = ({ meetup: m, children }) => html`<div class="pass">
  <div class="body"><h2 class="film">${m.film}</h2><p class="mute small">${m.venue}, Antalya</p>${children}</div>
  <div class="when"><span>${dayMonth(m.at)}</span><b>${time(m.at)}</b><span>${dayLong(m.at)}</span></div>
</div>`;

/* ---- düzen ---- */
export const Top = ({ label = 'Geri', onBack = back, children }) => html`<div class="top"><button class="back" onClick=${() => onBack()}><${Icon} name="back" />${label}</button>${children}</div>`;
export const Problem = ({ text }) => html`<p class="hint bad" role="alert">${text}</p>`;

// Bir seçenek grubu: dokunmayla ve klavye oklarıyla çalışır.
export function Choice({ label, className, value, options, onPick }) {
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll('[role=radio]')];
    const next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
    next.focus();
    next.click();
  };
  const known = options.some((o) => o.value === value);
  return html`<div class=${className} role="radiogroup" aria-label=${label} onKeyDown=${move}>${options.map((o, i) => html`
    <button type="button" role="radio" key=${o.value} class=${o.className} aria-checked=${o.value === value} aria-label=${o.aria}
      tabindex=${o.value === value || (!known && i === 0) ? 0 : -1} onClick=${() => onPick(o.value)}>${o.label}</button>`)}</div>`;
}

// Arama kutusu
export const SearchBox = ({ label, value, onText }) => html`<form class="find" role="search" onSubmit=${(e) => { e.preventDefault(); document.activeElement.blur(); }}>
  <label class="sr" for="film-search">${label}</label><${Icon} name="search" />
  <input id="film-search" value=${value} maxlength="60" placeholder=${label} autocomplete="off" enterkeyhint="search" onInput=${(e) => onText(e.target.value)} />
  ${value && html`<button type="button" class="x" aria-label="Aramayı temizle" onClick=${() => onText('')}><${Icon} name="close" size="18" /></button>`}
</form>`;

/* ---- alttan açılan pencere ---- */
export function Sheet({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.querySelector('h2').setAttribute('autofocus', ''); // açılınca klavye değil, başlık öne gelsin
    d.showModal();
    return () => d.close();
  }, []);
  return html`<dialog ref=${ref} aria-labelledby="sheet-title" onCancel=${(e) => { e.preventDefault(); onClose(); }} onClick=${(e) => { if (e.target.classList.contains('veil')) onClose(); }}>
    <div class="veil"><div class="sheet"><h2 id="sheet-title" tabindex="-1">${title}</h2>${children}</div></div>
  </dialog>`;
}
export const Confirm = ({ title, text, yes, no = 'Vazgeç', onYes, onClose }) => html`<${Sheet} title=${title} onClose=${onClose}>
  <p>${text}</p><div class="stack tight"><button class="btn" onClick=${onYes}>${yes}</button><button class="btn onpaper" onClick=${onClose}>${no}</button></div>
<//>`;

// Engelleme ve şikâyet tek pencerede. `people` birden fazlaysa önce kişi seçilir.
export function ReportSheet({ people, meetup, onClose, onBlocked }) {
  const [pid, setPid] = useState(people.length === 1 ? people[0] : null);
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [problem, setProblem] = useState('');
  const who = pid && person(pid);
  const block = async (withReport) => {
    try {
      if (withReport) await api.report({ person: pid, meetup, reason, detail });
      await api.block(pid);
      notify({ text: withReport ? `Şikâyetin alındı, ${who.name} engellendi.` : `${who.name} engellendi.`, action: 'Engeli kaldır', run: () => attempt(() => api.unblock(pid)) });
      onBlocked();
    } catch (e) { setProblem(e.message); }
  };
  if (!who) return html`<${Sheet} title="Kimi engellemek istiyorsun?" onClose=${onClose}>
    ${people.map((p) => html`<button class="btn onpaper" key=${p} onClick=${() => setPid(p)}>${person(p).name}</button>`)}
    <button class="link" onClick=${onClose}>Vazgeç</button>
  <//>`;
  return html`<${Sheet} title=${`${who.name} için ne oldu?`} onClose=${onClose}>
    <fieldset class="reasons"><legend class="sr">Şikâyet sebebi</legend>
      ${REPORT_REASONS.map((r) => html`<label key=${r}><input type="radio" name="reason" checked=${reason === r} onChange=${() => { setReason(r); setProblem(''); }} />${r}</label>`)}
    </fieldset>
    ${reason && html`<div class="field"><label for="detail">Anlatmak istersen</label><textarea id="detail" maxlength="500" value=${detail} onInput=${(e) => setDetail(e.target.value)} placeholder="İsteğe bağlı"></textarea></div>`}
    ${problem && html`<${Problem} text=${problem} />`}
    <p class="hint">Engellediğin kişi seni göremez ve sana yazamaz. Kendini tehlikede hissediyorsan 112’yi ara.</p>
    <div class="stack tight">
      <button class="btn" disabled=${!reason} onClick=${() => block(true)}>Şikâyet et ve engelle</button>
      <button class="btn onpaper" onClick=${() => block(false)}>Yalnızca engelle</button>
      <button class="link" onClick=${onClose}>Vazgeç</button>
    </div>
  <//>`;
}

/* ---- profil parçaları (kayıt ve düzenleme) ---- */
export const HabitPicker = ({ habits, onChange }) => html`<div class="tags" role="group" aria-label="Genelde">${HABITS.map((h) => {
  const on = habits.includes(h);
  return html`<button type="button" class="pill" key=${h} aria-pressed=${on} onClick=${() => onChange(on ? habits.filter((x) => x !== h) : [...habits, h])}>${h}</button>`;
})}</div>`;

// Fotoğraf cihazda küçültülür ve yeniden çizilir; böylece içindeki konum ve çekim bilgisi de silinir.
async function shrink(file, width = 468, height = 558) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const [w, h] = [img.naturalWidth * scale, img.naturalHeight * scale];
    canvas.getContext('2d').drawImage(img, (width - w) / 2, (height - h) / 3, w, h);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
export function PhotoPicker({ who, onChange }) {
  const [problem, setProblem] = useState('');
  const { waiting, refused } = who.photoStatus || {};
  const hint = who.photo && who.photo === waiting ? 'Onay bekliyor, şimdilik yalnızca sen görüyorsun.'
    : refused && !who.photo?.startsWith('data:') ? 'Son fotoğrafın onaylanmadı. Yüzünün göründüğü başka bir tane dene.'
    : who.photo ? '' : `İsteğe bağlı. Yüzünün göründüğü bir fotoğraf güven verir.${DEMO ? '' : ' Diğer üyeler onaylanınca görür.'}`;
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try { onChange(await shrink(file)); setProblem(''); } catch { setProblem('Bu fotoğraf açılamadı, başka bir tane dene.'); }
  };
  return html`<div class="row">
    <${Face} who=${who.name.trim() ? who : { ...who, name: '?' }} size="big" />
    <div class="stack tight" style="align-items:flex-start">
      <label class="btn calm slim auto file">${who.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}<input class="sr" type="file" accept="image/*" onChange=${pick} /></label>
      ${hint && html`<p class="hint">${hint}</p>`}
      ${who.photo && html`<button type="button" class="link" onClick=${() => onChange(null)}>Fotoğrafı kaldır</button>`}
      ${problem && html`<${Problem} text=${problem} />`}
    </div>
  </div>`;
}

/* ---- kısa bildirimler ---- */
let toast = null;
let timer;
const watchers = new Set();
const show = (t) => { toast = t; watchers.forEach((f) => f()); };
export function notify(t) {
  clearTimeout(timer);
  show({ ...t, key: Date.now() });
  timer = setTimeout(() => show(null), 7000);
}
// Tek dokunuşluk işler: olmazsa nedenini söyler. Başarılıysa true döner.
export async function attempt(run) { try { await run(); return true; } catch (e) { notify({ text: e.message }); return false; } }
// Bildirimin götüreceği ekran zaten açıksa bildirimi kaldır.
export const arrived = (name, params) => { if (toast?.to?.[0] === name && toast.to[1].id === params.id) show(null); };
export function Toast() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); watchers.add(f); return () => watchers.delete(f); }, []);
  const act = () => { const { run, to } = toast; show(null); if (run) run(); else if (to) go(...to); };
  return html`<div role="status">${toast && html`<div class="toast" key=${toast.key}><span class="grow">${toast.text}</span>${toast.action && html`<button onClick=${act}>${toast.action}</button>`}</div>`}</div>`;
}

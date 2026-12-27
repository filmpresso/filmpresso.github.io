// Kayıt: Google ya da telefon → ad, yaş ve ilçe → izlenen filmler. Hesabı olan kişi doğrudan içeri girer.
// Google açıkken yeni üyeler onunla girer; telefon, eski hesaplar için bağlantı olarak durur.
import { html, useEffect, useState } from '../lib.js';
import { go } from '../nav.js';
import { api, DEMO, DEMO_CODE, draft, GOOGLE, setDraft } from '../store.js';
import { ageOn, birthIso, checkProfile, DISTRICTS, formatBirth, formatPhone, isAdult, isPhone } from '../rules.js';
import { attempt, HabitPicker, notify, PhotoPicker, Problem, Top } from '../ui.js';
import { FilmShelf } from '../shelf.js';

const EMPTY = { step: 'phone', member: false, phone: '', birth: '', name: '', district: '', bio: '', photo: null, films: [], habits: [] };
const up = (patch) => setDraft('signup', patch);

const holes = [[172, 112], [225.3, 150.7], [204.9, 213.3], [139.1, 213.3], [118.7, 150.7]];
const row = (from, to, step) => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
const perforation = [...row(274, 760, 20).map((x) => [x, 215]), ...row(234, 760, 20).map((x) => [x, 250])];
// Film şeridi tuvalin dışına taşar; böylece her ekran genişliğinde sağ kenara ulaşır.
const Cup = () => html`<svg role="img" aria-label="Üstten bakılan bir kahve fincanı; içindeki kahve aynı zamanda bir film makarası" viewBox="0 14 344 308" overflow="visible">
  <circle cx="172" cy="168" r="150" fill="#FFD11A" />
  <rect x="252" y="149" width="100" height="38" rx="19" fill="#fff" transform="rotate(-40 172 168)" />
  <circle cx="172" cy="168" r="112" fill="#fff" /><circle cx="172" cy="168" r="101" fill="#FFB300" />
  <rect x="172" y="210" width="600" height="52" fill="#0E3B30" /><circle cx="172" cy="168" r="94" fill="#0E3B30" />
  <g fill="#FFD11A">${holes.map(([x, y]) => html`<circle cx=${x} cy=${y} r="19" />`)}<circle cx="172" cy="168" r="9" />${perforation.map(([x, y]) => html`<rect x=${x} y=${y} width="9" height="7" rx="2" />`)}</g>
  <g fill="#fff">${row(270, 760, 40).map((x) => html`<rect x=${x} y="227" width="32" height="18" rx="3" />`)}</g>
</svg>`;

function readBirth(text) {
  const iso = birthIso(text);
  const age = ageOn(iso);
  const typed = text.length === 10;
  const wrong = typed && (age === null || age < 0 || age > 110);
  const young = typed && !wrong && !isAdult(iso);
  return { ok: typed && !wrong && !young, problem: young ? 'Filmpresso 18 yaş ve üzeri içindir, şu an kaydolamazsın.' : wrong ? 'Bu tarih yanlış görünüyor. Gün, ay ve yıl olarak yaz.' : '' };
}
const Birth = ({ d, hint }) => {
  const { problem } = readBirth(d.birth);
  return html`<div class="field"><label for="birth">Doğum tarihin <span class="age">18+</span></label>
      <input id="birth" inputmode="numeric" autocomplete="bday" placeholder="gg.aa.yyyy" value=${d.birth} aria-invalid=${!!problem} aria-describedby="birth-hint" onInput=${(e) => up({ birth: formatBirth(e.target.value) })} /></div>
    <p id="birth-hint" class=${`hint ${problem ? 'bad' : ''}`} aria-live="polite">${problem || hint}</p>`;
};

const Agree = () => html`<p class="hint">Devam edince <button type="button" class="inline" onClick=${() => go('rules')}>topluluk kurallarını</button> kabul etmiş olursun. Bilgilerini nasıl kullandığımız <button type="button" class="inline" onClick=${() => go('privacy')}>gizlilik sayfasında</button> yazıyor.</p>`;
// Google, başka bir uygulamanın (Instagram gibi) içinde açılan sayfada giriş yaptırmaz; kişi sayfayı tarayıcısında açmalı.
const INSIDE = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|Snapchat|Twitter|LinkedInApp|Line\/|; wv\)/i.test(navigator.userAgent);
function OpenInBrowser() {
  const copy = async () => { try { await navigator.clipboard.writeText(`${location.origin}/`); notify({ text: 'Adres kopyalandı. Tarayıcına yapıştır.' }); } catch { notify({ text: `Tarayıcına şunu yaz: ${location.host}` }); } };
  return html`<div class="panel">
    <h2>Tarayıcında aç</h2>
    <p>Bu sayfa şu an başka bir uygulamanın içinde açık. Google burada giriş yapmana izin vermiyor.</p>
    <p>Üstteki üç noktaya dokunup sayfayı Safari ya da Chrome’da aç. Ya da adresi kopyala: <b>${location.host}</b></p>
    <button class="btn dark" onClick=${copy}>Adresi kopyala</button>
    <p class="hint">Telefonla açtığın bir hesabın mı var? <button type="button" class="inline" onClick=${() => up({ byPhone: true, member: true })}>Telefonla giriş yap</button></p>
  </div>`;
}
function Google() {
  const [problem, setProblem] = useState('');
  const start = async () => { try { await api.google(); } catch { setProblem('Google sayfası açılamadı, yeniden dene.'); } };
  return html`<div class="panel">
    <button class="btn dark" onClick=${start}>Google ile devam et</button>
    ${problem && html`<${Problem} text=${problem} />`}
    <p class="hint">Kod ya da yeni şifre gerekmez. Filmpresso 18 yaş ve üzeri içindir, doğum tarihin sonraki adımda sorulur.</p>
    <${Agree} />
    <p class="hint">Telefonla açtığın bir hesabın mı var? <button type="button" class="inline" onClick=${() => up({ byPhone: true, member: true })}>Telefonla giriş yap</button></p>
  </div>`;
}

function Phone({ d }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = isPhone(d.phone) && (d.member || readBirth(d.birth).ok);
  const hint = DEMO ? 'Deneme sürümü: numaran hiçbir yere gönderilmez.' : 'Numaranı SMS koduyla onaylarız. Profilinde görünmez.';
  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    try { await api.sendCode(d.phone); up({ step: 'code', sent: Date.now() }); } catch (err) { setProblem(err.message); setBusy(false); }
  };
  const google = GOOGLE && !d.byPhone;
  return html`<div class="welcome">
    <div class="hero">
      <p class="strong">Antalya</p>
      <div class="art"><${Cup} /></div>
      <div><h1 tabindex="-1">Film<span>presso</span></h1><p class="lead">Önce film, sonra kahve.</p>
        <p style="margin-top:8px">Hemen kaydol, buluşmalara göz at.</p></div>
    </div>
    ${google ? html`<${INSIDE ? OpenInBrowser : Google} />` : html`<form class="panel" onSubmit=${submit}>
      <div class="field"><label for="phone">Telefon numaran</label>
        <input id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05__ ___ __ __" value=${formatPhone(d.phone)} onInput=${(e) => up({ phone: formatPhone(e.target.value) })} /></div>
      ${d.member ? html`<p class="hint">${hint}</p>` : html`<${Birth} d=${d} hint=${hint} />`}
      ${problem && html`<${Problem} text=${problem} />`}
      <button class="btn dark" disabled=${!ready || busy}>${d.member ? 'Giriş yap' : 'Kaydol'}</button>
      ${GOOGLE && html`<button type="button" class="link" onClick=${() => { setProblem(''); up({ byPhone: false, member: false }); }}>Google ile devam et</button>`}
      ${!DEMO && !GOOGLE && html`<p class="hint">${d.member ? 'Hesabın yok mu?' : 'Hesabın var mı?'} <button type="button" class="inline" onClick=${() => { setProblem(''); up({ member: !d.member }); }}>${d.member ? 'Kaydol' : 'Giriş yap'}</button></p>`}
      ${!d.member && html`<p class="hint">Kaydolunca <button type="button" class="inline" onClick=${() => go('rules')}>topluluk kurallarını</button> kabul etmiş olursun.${!DEMO && html` Bilgilerini nasıl kullandığımız <button type="button" class="inline" onClick=${() => go('privacy')}>gizlilik sayfasında</button> yazıyor.`}</p>`}
    </form>`}
  </div>`;
}

const WAIT = 60; // aynı numaraya yeniden kod istemek için beklenecek saniye
function Resend({ d, onProblem }) {
  const left = () => Math.max(0, WAIT - Math.floor((Date.now() - (d.sent || 0)) / 1000));
  const [n, setN] = useState(left());
  useEffect(() => { const t = setInterval(() => setN(left()), 1000); setN(left()); return () => clearInterval(t); }, [d.sent]);
  const again = async () => { try { await api.sendCode(d.phone); onProblem(''); up({ sent: Date.now() }); } catch (e) { onProblem(e.message); } };
  return html`<p class="hint">Kod gelmedi mi? ${n > 0 ? `${n} saniye sonra yeniden isteyebilirsin.` : html`<button type="button" class="inline" onClick=${again}>Yeniden gönder</button>`}</p>`;
}

function Code({ d }) {
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const check = async (value) => {
    setBusy(true);
    try { if (await api.checkCode(d.phone, value)) go('home'); else up({ step: 'you' }); } catch (e) { setProblem(e.message); setBusy(false); }
  };
  // Altıncı rakam yazılınca kendiliğinden denenir; telefonun SMS'ten doldurduğu kod da böyle geçer.
  const type = (value) => { setCode(value); setProblem(''); if (value.length === 6 && !busy) check(value); };
  return html`<div class="screen">
    <${Top} onBack=${() => up({ step: 'phone' })} />
    <div class="stack tight"><h1 tabindex="-1">Kodu yaz</h1><p>${DEMO ? 'Deneme sürümünde SMS gönderilmez.' : `${formatPhone(d.phone)} numarasına 6 haneli bir kod gönderdik.`}</p></div>
    <form class="stack" onSubmit=${(e) => { e.preventDefault(); if (code.length === 6 && !busy) check(code); }}>
      <div class="field code"><label for="code">6 haneli kod</label>
        <input id="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" value=${code} aria-invalid=${!!problem} onInput=${(e) => type(e.target.value.replace(/\D/g, ''))} /></div>
      ${problem && html`<${Problem} text=${problem} />`}
      ${DEMO && html`<div class="card row between"><span>Deneme kodu: <b>${DEMO_CODE}</b></span><button type="button" class="link" onClick=${() => type(DEMO_CODE)}>Kodu doldur</button></div>`}
      <button class="btn dark" disabled=${code.length < 6 || busy}>Onayla</button>
      ${!DEMO && html`<${Resend} d=${d} onProblem=${setProblem} />`}
    </form>
  </div>`;
}

function You({ d }) {
  const [problem, setProblem] = useState('');
  const [askBirth] = useState(!readBirth(d.birth).ok); // Google'dan ya da "Giriş yap"tan gelen, hesabı olmayan kişi
  const next = (e) => {
    e.preventDefault();
    const p = checkProfile(d) || (!readBirth(d.birth).ok && (readBirth(d.birth).problem || 'Doğum tarihini gün, ay ve yıl olarak yaz.'));
    setProblem(p || '');
    if (!p) up({ step: 'films' });
  };
  return html`<form class="screen" onSubmit=${next}>
    <${Top} label=${d.google ? 'Vazgeç' : 'Geri'} onBack=${() => (d.google ? attempt(() => api.giveUp()) : up({ step: 'phone' }))} />
    <div class="stack tight"><h1 tabindex="-1">Seni tanıyalım</h1><p>Profilinde adın, yaşın ve ilçen görünür. ${d.google ? 'E-posta adresin' : 'Telefonun'} ve doğum tarihin görünmez.</p></div>
    <${PhotoPicker} who=${d} onChange=${(photo) => up({ photo })} />
    <div class="field"><label for="name">Adın</label><input id="name" value=${d.name} maxlength="30" autocomplete="given-name" placeholder="Yalnızca adın yeterli" onInput=${(e) => up({ name: e.target.value })} /></div>
    ${askBirth && html`<${Birth} d=${d} hint="Profilinde yaşın görünür, doğum tarihin görünmez." />`}
    <div class="field"><label for="district">İlçen</label><select id="district" value=${d.district} onChange=${(e) => up({ district: e.target.value })}><option value="" disabled>Seç</option>${DISTRICTS.map((x) => html`<option key=${x} value=${x}>${x}</option>`)}</select></div>
    <div class="field"><label for="bio">Kendinden bahset</label><textarea id="bio" maxlength="200" value=${d.bio} placeholder="Ne tür filmler seversin? İsteğe bağlı." onInput=${(e) => up({ bio: e.target.value })}></textarea></div>
    <div class="stack tight"><h2>Genelde</h2><${HabitPicker} habits=${d.habits} onChange=${(habits) => up({ habits })} /></div>
    <div class="push stack tight">${problem && html`<${Problem} text=${problem} />`}<button class="btn dark">Devam et</button></div>
  </form>`;
}

function Watched({ d }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const n = d.films.length;
  const finish = async () => {
    setBusy(true);
    try { await api.signUp({ ...d, birth: birthIso(d.birth) }); go('home'); } catch (e) { setProblem(e.message); setBusy(false); }
  };
  return html`<div class="screen">
      <${Top} onBack=${() => up({ step: 'you' })} />
      <div class="stack tight"><h1 tabindex="-1">Hangi filmleri izledin?</h1><p>Dokunarak seç. Profilinde görünür, ortak filmler sohbeti kolaylaştırır.</p></div>
      <${FilmShelf} films=${d.films} onChange=${(films) => up({ films })} />
    </div>
    <div class="dock stack tight">${problem && html`<${Problem} text=${problem} />`}<button class="btn" disabled=${busy} onClick=${finish}>${n ? `${n} filmle devam et` : 'Şimdilik geç'}</button></div>`;
}

const STEPS = { phone: Phone, code: Code, you: You, films: Watched };
export function Welcome() {
  const d = draft('signup', EMPTY);
  return html`<${STEPS[d.step] || Phone} key=${d.step} d=${d} />`;
}

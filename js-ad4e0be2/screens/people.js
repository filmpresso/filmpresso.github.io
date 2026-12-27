// Profiller, kimlik doğrulama, topluluk kuralları
import { html, useEffect, useState } from '../lib.js';
import { CONTACT } from '../config.js';
import { back, go } from '../nav.js';
import { api, DEMO, draft, get, person, setDraft, someone, standingOf, visibleMeetups } from '../store.js';
import { commonFavs } from '../favs.js';
import { commonFilms, dayMonth, DISTRICTS, time } from '../rules.js';
import { attempt, Confirm, Face, HabitPicker, Icon, notify, PhotoPicker, Problem, ReportSheet, Top, Verified } from '../ui.js';
import { Films, FilmShelf } from '../shelf.js';
import { Favs } from './favs.js';
import { join } from './home.js';

const About = ({ who, mine }) => html`
  ${who.bio && html`<p>${who.bio}</p>`}
  <${Favs} who=${who} mine=${mine} />
  <section class="stack tight"><div class="row between"><h2>${mine ? 'İzlediğim filmler' : 'İzlediği filmler'}</h2>${mine && html`<button class="link" onClick=${() => go('films')}>Film ekle</button>`}</div>
    ${!who.films ? html`<p class="mute">Yükleniyor</p>` : who.films.length ? html`<${Films} films=${who.films} mine=${mine} />` : html`<p class="mute">${mine ? 'Ortak filmler sohbeti kolaylaştırır.' : 'Henüz film eklememiş.'}</p>`}</section>
  ${who.habits?.length > 0 && html`<section class="stack tight"><h2>Genelde</h2><ul class="tags">${who.habits.map((h) => html`<li class="chip" key=${h}>${h}</li>`)}</ul></section>`}`;

/* ---- başkasının profili ---- */
export function Person({ id }) {
  const p = person(id);
  const { me, blocked } = get();
  const [report, setReport] = useState(false);
  useEffect(() => { api.loadPerson(id).catch(() => {}); }, [id]); // listede yalnızca adı var; gerisi profil açılınca gelir
  if (!p) return html`<div class="screen"><${Top} /><div class="card empty"><h1 tabindex="-1">Bu profil bulunamadı</h1></div></div>`;
  const isBlocked = blocked.includes(id);
  const common = commonFilms(me.films, p.films), favs = commonFavs(me.favs, p.favs);
  const m = visibleMeetups().find((x) => x.host === id && ['open', 'unverified'].includes(standingOf(x)));
  return html`<div class="screen">
    <${Top}>${isBlocked ? html`<button class="link" onClick=${() => attempt(() => api.unblock(id))}>Engeli kaldır</button>` : html`<button class="link red" onClick=${() => setReport(true)}>Engelle veya şikâyet et</button>`}<//>
    <div class="row" style="gap:16px"><${Face} who=${p} size="big" /><div class="stack tight" style="align-items:flex-start"><h1 tabindex="-1">${p.name}, ${p.age}</h1><p class="mute">${p.district}, Antalya</p><${Verified} who=${p} /></div></div>
    ${favs.length > 0 && html`<p class="card"><b>İkinizin de favorisi:</b> ${favs.join(', ')}</p>`}
    ${common.length > 0 && html`<p class="card"><b>Ortak filmleriniz:</b> ${common.join(', ')}</p>`}
    <${About} who=${p} />
    ${m && html`<div class="card stack push"><div class="row between"><div><h2 class="film">${m.film}</h2><p class="mute small">${m.venue}</p></div><p class="strong" style="text-align:right">${dayMonth(m.at)}<br />${time(m.at)}</p></div>
      <button class="btn" onClick=${() => join(m)}>Katılma isteği gönder</button></div>`}
    ${report && html`<${ReportSheet} people=${[id]} onClose=${() => setReport(false)} onBlocked=${() => { setReport(false); go('home'); }} />`}
  </div>`;
}

/* ---- kendi profilin ---- */
export function Profile() {
  const { me, blocked } = get();
  const [open, setOpen] = useState('');
  return html`<div class="screen">
    <div class="row first" style="gap:16px"><button class="photo" aria-label=${me.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'} onClick=${() => go('edit')}><${Face} who=${me} size="big" /><span class="cam" aria-hidden="true"><${Icon} name="camera" size="20" /></span></button>
      <div class="stack tight" style="align-items:flex-start"><h1 tabindex="-1">${me.name}, ${me.age}</h1><p class="mute">${me.district}, Antalya</p><${Verified} who=${me} />${me.photoStatus?.waiting && html`<span class="tag plain">Fotoğrafın onay bekliyor</span>`}</div></div>
    <div class="row tight"><button class="btn calm slim" onClick=${() => go('edit')}>Profili düzenle</button>${!me.verified && html`<button class="btn dark slim" onClick=${() => go('verify')}>Kimliğini doğrula</button>`}</div>
    <${About} who=${me} mine />
    ${blocked.length > 0 && html`<section class="stack tight"><h2>Engellediklerin</h2>${blocked.map((b) => html`<div class="card row between" key=${b}><b>${someone(b).name}</b><button class="link" onClick=${() => attempt(() => api.unblock(b))}>Engeli kaldır</button></div>`)}</section>`}
    <ul class="stack tight">
      ${me.admin && html`<li><button class="item" onClick=${() => go('admin')}><${Icon} name="check" /><b class="grow">Yönetim</b>${me.todo > 0 && html`<span class="badge">${me.todo}<span class="sr"> bekleyen iş</span></span>`}<${Icon} name="next" /></button></li>`}
      <li><button class="item" onClick=${() => go('rules')}><${Icon} name="shield" /><b class="grow">Topluluk kuralları</b><${Icon} name="next" /></button></li>
      ${!DEMO && html`<li><button class="item" onClick=${() => go('privacy')}><${Icon} name="person" /><b class="grow">Gizlilik</b><${Icon} name="next" /></button></li>`}
      <li><a class="item" href=${`mailto:${CONTACT}`}><${Icon} name="mail" /><span class="grow"><b>Bize yaz</b><br /><span class="mute small">${CONTACT}</span></span><${Icon} name="next" /></a></li>
      ${DEMO && html`<li><claude-share hidden><button class="item"><${Icon} name="person" /><b class="grow">Denemeyi bir arkadaşınla paylaş</b><${Icon} name="next" /></button></claude-share></li>`}
    </ul>
    ${!DEMO && html`<button class="btn calm slim" onClick=${async () => { await attempt(() => api.signOut()); go('home'); }}>Çıkış yap</button>`}
    <button class="link red" onClick=${() => setOpen('remove')}>Hesabımı sil</button>
    ${DEMO && html`<p class="trial">Deneme sürümü: bilgilerin yalnızca bu telefonda durur, hiçbir yere gönderilmez.</p>`}
    ${open === 'remove' && html`<${Confirm} title="Hesabını siliyor musun?" text="Profilin, buluşmaların ve mesajların silinir. Bu işlem geri alınamaz." yes="Hesabımı sil" onClose=${() => setOpen('')} onYes=${async () => { if (await attempt(() => api.removeAccount())) go('home'); }} />`}
  </div>`;
}

export function Edit() {
  const { me } = get();
  const d = draft('edit', { name: me.name, district: me.district, bio: me.bio, habits: me.habits });
  const newPhoto = 'photo' in d; // null: kaldırılacak
  const up = (patch) => setDraft('edit', patch);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const nameFixed = !DEMO && me.verified; // veritabanı da aynı kuralı uygular
  const save = async () => {
    const { name, district, bio, habits, photo } = d;
    setBusy(true);
    try {
      await api.updateMe({ name, district, bio, habits, ...(newPhoto && { photo }) });
      back();
      notify({ text: photo && get().me.photoStatus?.waiting ? 'Profilin kaydedildi. Fotoğrafın onaylanınca herkes görecek.' : 'Profilin kaydedildi.' });
    } catch (e) { setProblem(e.message); setBusy(false); }
  };
  return html`<div class="screen">
    <${Top} label="Vazgeç" onBack=${() => { setDraft('edit', undefined); back(); }} />
    <h1 tabindex="-1">Profili düzenle</h1>
    <${PhotoPicker} who=${{ ...me, ...d }} onChange=${(photo) => up({ photo })} />
    <div class="field"><label for="name">Adın</label><input id="name" value=${d.name} maxlength="30" autocomplete="given-name" disabled=${nameFixed} onInput=${(e) => up({ name: e.target.value })} />
      ${nameFixed && html`<p class="hint">Kimliğin doğrulandığı için adını değiştirmek istersen bize yaz.</p>`}</div>
    <div class="field"><label for="district">İlçen</label><select id="district" value=${d.district} onChange=${(e) => up({ district: e.target.value })}>${DISTRICTS.map((x) => html`<option key=${x} value=${x}>${x}</option>`)}</select></div>
    <div class="field"><label for="bio">Kendinden bahset</label><textarea id="bio" maxlength="200" value=${d.bio} onInput=${(e) => up({ bio: e.target.value })}></textarea></div>
    <section class="stack tight"><h2>Genelde</h2><${HabitPicker} habits=${d.habits} onChange=${(habits) => up({ habits })} /></section>
    <div class="push stack tight">${problem && html`<${Problem} text=${problem} />`}<button class="btn dark" disabled=${busy} onClick=${save}>${busy ? 'Kaydediliyor' : 'Kaydet'}</button></div>
  </div>`;
}

export function MyFilms() {
  const { me } = get();
  return html`<div class="screen">
      <${Top} />
      <div class="stack tight"><h1 tabindex="-1">İzlediğin filmler</h1><p>Eklemek için dokun. Seçili filme yeniden dokununca puan verirsin.</p></div>
      <${FilmShelf} films=${me.films} onChange=${(films) => attempt(() => api.updateMe({ films }))} />
    </div>
    <div class="dock"><button class="btn dark" onClick=${back}>Tamam</button></div>`;
}

/* ---- ilk buluşmadan önce kimlik ---- */
const STEPS = [['card', 'Kimlik kartı', '18 yaşını doldurduğun kontrol edilir'], ['selfie', 'Selfie', 'Kimlikteki kişinin sen olduğunu gösterir']];
const IdCard = () => html`<div class="idcard"><svg role="img" aria-label="Kimlik kartı ve onay işareti" width="200" height="130" viewBox="0 0 230 150">
      <rect x="10" y="10" width="196" height="124" rx="16" fill="#fff" /><rect x="28" y="34" width="56" height="70" rx="10" fill="#B8DDFF" /><circle cx="56" cy="59" r="12" fill="#0E3B30" /><path d="M36 104a20 20 0 0 1 40 0z" fill="#0E3B30" />
      <path d="M102 42h78M102 62h56M102 82h66" stroke="#D3DED7" stroke-width="9" stroke-linecap="round" /><circle cx="196" cy="116" r="30" fill="#A60D18" /><path d="M183 117l9 9 17-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" /></svg></div>`;

// Gerçek sunucuda, doğrulama hizmeti seçilene kadar kimlikleri Filmpresso ekibi görerek onaylar.
function VerifyByTeam({ next }) {
  const { me } = get();
  const [problem, setProblem] = useState('');
  useEffect(() => { if (me.verified) { if (next) go(...next, { replace: true }); else back(); } }, [me.verified]); // onay gelince kaldığın yere dön
  const ask = async () => { try { await api.askVerification(); setProblem(''); } catch (e) { setProblem(e.message); } };
  return html`<div class="screen">
    <${Top} label="Şimdi değil" />
    <${IdCard} />
    <div class="stack tight"><h1 tabindex="-1">İlk buluşmandan önce kimliğini doğrula</h1><p>Buluşan herkes bu adımdan geçer. Bir kez yaparsın, sonraki buluşmalarda sorulmaz.</p></div>
    <ul class="card steps stack tight">
      <li><${Icon} name="chat" /><span>İsteğini gönderirsin, Filmpresso ekibi telefonundan sana ulaşır.</span></li>
      <li><${Icon} name="person" /><span>Kimliğini gösterirsin. 18 yaşını doldurduğuna bakılır.</span></li>
      <li><${Icon} name="shield" /><span>Profilinde “Kimliği doğrulandı” yazar.</span></li></ul>
    <p class="hint">Kimliğinin fotoğrafını ya da numarasını istemeyiz ve saklamayız. Bunları isteyen biri olursa bize yaz: <a href=${`mailto:${CONTACT}`}>${CONTACT}</a></p>
    <div class="push stack tight">${problem && html`<${Problem} text=${problem} />`}
      ${me.asked ? html`<p class="card strong" role="status">İsteğin bize ulaştı. Onaylanınca burada haber vereceğiz.</p><button class="btn calm" onClick=${() => go('home')}>Buluşmalara bak</button>` : html`<button class="btn" onClick=${ask}>Doğrulama iste</button>`}</div>
  </div>`;
}

export const Verify = (props) => (DEMO ? html`<${VerifyDemo} ...${props} />` : html`<${VerifyByTeam} ...${props} />`);
function VerifyDemo({ next }) {
  const [done, setDone] = useState({});
  const left = STEPS.filter(([k]) => !done[k]).length;
  const finish = async () => { await api.verify(); if (next) go(...next, { replace: true }); else back(); };
  return html`<div class="screen">
    <${Top} label="Şimdi değil" />
    <${IdCard} />
    <div class="stack tight"><h1 tabindex="-1">İlk buluşmandan önce kimliğini doğrula</h1><p>Buluşan herkes bu adımdan geçer. Bir kez yaparsın, sonraki buluşmalarda sorulmaz.</p></div>
    <ul class="stack tight">${STEPS.map(([k, title, text]) => html`<li key=${k}><button class="item" aria-pressed=${!!done[k]} onClick=${() => setDone({ ...done, [k]: !done[k] })}><span class="grow"><b>${title}</b><br /><span class="mute small">${text}</span></span><span class=${`tag ${done[k] ? 'ok' : 'host'}`}>${done[k] ? 'Tamam' : 'Başla'}</span></button></li>`)}</ul>
    <p class="hint">Deneme sürümünde kimlik ve fotoğraf istenmez, iki adıma dokunman yeterli. Kimlik fotoğrafını diğer kullanıcılar görmez. Profilinde yalnızca “Kimliği doğrulandı” yazar.</p>
    <div class="push"><button class="btn" disabled=${left > 0} onClick=${finish}>${left ? `${left} adım kaldı` : 'Tamam, devam et'}</button></div>
  </div>`;
}

/* ---- topluluk kuralları ---- */
const RULES = [
  ['Arkadaşlık için buradayız', 'Filmpresso bir flört uygulaması değil. Mesajlarında ve buluşmada buna göre davran.'],
  ['18 yaş ve üzeri', 'Yaşı küçük birinden şüphelenirsen profilinden şikâyet et.'],
  ['Ismarlamak borç değildir', 'Bilet, mısır ya da kahve ısmarlamak karşılığında bir şey istenemez.'],
  ['Para gönderme', 'Kimseye önceden para gönderme. Herkes ödemesini kendisi, gişede ya da sinemanın sitesinde yapar.'],
  ['Kalabalık yerde buluş', 'Buluşma yeri sinema girişidir. Eve ya da arabaya davetleri kabul etmek zorunda değilsin.'],
  ['Birine haber ver', 'Planını sohbet ekranından güvendiğin biriyle paylaş.'],
  ['Gelemeyeceksen yaz', 'Koltuğun başkasına açılsın diye buluşmadan ayrıl ya da sohbete haber ver.'],
  ['Rahatsız olursan ayrıl', 'Kimseye açıklama borçlu değilsin. Engelle, şikâyet et; tehlikedeysen 112’yi ara.']
];
export const Rules = () => html`<div class="screen">
  <${Top} />
  <h1 tabindex="-1">Topluluk kuralları</h1>
  <ul class="stack">${RULES.map(([title, text]) => html`<li class="card" key=${title}><h2>${title}</h2><p style="margin-top:4px">${text}</p></li>`)}</ul>
  <p class="hint">Bir sorun yaşarsan bize yaz: <a href=${`mailto:${CONTACT}`}>${CONTACT}</a></p>
</div>`;

/* ---- gizlilik: hangi bilgi, kim görür, nerede durur ---- */
const PRIVACY = [
  ['Hangi bilgilerini tutuyoruz?', 'Telefon numaran, doğum tarihin, adın, ilçen, tanıtım yazın, izlediğin filmler, buluşmaların, mesajların, engellediklerin ve şikâyetlerin. Eklersen fotoğrafın ve favorilerin.'],
  ['Diğer üyeler ne görür?', 'Adını, yaşını, ilçeni ve profilinde yazdıklarını. Telefon numaranı ve doğum tarihini göremezler.'],
  ['Fotoğrafını kim görür?', 'Eklemek isteğe bağlı. Filmpresso ekibi onaylayana kadar yalnızca sen ve ekip görür, sonra diğer üyeler de görür. Engellediğin kişi göremez. Değiştirince ya da kaldırınca eskisi silinir.'],
  ['Mesajlarını kim okur?', 'Yalnızca aynı buluşmaya katılanlar. Bir şikâyet gelirse Filmpresso ekibi şikâyet eden ile edilen arasındaki son mesajlara bakar. Şikâyet kapanınca bu mesajlar silinir.'],
  ['Kimlik doğrulama', 'Kimliğinin fotoğrafını ve numarasını saklamayız. Yalnızca doğum tarihin ve doğrulandığı bilgisi kalır. Doğrulama istersen ekibimiz sana ulaşabilmek için telefon numaranı görür.'],
  ['Bilgilerin nerede durur?', 'Supabase adlı hizmetin Almanya’daki sunucularında. Film afişleri ve oyuncu fotoğrafları TMDB adlı siteden yüklenir.'],
  ['Hesabını silersen', 'Profilin, fotoğrafın, buluşmaların ve mesajların hemen silinir. Hakkında açık bir şikâyet varsa inceleme bitene kadar saklanır.'],
  ['Reklam ve satış', 'Reklam yok. Bilgilerini kimseye satmayız.']
];
export const Privacy = () => html`<div class="screen">
  <${Top} />
  <h1 tabindex="-1">Gizlilik</h1>
  <ul class="stack">${PRIVACY.map(([title, text]) => html`<li class="card" key=${title}><h2>${title}</h2><p style="margin-top:4px">${text}</p></li>`)}</ul>
  <p class="hint">Bilgilerini görmek, düzeltmek ya da sildirmek için bize yaz: <a href=${`mailto:${CONTACT}`}>${CONTACT}</a></p>
</div>`;

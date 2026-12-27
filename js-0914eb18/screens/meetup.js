// Buluşma ayrıntısı, katılma isteği, istekleri yanıtlama
import { html, useState } from '../lib.js';
import { go, patchParams } from '../nav.js';
import { api, get, meetup, pendingFor, someone as person, standingOf } from '../store.js';
import { canReview, commonFilms, freeSeats, listingTags, meetAt, seatText, STANDING_TEXT, time, treatSentence } from '../rules.js';
import { FilmCard, filmInfo } from '../films.js';
import { nowFilm } from '../cinemas.js';
import { FilmFacts, SessionLink } from '../shelf.js';
import { attempt, Confirm, Face, Icon, notify, openPerson, Pass, Problem, Sheet, Tags, Top, Verified } from '../ui.js';
import { statLine } from './friends.js';

const Gone = () => html`<div class="screen"><${Top} /><div class="card empty"><h1 tabindex="-1">Bu buluşma artık yok</h1><button class="btn slim auto" onClick=${() => go('home')}>Buluşmalara dön</button></div></div>`;

function JoinSheet({ m, host, onClose }) {
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const send = async () => {
    try { await api.requestJoin(m.id, note); onClose(); notify({ text: `İsteğin ${host.name} için gönderildi.` }); } catch (e) { setProblem(e.message); }
  };
  return html`<${Sheet} title=${`${host.name} ile ${m.film}`} onClose=${onClose}>
    <p>${treatSentence(m, host.name)}</p>
    <div class="field"><label for="note">Kısa bir not</label><textarea id="note" maxlength="140" value=${note} placeholder="Merhaba de, neden gelmek istediğini yaz. İsteğe bağlı." onInput=${(e) => setNote(e.target.value)}></textarea></div>
    ${problem && html`<${Problem} text=${problem} />`}
    <div class="stack tight"><button class="btn" onClick=${send}>İsteği gönder</button><button class="btn onpaper" onClick=${onClose}>Vazgeç</button></div>
  <//>`;
}

// Filmin künyesi ve gerçek seansların durduğu sayfa
function AboutFilm({ m }) {
  const now = nowFilm(m.film);
  const film = m.poster ? filmInfo({ id: m.filmId, title: m.film, poster: m.poster }) : now;
  const link = html`<${SessionLink} venue=${m.venue} film=${m.film} className="link out" label=${(s) => `Seans ve bilet: ${s.site}`} />`;
  if (!film) return html`<section class="stack tight"><h2>Film</h2><p>Hangi filme gidileceği sohbette birlikte seçilir.</p>${link}</section>`;
  return html`<section class="card filmrow"><div aria-hidden="true"><${FilmCard} film=${{ ...film, title: '' }}><//></div>
    <div class="stack tight"><h2>${now?.full || m.film}</h2><${FilmFacts} title=${m.film} id=${m.filmId} />${link}</div></section>`;
}

export function Meetup({ id, join }) {
  const m = meetup(id);
  const st = m && standingOf(m);
  const [open, setOpen] = useState(join && st === 'open' ? 'join' : '');
  if (!m) return html`<${Gone} />`;
  const host = person(m.host);
  const waiting = pendingFor(id).length;
  const close = () => { patchParams({ join: false }); setOpen(''); };
  const ask = () => { if (st !== 'unverified') return setOpen('join'); patchParams({ join: true }); go('verify'); };
  const mine = m.host === 'me';
  const others = m.members.filter((p) => p !== m.host);

  const action = {
    open: html`<button class="btn" onClick=${ask}>Katılma isteği gönder</button>`,
    unverified: html`<button class="btn" onClick=${ask}>Katılma isteği gönder</button><p class="hint">İlk buluşmandan önce bir kez kimliğini doğrulaman istenir.</p>`,
    pending: html`<p class="strong" role="status">İsteğin gönderildi, ${host.name} yanıtlayınca haber vereceğiz.</p><button class="btn calm" onClick=${() => attempt(() => api.withdraw(id))}>İsteği geri çek</button>`,
    member: html`<button class="btn" onClick=${() => go('chat', { id })}>Sohbeti aç</button><button class="link red" onClick=${() => setOpen('leave')}>Buluşmadan ayrıl</button>`,
    host: html`${waiting > 0 && html`<button class="btn" onClick=${() => go('requests', { id })}>${waiting} katılma isteğini gör</button>`}
      ${others.length > 0 && html`<button class=${`btn ${waiting ? 'calm' : ''}`} onClick=${() => go('chat', { id })}>Sohbeti aç</button>`}
      ${!waiting && !others.length && html`<p class="strong">Buluşman ilanda. Biri katılmak isteyince burada göreceksin.</p>`}
      <button class="link red" onClick=${() => setOpen('cancel')}>Buluşmayı iptal et</button>`
  }[st] || html`<p class="strong">${STANDING_TEXT[st]}</p>${canReview(m, 'me') && html`<button class="btn" onClick=${() => go('review', { id })}>Filmi ve buluşmayı değerlendir</button>`}<button class="btn calm" onClick=${() => go('home')}>Diğer buluşmalara bak</button>`;

  return html`<div class="screen">
    <${Top} />
    <h1 class="sr" tabindex="-1">${m.film} buluşması</h1>
    <${Pass} meetup=${m}><p class="small strong" style="margin-top:8px">${seatText(m)}</p><//>
    <button class="item" onClick=${() => openPerson(m.host)}><${Face} who=${host} /><span class="grow"><b>${mine ? 'Bu buluşmayı sen kurdun' : `${host.name}, ${host.age}`}</b><br /><span class="mute small">${mine ? 'Profilini gör' : `${host.district}, buluşmayı kuran`}</span></span><${Icon} name="next" /></button>
    ${m.note && html`<p class="card">${m.note}</p>`}
    <${AboutFilm} m=${m} />
    <section class="stack tight"><h2>Kim ne ısmarlıyor?</h2><${Tags} items=${listingTags(m)} /><p>${treatSentence(m, mine ? null : host.name)}</p></section>
    ${others.length > 0 && html`<section class="stack tight"><h2>Kimler geliyor?</h2><div class="tags">${others.map((p) => html`<button class="chip" key=${p} onClick=${() => openPerson(p)}><${Face} who=${person(p)} size="mini" />${p === 'me' ? 'Sen' : `${person(p).name}, ${person(p).age}`}</button>`)}</div></section>`}
    <section class="stack tight"><h2>Plan</h2><ul class="steps stack tight">
      <li><${Icon} name="pin" /><span><b>${time(meetAt(m))}</b> ${m.venue}, sinema girişinde buluşma</span></li>
      <li><${Icon} name="ticket" /><span><b>${time(m.at)}</b> Film başlıyor</span></li>
      <li><${Icon} name="coffee" /><span>Filmden sonra kahve ve sohbet</span></li></ul></section>
    <div class="push stack">${action}</div>
    ${open === 'join' && html`<${JoinSheet} m=${m} host=${host} onClose=${close} />`}
    ${open === 'leave' && html`<${Confirm} title="Buluşmadan ayrılıyor musun?" text=${`${host.name} haberdar olur, koltuğun başkasına açılır.`} yes="Buluşmadan ayrıl" onClose=${close} onYes=${async () => { if (await attempt(() => api.leaveMeetup(id))) close(); }} />`}
    ${open === 'cancel' && html`<${Confirm} title="Buluşmayı iptal ediyor musun?" text="İlanın kalkar, katılanlara iptal edildiği bildirilir. Bu işlem geri alınamaz." yes="Buluşmayı iptal et" onClose=${close} onYes=${async () => { if (await attempt(() => api.cancelMeetup(id))) go('mine'); }} />`}
  </div>`;
}

/* ---- katılma istekleri ---- */
const CLOSED = { rejected: 'İstek reddedildi', closed: 'Koltuk kalmadığı için istek kapandı' };
export function Requests({ id }) {
  const m = meetup(id);
  const { requests, blocked, me } = get();
  const [problem, setProblem] = useState('');
  if (!m) return html`<${Gone} />`;
  const list = requests.filter((r) => r.meetup === id && r.from !== 'me' && !blocked.includes(r.from) && r.status !== 'withdrawn');
  const decide = async (r, status) => { try { await api.decide(r.id, status); setProblem(''); } catch (e) { setProblem(e.message); } };
  return html`<div class="screen">
    <${Top} />
    <h1 tabindex="-1">Seninle izlemek isteyenler</h1>
    <${Pass} meetup=${m}><p class="small strong" style="margin-top:8px">${seatText(m)}</p><//>
    ${problem && html`<${Problem} text=${problem} />`}
    ${list.length === 0 && html`<div class="card empty"><h2>Henüz istek yok</h2><p>Biri katılmak isteyince burada görünür.</p></div>`}
    ${list.map((r) => {
      const p = person(r.from);
      const common = commonFilms(me.films, p.films);
      return html`<article class="card stack" key=${r.id}>
        <button class="row" style="text-align:left" onClick=${() => openPerson(p.id)}><${Face} who=${p} /><span class="grow"><b style="font-size:18px">${p.name}, ${p.age}</b><br /><${Verified} who=${p} /></span><${Icon} name="next" /></button>
        ${r.note && html`<p>${r.note}</p>`}
        ${statLine(p.stats) && html`<p class="mute small">${statLine(p.stats)}</p>`}
        ${common.length > 0 && html`<p class="note small"><b>Ortak filmler:</b> ${common.join(', ')}</p>`}
        ${r.status === 'pending' && html`<div class="row tight"><button class="btn onpaper slim" onClick=${() => decide(r, 'rejected')}>Bu sefer değil</button><button class="btn dark slim" onClick=${() => decide(r, 'accepted')}>Kabul et</button></div>`}
        ${r.status === 'accepted' && html`<button class="btn slim" onClick=${() => go('chat', { id })}>Sohbeti aç</button>`}
        ${CLOSED[r.status] && html`<div class="row between"><span class="mute strong small">${CLOSED[r.status]}</span>${r.status === 'rejected' && !m.cancelled && freeSeats(m) > 0 && html`<button class="link" onClick=${() => decide(r, 'pending')}>Kararı geri al</button>`}</div>`}
      </article>`;
    })}
    <p class="hint push">Sohbet yalnızca kabul ettiğin kişiyle açılır. Reddettiğin kişiye sebep gösterilmez.</p>
  </div>`;
}

// Film sonrası: film için yıldız ve bir cümle, birlikte izlenen kişiler için olumlu işaretler
import { html, useState } from '../lib.js';
import { back, go } from '../nav.js';
import { api, get, meetup, person } from '../store.js';
import { canReview, fullDay, NOTE_MAX, ratedFilm, rateFilm, REVIEW_TAGS } from '../rules.js';
import { FilmCard, filmInfo } from '../films.js';
import { nowFilm } from '../cinemas.js';
import { Stars } from '../shelf.js';
import { Face, Icon, notify, Problem, ReportSheet, Top } from '../ui.js';
import { FriendButton } from './friends.js';

const FRESH = { came: true, again: false, tags: [] };
const Toggle = ({ on, onClick, children }) => html`<button type="button" class="pill" aria-pressed=${on} onClick=${onClick}>${children}</button>`;

export function Review({ id }) {
  const m = meetup(id);
  const film = m && { title: m.film, ...(m.filmId && { id: m.filmId }), poster: m.poster || '' };
  const known = m && ratedFilm(get().me.films, film);
  const [stars, setStars] = useState(known?.stars || 0);
  const [note, setNote] = useState(known?.note || '');
  const [people, setPeople] = useState({});
  const [report, setReport] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  if (!m || (!canReview(m, 'me') && !busy)) return html`<div class="screen"><${Top} /><div class="card empty"><h1 tabindex="-1">${m?.reviewed ? 'Bu buluşmayı değerlendirdin' : 'Bu buluşma şu an değerlendirilemiyor'}</h1><button class="btn slim auto" onClick=${() => go('mine')}>Buluşmalarım</button></div></div>`;
  const others = m.members.filter((p) => p !== 'me' && person(p));
  const of = (p) => people[p] || FRESH;
  const change = (p, patch) => setPeople({ ...people, [p]: { ...of(p), ...patch } });
  const save = async () => {
    setBusy(true);
    try {
      await api.reviewMeetup(id, others.map((p) => ({ id: p, ...of(p) })));
      if (stars || note.trim()) await api.updateMe({ films: rateFilm(get().me.films, film, { stars, note }) });
      back();
      notify({ text: stars || note.trim() ? 'Teşekkürler! Film yorumun profilinde.' : 'Teşekkürler!' });
    } catch (e) { setProblem(e.message); setBusy(false); }
  };
  return html`<div class="screen">
    <${Top} label="Sonra" />
    <div class="stack tight"><h1 tabindex="-1">Nasıl geçti?</h1><p class="mute">${fullDay(m.at)}, ${m.venue}</p></div>
    <section class="card stack"><div class="ratebox"><${FilmCard} film=${{ ...(m.poster ? filmInfo(film) : nowFilm(m.film) || filmInfo(film)), title: '' }}><//><div class="stack tight"><h2>${m.film}</h2><${Stars} value=${stars} onPick=${(n) => setStars(n === stars ? 0 : n)} /></div></div>
      <div class="field"><label for="film-note">Filmi bir cümleyle anlat</label><textarea id="film-note" maxlength=${NOTE_MAX} value=${note} placeholder="Profilinde görünür. İsteğe bağlı." onInput=${(e) => setNote(e.target.value)}></textarea></div></section>
    <h2>Birlikte izlediklerin</h2>
    ${others.map((p) => {
      const who = person(p), x = of(p);
      return html`<article class="card stack" key=${p}><div class="row"><${Face} who=${who} /><h3 class="grow">${who.name}, ${who.age}</h3></div>
        ${x.came ? html`<div class="tags" role="group" aria-label=${`${who.name} için işaretler`}>
            <${Toggle} on=${x.again} onClick=${() => change(p, { again: !x.again })}><span class="row tight"><${Icon} name="heart" size="18" />Yine birlikte izlerim</span><//>
            ${Object.entries(REVIEW_TAGS).map(([t, label]) => html`<${Toggle} key=${t} on=${x.tags.includes(t)} onClick=${() => change(p, { tags: x.tags.includes(t) ? x.tags.filter((y) => y !== t) : [...x.tags, t] })}>${label}<//>`)}</div>
            <${FriendButton} id=${p} />` : html`<p class="mute">Gelmedi olarak işaretlendi.</p>`}
        <div class="row between"><button type="button" class="link" onClick=${() => change(p, x.came ? { came: false, again: false, tags: [] } : { came: true })}>${x.came ? 'Gelmedi' : 'Geri al'}</button><button type="button" class="link red" onClick=${() => setReport(p)}>Bir sorun oldu</button></div></article>`;
    })}
    <p class="hint">İşaretlerin profilde yalnızca sayısı görünür, kimin verdiği yazmaz. “Gelmedi” bilgisini yalnızca Filmpresso ekibi görür.</p>
    <div class="push stack tight">${problem && html`<${Problem} text=${problem} />`}<button class="btn" disabled=${busy} onClick=${save}>Kaydet</button></div>
    ${report && html`<${ReportSheet} people=${[report]} meetup=${id} onClose=${() => setReport(null)} onBlocked=${() => setReport(null)} />`}
  </div>`;
}

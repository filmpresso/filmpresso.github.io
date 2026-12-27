// Vizyondaki filmler: Keşfet'teki afiş şeridi ve filmin kendi sayfası. Buluşması yoksa ilkini sen başlatırsın.
import { html } from '../lib.js';
import { go } from '../nav.js';
import { setDraft, visibleMeetups } from '../store.js';
import { isAbout, shortTitle } from '../rules.js';
import { FilmCard, filmInfo } from '../films.js';
import { Credit, FilmFacts, useNow } from '../shelf.js';
import { Icon, Top } from '../ui.js';
import { Ticket } from './home.js';

// Film seçili olarak buluşma kurma ekranını açar; film verilmezse adını sen yazarsın.
export function startMeetup(f) {
  setDraft('create', f ? { otherFilm: false, film: shortTitle(f), filmId: f.id || null, poster: f.poster || '' } : { otherFilm: true, film: '', filmId: null, poster: '' });
  go('create');
}
const slim = ({ id, title, full, year, poster, kind }) => ({ id, title, full, year, poster, kind });

export function Playing() {
  const now = useNow();
  const all = visibleMeetups();
  const count = (f) => all.filter((m) => isAbout(m, f)).length;
  const list = (now || []).map((f) => ({ f, n: count(f) })).sort((a, b) => (b.n > 0) - (a.n > 0)); // buluşması olanlar başta
  return html`<section class="stack tight"><div><h2>Vizyondaki filmler</h2><p class="mute small">Bir film seç, buluşmayı sen başlat.</p></div>
    <ul class="reel" aria-busy=${!now}>
      ${!now && [1, 2, 3, 4].map((i) => html`<li key=${`bos${i}`} class="pick" aria-hidden="true"><span class="poster empty-card"></span></li>`)}
      ${list.map(({ f, n }) => html`<li key=${f.key}><button class="pick" aria-label=${`${f.full || f.title}: ${n ? `${n} buluşma var` : 'buluşmayı sen başlat'}`} onClick=${() => go('film', { id: f.key, film: slim(f) })}>
        <${FilmCard} under film=${f}><span class=${`mark ${n ? 'has' : 'go'}`}>${n ? `${n} buluşma` : 'Sen başlat'}</span><//></button></li>`)}
      ${now && html`<li key="other"><button class="pick add" onClick=${() => startMeetup()}><${Icon} name="plus" size="26" weight="2.6" /><b>Başka film</b></button></li>`}
    </ul></section>`;
}

export function Film({ film }) {
  if (!film) return html`<div class="screen"><${Top} /><div class="card empty"><h1 tabindex="-1">Film bulunamadı</h1></div></div>`;
  const f = filmInfo(film);
  const list = visibleMeetups().filter((m) => isAbout(m, f));
  return html`<div class="screen">
    <${Top} />
    <div class="filmhead"><div aria-hidden="true"><${FilmCard} film=${{ ...f, title: '' }}><//></div>
      <div class="stack tight"><h1 tabindex="-1">${f.full || f.title}</h1><${FilmFacts} title=${f.title} id=${f.id} /></div></div>
    <${FilmFacts} story title=${f.title} id=${f.id} />
    ${list.length ? html`<section class="stack tight"><h2>Bu filme gidenler</h2><ul class="stack">${list.map((m) => html`<${Ticket} key=${m.id} meetup=${m} />`)}</ul></section>`
      : html`<div class="card"><h2>Henüz buluşma yok</h2><p style="margin-top:4px">İlkini sen başlat. Sinemayı ve saati sen seçersin, sinema arkadaşın seni bulur.</p></div>`}
    <div class="push stack"><button class="btn" onClick=${() => startMeetup(f)}>${list.length ? 'Kendi buluşmanı başlat' : 'Buluşmayı sen başlat'}</button><${Credit} /></div>
  </div>`;
}

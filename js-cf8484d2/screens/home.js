// Keşfet: vizyondaki filmler ve bu haftaki buluşmalar
import { html } from '../lib.js';
import { go } from '../nav.js';
import { DEMO, friendOf, friends, get, myMeetups, pendingFor, set, someone as person, standingOf, toReview, visibleMeetups } from '../store.js';
import { dayNumber, dayShort, listingTags, month, seatText, time } from '../rules.js';
import { Choice, Icon, Tags } from '../ui.js';
import { Playing } from './film.js';

const FILTERS = [
  { value: 'all', label: 'Tümü', test: () => true },
  { value: 'ticket', label: 'Bilet benden', test: (m) => m.ticket === 'host' },
  { value: 'coffee', label: 'Kahve benden', test: (m) => m.coffee === 'host' },
  { value: 'group', label: 'Grup', test: (m) => m.seats > 2 },
  { value: 'friends', label: 'Arkadaşlarım', test: (m) => m.members.some((p) => friendOf(p) === 'friend') }
];
const LABEL = { host: 'Senin buluşman', member: 'Katılıyorsun', pending: 'İstek gönderildi', rejected: 'Kabul edilmedi', full: 'Dolu' };
const TONES = ['red', 'ink', 'yellow', 'leaf'];
const tone = (m) => m.tone || TONES[[...m.id].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];

// Kimliği doğrulanmamış biri "Katıl"a basınca önce kimlik adımına gider, sonra kaldığı yere döner.
export const join = (m) => (standingOf(m) === 'unverified' ? go('verify', { next: ['meetup', { id: m.id, join: true }] }) : go('meetup', { id: m.id, join: true }));

export function Ticket({ meetup: m }) {
  const host = person(m.host);
  const st = standingOf(m);
  return html`<li class="ticket">
    <div class=${`stub ${tone(m)}`}><span>${dayShort(m.at)}<b>${dayNumber(m.at)}</b>${month(m.at)}</span><time>${time(m.at)}</time></div>
    <div class="body">
      <div><h2 class="film"><button onClick=${() => go('meetup', { id: m.id })}>${m.film}</button></h2><p class="mute small">${m.venue}</p></div>
      <${Tags} items=${listingTags(m)} />
      <div class="row between"><p class="small"><b>${m.host === 'me' ? 'Sen' : `${host.name}, ${host.age}`}</b>${friendOf(m.host) === 'friend' && html` <span class="mute">arkadaşın</span>`}<br /><span class="mute">${seatText(m)}</span></p>
        ${LABEL[st] ? html`<span class="tag ok">${LABEL[st]}</span>` : html`<button class="btn dark slim auto" aria-label=${`Katıl: ${m.film}, ${m.venue}`} onClick=${() => join(m)}>Katıl</button>`}</div>
    </div>
  </li>`;
}

export function Home() {
  const all = visibleMeetups();
  const filters = FILTERS.filter((f) => f.value !== 'friends' || friends().length);
  const filter = filters.some((f) => f.value === get().filter) ? get().filter : 'all';
  const shown = all.filter(filters.find((f) => f.value === filter).test);
  const [rate] = toReview();
  const waiting = myMeetups().filter((m) => m.host === 'me' && !m.cancelled && pendingFor(m.id).length);
  const count = waiting.reduce((n, m) => n + pendingFor(m.id).length, 0);
  return html`<div class="screen">
    <div class="top"><span class="brand"><img src="img/icon.svg" alt="" width="34" height="34" />Filmpresso</span><span class="city">${count ? '' : 'Şimdilik '}Antalya</span>
      ${count > 0 && html`<button class="link" onClick=${() => (waiting.length === 1 ? go('requests', { id: waiting[0].id }) : go('mine'))}>${count} istek</button>`}</div>
    <h1 tabindex="-1">Bu hafta kiminle izliyorsun?</h1>
    ${rate && html`<button class="item" onClick=${() => go('review', { id: rate.id })}><${Icon} name="heart" /><span class="grow"><b>${rate.film} nasıldı?</b><br /><span class="mute small">Filmi ve birlikte izlediklerini değerlendir.</span></span><${Icon} name="next" /></button>`}
    <${Playing} />
    <h2>Buluşmalar</h2>
    <${Choice} label="Süz" className="pills" value=${filter} options=${filters.map((f) => ({ ...f, className: 'pill' }))} onPick=${(value) => set({ filter: value })} />
    ${DEMO && html`<p class="trial">Deneme sürümü: buluşmalar, kişiler ve mesajlar örnek.</p>`}
    ${shown.length ? html`<ul class="stack">${shown.map((m) => html`<${Ticket} key=${m.id} meetup=${m} />`)}</ul>`
      : html`<div class="card empty"><h3>${all.length ? 'Bu filtrede buluşma yok' : 'Bu hafta buluşma yok'}</h3>
        ${all.length ? html`<button class="btn onpaper slim auto" onClick=${() => set({ filter: 'all' })}>Tümünü göster</button>` : html`<p>Yukarıdan bir film seç, ilk buluşmayı sen başlat.</p>`}
        <button class="btn slim auto" onClick=${() => go('create')}>Buluşma kur</button></div>`}
  </div>`;
}

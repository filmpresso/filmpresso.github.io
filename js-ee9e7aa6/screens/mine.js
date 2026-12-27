// Buluşmalarım: kurdukların, katıldıkların, yanıt beklediklerin
import { html } from '../lib.js';
import { go } from '../nav.js';
import { myMeetups, myRequest, pendingFor, someone as person, toReview, unread } from '../store.js';
import { canReview, dayNumber, dayShort, from, isPast, month, time } from '../rules.js';
import { Icon } from '../ui.js';

function describe(m) {
  if (canReview(m, 'me')) return { text: 'Film ve buluşma nasıldı?', badge: 1, to: 'review' };
  if (m.cancelled) return { text: 'İptal edildi', to: 'meetup' };
  if (!m.members.includes('me')) {
    const st = myRequest(m.id).status;
    return st === 'pending' ? { text: `${from(person(m.host).name)} yanıt bekleniyor`, to: 'meetup' } : { text: 'İsteğin kabul edilmedi', to: 'meetup' };
  }
  const asks = m.host === 'me' ? pendingFor(m.id).length : 0;
  if (asks && !isPast(m)) return { text: `${asks} katılma isteği`, badge: asks, to: 'requests' };
  const others = m.members.filter((p) => p !== 'me');
  if (!others.length) return { text: 'Henüz kimse katılmadı', to: 'meetup' };
  const n = unread(m.id);
  const names = others.map((p) => person(p).name).join(', ');
  return n ? { text: `${names}: ${n} yeni mesaj`, badge: n, to: 'chat' } : { text: `${names} ile`, to: 'chat' };
}

const Row = ({ m }) => {
  const d = describe(m);
  return html`<li><button class=${`item ${isPast(m) || m.cancelled ? 'past' : ''}`} onClick=${() => go(d.to, { id: m.id })}>
    <span class="date">${dayShort(m.at)}<b>${dayNumber(m.at)}</b>${month(m.at).slice(0, 3)}</span>
    <span class="grow"><b class="film" style="font-size:19px">${m.film}</b><br /><span class="small mute">${m.venue}, ${time(m.at)}</span><br /><span class="small strong">${d.text}</span></span>
    ${d.badge ? html`<span class="badge">${d.badge}</span>` : html`<${Icon} name="next" />`}
  </button></li>`;
};
const Group = ({ title, list }) => list.length > 0 && html`<section class="stack tight"><h2>${title}</h2><ul class="stack tight">${list.map((m) => html`<${Row} key=${m.id} m=${m} />`)}</ul></section>`;

export function Mine() {
  const all = myMeetups();
  const rate = toReview();
  const over = (m) => m.cancelled || isPast(m);
  const inside = (m) => m.members.includes('me');
  const waiting = all.filter((m) => !over(m) && !inside(m) && myRequest(m.id).status === 'pending');
  return html`<div class="screen">
    <h1 class="first" tabindex="-1">Buluşmalarım</h1>
    <${Group} title="Nasıl geçti?" list=${rate} />
    <${Group} title="Sıradaki" list=${all.filter((m) => !over(m) && inside(m))} />
    <${Group} title="Yanıt bekleyen isteklerin" list=${waiting} />
    <${Group} title="Geçmiş" list=${all.filter((m) => !rate.includes(m) && ((over(m) && inside(m)) || (!inside(m) && !waiting.includes(m)))).reverse()} />
    ${all.length === 0 && html`<div class="card empty"><h2>Henüz bir buluşman yok</h2><p>Birine katıl ya da kendi buluşmanı kur.</p>
      <div class="row tight wrap" style="justify-content:center"><button class="btn onpaper slim auto" onClick=${() => go('home')}>Buluşmalara bak</button><button class="btn slim auto" onClick=${() => go('create')}>Buluşma kur</button></div></div>`}
  </div>`;
}

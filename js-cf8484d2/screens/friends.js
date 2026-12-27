// Arkadaşlar: profildeki liste ve istekler, başkasının profilindeki düğme, buluşmalardan kalan özet
import { html, useState } from '../lib.js';
import { api, friendAsks, friendOf, friends, hasMet, someone } from '../store.js';
import { REVIEW_TAGS } from '../rules.js';
import { attempt, Confirm, Face, openPerson } from '../ui.js';

export function FriendButton({ id }) {
  const [asking, setAsking] = useState(false);
  const { name } = someone(id);
  const st = friendOf(id);
  const add = (label) => html`<button type="button" class="btn dark slim" onClick=${() => attempt(() => api.addFriend(id))}>${label}</button>`;
  if (st === 'friend') return html`<div class="row between"><span class="tag ok">Arkadaşın</span><button type="button" class="link" onClick=${() => setAsking(true)}>Arkadaşlıktan çıkar</button></div>
    ${asking && html`<${Confirm} title=${`${name} arkadaşlıktan çıkarılsın mı?`} text="Haber verilmez. Birlikte bir buluşmaya katıldıysanız yeniden ekleyebilirsin." yes="Çıkar" onClose=${() => setAsking(false)} onYes=${async () => { setAsking(false); await attempt(() => api.removeFriend(id)); }} />`}`;
  if (st === 'sent') return html`<div class="row between"><span class="mute small strong">Arkadaşlık isteği gönderildi</span><button type="button" class="link" onClick=${() => attempt(() => api.removeFriend(id))}>Geri çek</button></div>`;
  if (st === 'got') return html`<div class="card stack tight"><p><b>${name}</b> seni arkadaş olarak eklemek istiyor.</p><div class="row tight"><button type="button" class="btn onpaper slim" onClick=${() => attempt(() => api.declineFriend(id))}>Şimdi değil</button>${add('Kabul et')}</div></div>`;
  return hasMet(id) ? add('Arkadaş ekle') : html`<p class="hint">Birlikte bir buluşmaya katılınca arkadaş ekleyebilirsin.</p>`;
}

export function Friends() {
  const asks = friendAsks(), list = friends();
  return html`<section class="stack tight"><h2>Arkadaşlarım</h2>
    ${asks.map((f) => html`<div class="card row" key=${f.id}><button class="row grow" style="text-align:left" aria-label=${`${f.name}, profilini gör`} onClick=${() => openPerson(f.id)}><${Face} who=${f} /><span><b>${f.name}, ${f.age}</b><br /><span class="mute small">seni eklemek istiyor</span></span></button>
      <div class="stack tight"><button class="btn dark slim auto" onClick=${() => attempt(() => api.addFriend(f.id))}>Kabul et</button><button class="btn onpaper slim auto" onClick=${() => attempt(() => api.declineFriend(f.id))}>Şimdi değil</button></div></div>`)}
    ${list.length ? html`<div class="tags">${list.map((f) => html`<button class="chip" key=${f.id} onClick=${() => openPerson(f.id)}><${Face} who=${f} size="mini" />${f.name}</button>`)}</div>`
      : !asks.length && html`<p class="mute">Birlikte film izlediğin kişileri profillerinden ekleyebilirsin. Buluşma kurduklarında haberin olur.</p>`}</section>`;
}

/* ---- buluşmalardan kalan özet: yalnızca olumlu işaretler, sayı olarak ---- */
export const statLine = (s) => [s?.met && `${s.met} buluşma`, s?.again && `${s.again} kişi yine birlikte izlemek ister`].filter(Boolean).join(', ');
export function Stats({ who }) {
  const s = who.stats;
  if (!s?.met) return null;
  const tags = Object.entries(s.tags || {}).filter(([t]) => REVIEW_TAGS[t]).sort((a, b) => b[1] - a[1]);
  return html`<section class="card stack"><div class="numbers"><p><b>${s.met}</b> buluşmaya katıldı</p>${s.again > 0 && html`<p><b>${s.again}</b> kişi yine birlikte izlemek ister</p>`}</div>
    ${tags.length > 0 && html`<ul class="tags">${tags.map(([t, n]) => html`<li class="tag host" key=${t}>${REVIEW_TAGS[t]} <b>${n}</b></li>`)}</ul>`}</section>`;
}

// Filmpresso — başlangıç noktası
import { html, render, useEffect, useLayoutEffect, useRef, useState } from './lib.js';
import { go, restore, ROOTS, route, snapshot, useRoute } from './nav.js';
import { api, attention, begin, friendAsks, get, look, prepare, useStore } from './store.js';
import { arrived, attempt, Icon, notify, Toast } from './ui.js';
import { Welcome } from './screens/welcome.js';
import { Home } from './screens/home.js';
import { Meetup, Requests } from './screens/meetup.js';
import { Create } from './screens/create.js';
import { Chat } from './screens/chat.js';
import { Mine } from './screens/mine.js';
import { Edit, MyFilms, Person, Privacy, Profile, Rules, Verify } from './screens/people.js';
import { Admin } from './screens/admin.js';
import { Film } from './screens/film.js';
import { EditFavs, PickFav } from './screens/favs.js';
import { Review } from './screens/review.js';
import { CONTACT } from './config.js';

const SCREENS = { home: Home, meetup: Meetup, requests: Requests, create: Create, chat: Chat, mine: Mine, person: Person, profile: Profile, edit: Edit, films: MyFilms, verify: Verify, rules: Rules, privacy: Privacy, admin: Admin, film: Film, favs: EditFavs, fav: PickFav, review: Review };
const OPEN = ['rules', 'privacy']; // giriş yapmadan da okunabilenler

function Nav({ current }) {
  const n = attention();
  const Tab = ({ name, icon, label, badge }) => html`<button aria-current=${current === name ? 'page' : undefined} onClick=${() => go(name)}><${Icon} name=${icon} />${label}${badge > 0 && html`<span class="badge">${badge}<span class="sr"> yeni</span></span>`}</button>`;
  return html`<nav class="nav" aria-label="Ana menü">
    ${Tab({ name: 'home', icon: 'search', label: 'Keşfet' })}
    <button class="make" aria-label="Buluşma kur" onClick=${() => go('create')}><${Icon} name="plus" size="20" weight="2.6" />Kur</button>
    ${Tab({ name: 'mine', icon: 'ticket', label: 'Buluşmalarım', badge: n })}
    ${Tab({ name: 'profile', icon: 'person', label: 'Profil', badge: (get().me.todo || 0) + friendAsks().length })}
  </nav>`;
}

// Hesap açık ama ilk bilgiler alınamadı
function Offline() {
  const [busy, setBusy] = useState(false);
  const retry = async () => { setBusy(true); await prepare(); setBusy(false); };
  return html`<div class="screen"><div class="card empty" style="margin:auto 0"><h1 tabindex="-1">Bağlantı kurulamadı</h1><p>İnternetini kontrol edip yeniden dene. Hesabın ve buluşmaların yerinde duruyor.</p>
    <button class="btn slim auto" disabled=${busy} onClick=${retry}>Yeniden dene</button></div></div>`;
}
const Suspended = () => html`<div class="screen"><div class="card empty" style="margin:auto 0"><h1 tabindex="-1">Hesabın incelemede</h1><p>Bir şikâyet ya da kimlik kontrolü nedeniyle hesabın şu an kapalı. Bir yanlışlık olduğunu düşünüyorsan bize yaz: <a href=${`mailto:${CONTACT}`}>${CONTACT}</a></p>
    <button class="btn onpaper slim auto" onClick=${() => attempt(() => api.signOut())}>Çıkış yap</button></div></div>`;

const scrolls = new Map(); // ana ekranlara dönünce kaldığın yer
let opened = false;
function App() {
  const { me, drafts, down } = useStore();
  const { name, params } = useRoute();
  const frame = useRef();
  const stopped = OPEN.includes(name) ? null : !me && down ? Offline : me?.suspended ? Suspended : null;
  const welcome = !me && !stopped && !OPEN.includes(name);
  const Screen = stopped || (welcome ? Welcome : SCREENS[name] || Home);
  const key = stopped ? 'durdu' : welcome ? `welcome-${drafts.signup?.step || 'phone'}` : `${name}-${params.id || ''}`;

  useLayoutEffect(() => {
    const el = frame.current.querySelector('.screen');
    if (el && !welcome && !stopped && ROOTS.includes(name)) {
      el.scrollTop = scrolls.get(name) || 0;
      el.onscroll = () => scrolls.set(name, el.scrollTop);
    }
    if (opened) frame.current.querySelector('h1')?.focus({ preventScroll: true }); // ekran okuyucular yeni ekranı duysun
    opened = true;
    arrived(name, params);
    if (ROOTS.includes(name)) look();
  }, [key]);
  useEffect(() => {
    // Açık olan sohbete gelen mesaj için ayrıca bildirim gösterme.
    const tell = (t) => { const r = route(); if (!(t.to?.[0] === r.name && t.to[1].id === r.params.id)) notify(t); };
    return begin(tell);
  }, []);

  return html`<div class="phone" ref=${frame}>
    <${Screen} key=${key} ...${params} />
    ${!welcome && !stopped && ROOTS.includes(name) && html`<${Nav} current=${name} />`}
    <${Toast} />
  </div>`;
}

async function start(saved = {}) {
  await prepare(saved?.state);
  if (get().me) restore(saved?.stack);
  const root = document.getElementById('app');
  root.replaceChildren();
  render(html`<${App} />`, root);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ state: get(), stack: snapshot() }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
if (location.protocol.startsWith('http') && document.querySelector('link[rel=manifest]')) navigator.serviceWorker?.register('sw.js').catch(() => {});

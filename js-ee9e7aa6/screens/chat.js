// Buluşma sohbeti: yalnızca buluşmaya katılanlar görür
import { html, useEffect, useRef, useState } from '../lib.js';
import { back, go } from '../nav.js';
import { api, draft, meetup, messagesOf, setDraft, someone as person } from '../store.js';
import { canReview, isPast, meetAt, nearDay, personalTags, planText, time } from '../rules.js';
import { SessionLink } from '../shelf.js';
import { Icon, notify, Problem, ReportSheet, Sheet, Tags } from '../ui.js';

const QUICK = ['Girişte görüşürüz', 'Bana uyar', 'Biraz erken gelirim'];
const joinNames = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ve ${names.at(-1)}`);

export function Chat({ id }) {
  const m = meetup(id);
  const list = messagesOf(id);
  const text = draft(`chat-${id}`, { text: '' }).text;
  const [open, setOpen] = useState('');
  const [problem, setProblem] = useState('');
  const box = useRef();
  const toEnd = () => { if (box.current) box.current.scrollTop = box.current.scrollHeight; };
  useEffect(() => { api.markSeen(id); toEnd(); }, [list.length]);
  useEffect(() => { addEventListener('resize', toEnd); return () => removeEventListener('resize', toEnd); }, []); // klavye açılınca son mesaj görünsün

  if (!m?.members.includes('me')) return html`<div class="screen"><div class="top"><button class="back" onClick=${back}><${Icon} name="back" />Geri</button></div>
    <div class="card empty"><h1 tabindex="-1">Bu sohbet kapandı</h1><p>Artık bu buluşmada değilsin.</p><button class="btn slim auto" onClick=${() => go('home')}>Buluşmalara dön</button></div></div>`;

  const others = m.members.filter((p) => p !== 'me');
  const names = others.map((p) => person(p).name);
  const tags = personalTags(m, { isHost: m.host === 'me', host: person(m.host).name, guests: names });
  const plan = planText(m, names);
  const closed = m.cancelled ? 'Bu buluşma iptal edildi, sohbet kapandı.' : isPast(m) ? 'Bu buluşma geçti, sohbet kapandı.' : !others.length ? 'Henüz kimse katılmadı. Birini kabul edince sohbet açılır.' : '';

  const send = async (body) => {
    setDraft(`chat-${id}`, { text: '' });
    setProblem('');
    try { await api.send(id, body); } catch (e) { setProblem(e.message); setDraft(`chat-${id}`, { text: [body, draft(`chat-${id}`, { text: '' }).text].filter(Boolean).join(' ') }); }
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(plan); notify({ text: 'Plan kopyalandı. Güvendiğin birine gönder.' }); } catch { setOpen('plan'); }
  };

  return html`<header class="chat-head">
      <div class="top"><button class="back" onClick=${back}><${Icon} name="back" />Geri</button>${others.length > 0 && html`<button class="link red" onClick=${() => setOpen('report')}>Engelle veya şikâyet et</button>`}</div>
      <h1 tabindex="-1"><button onClick=${() => go('meetup', { id })}>${names.length ? `${joinNames(names)} ile ${m.film}` : m.film}</button></h1>
      <p class="small"><b>${nearDay(m.at)} ${time(meetAt(m))}</b> ${m.venue}, sinema girişinde buluşma<br /><b>${time(m.at)}</b> Film başlıyor</p>
      <${Tags} items=${tags} />
      ${!closed && html`<div class="row tight duo"><button class="btn onpaper slim" onClick=${share}>Planı bir yakınınla paylaş</button><${SessionLink} venue=${m.venue} film=${m.film} className="btn onpaper slim auto" label=${() => 'Bilet al'} /></div>`}
    </header>
    <ol class="chat" ref=${box} role="log" aria-label="Mesajlar">
      <li class="info">Kimseye önceden para gönderme. Buluşma yeri sinema girişi.</li>
      ${list.map((x) => html`<li key=${x.id} class=${`${x.from === 'me' ? 'me' : ''} ${x.pending ? 'sending' : ''}`.trim()}>${x.from !== 'me' && names.length > 1 && html`<small>${person(x.from).name}</small>`}${x.text}</li>`)}
    </ol>
    ${closed ? html`<div class="compose"><p class="mute strong">${closed}</p>${canReview(m, 'me') && html`<button class="btn" onClick=${() => go('review', { id })}>Filmi ve buluşmayı değerlendir</button>`}</div>` : html`<div class="compose">
      ${problem && html`<${Problem} text=${problem} />`}
      ${!text && html`<div class="pills" role="group" aria-label="Hazır yanıtlar">${QUICK.map((q) => html`<button class="pill" key=${q} onClick=${() => send(q)}>${q}</button>`)}</div>`}
      <form onSubmit=${(e) => { e.preventDefault(); send(text); }}><label class="sr" for="message">Mesaj yaz</label>
        <input id="message" class="grow" value=${text} maxlength="500" placeholder="Mesaj yaz" autocomplete="off" enterkeyhint="send" onInput=${(e) => setDraft(`chat-${id}`, { text: e.target.value })} />
        <button class="btn dark auto" disabled=${!text.trim()}>Gönder</button></form>
    </div>`}
    ${open === 'report' && html`<${ReportSheet} people=${others} meetup=${id} onClose=${() => setOpen('')} onBlocked=${() => { setOpen(''); if (!meetup(id)?.members.includes('me')) go('mine'); }} />`}
    ${open === 'plan' && html`<${Sheet} title="Planın" onClose=${() => setOpen('')}><p>Kopyala ve güvendiğin birine gönder.</p><textarea readonly rows="5" onFocus=${(e) => e.target.select()}>${plan}</textarea><button class="btn onpaper" onClick=${() => setOpen('')}>Kapat</button><//>`}`;
}

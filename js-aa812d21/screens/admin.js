// Yönetim: kimlik ve fotoğraf bekleyenler, şikâyetler, askıya alınanlar. Yalnızca Filmpresso ekibi görür; yetkiyi veritabanı denetler.
import { html, useEffect, useState } from '../lib.js';
import { api, get, photoUrl } from '../store.js';
import { birthIso, dayMonth, formatBirth, formatPhone, isAdult, time } from '../rules.js';
import { Confirm, notify, openPerson, Problem, Sheet, Top } from '../ui.js';

const on = (t) => `${dayMonth(Date.parse(t))} ${time(Date.parse(t))}`;

function ConfirmSheet({ who, onClose, onDone }) {
  const [birth, setBirth] = useState('');
  const [problem, setProblem] = useState('');
  const iso = birthIso(birth);
  const save = async () => {
    try {
      const adult = await api.adminConfirm(who.id, iso);
      notify({ text: adult ? `${who.name} doğrulandı.` : `${who.name} 18 yaşından küçük, hesabı askıya alındı.` });
      onDone();
    } catch (e) { setProblem(e.message); }
  };
  return html`<${Sheet} title=${`${who.name} için kimlik onayı`} onClose=${onClose}>
    <p>Kimliğini kendin gördüysen ve fotoğraftaki kişi oysa, kimlikteki doğum tarihini yaz. Kimliğin fotoğrafını çekme, numarasını not alma.</p>
    <div class="field"><label for="id-birth">Kimlikteki doğum tarihi</label><input id="id-birth" inputmode="numeric" autocomplete="off" placeholder="gg.aa.yyyy" value=${birth} onInput=${(e) => setBirth(formatBirth(e.target.value))} /></div>
    ${iso && !isAdult(iso) && html`<${Problem} text="Bu tarihe göre 18 yaşından küçük. Onaylarsan hesabı askıya alınır." />`}
    ${problem && html`<${Problem} text=${problem} />`}
    <div class="stack tight"><button class="btn" disabled=${!iso} onClick=${save}>Kimliğini gördüm, onayla</button><button class="btn onpaper" onClick=${onClose}>Vazgeç</button></div>
  <//>`;
}

export function Admin() {
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');
  const [open, setOpen] = useState(null);
  const load = async () => { try { setData(await api.adminState()); setProblem(''); } catch (e) { setProblem(e.message); } };
  const { todo } = get().me;
  useEffect(() => { load(); }, [todo]); // ekran açıkken yeni iş gelirse liste tazelenir
  const close = () => setOpen(null);
  const run = async (job) => { try { await job(); close(); await load(); } catch (e) { close(); setProblem(e.message); } };
  const none = (text) => html`<p class="mute">${text}</p>`;

  return html`<div class="screen">
    <${Top}><button class="link" onClick=${load}>Yenile</button><//>
    <h1 tabindex="-1">Yönetim</h1>
    ${problem && html`<${Problem} text=${problem} />`}
    ${data && html`
      <section class="stack tight"><h2>Kimlik bekleyenler</h2>
        ${data.waiting.length ? data.waiting.map((p) => html`<div class="card row between" key=${p.id}><span><b>${p.name}, ${p.age}</b><br /><span class="mute small">${p.district}, </span><a class="small" href=${`tel:+${p.phone}`}>${formatPhone(p.phone)}</a></span><button class="btn dark slim auto" onClick=${() => setOpen({ kind: 'confirm', who: p })}>Onayla</button></div>`) : none('Bekleyen yok.')}</section>
      <section class="stack tight"><h2>Fotoğraf bekleyenler</h2>
        ${data.photos.length ? data.photos.map((p) => html`<article class="card row" key=${p.path} style="align-items:flex-start">
          <span class="face big">${photoUrl(p.path) ? html`<img src=${photoUrl(p.path)} alt=${`${p.name} adlı üyenin yüklediği fotoğraf`} />` : '…'}</span>
          <div class="grow stack tight"><p><b>${p.name}, ${p.age}</b><br /><span class="mute small">${p.verified ? 'Kimliği doğrulandı' : 'Kimliği henüz doğrulanmadı'}</span></p>
            <button class="btn dark slim" onClick=${() => run(async () => { await api.adminPhoto(p.id, p.path, true); notify({ text: `${p.name} fotoğrafı artık görünüyor.` }); })}>Uygun</button>
            <button class="btn onpaper slim" onClick=${() => run(() => api.adminPhoto(p.id, p.path, false))}>Uygun değil</button></div></article>`) : none('Bekleyen yok.')}
        ${data.photos.length > 0 && html`<p class="hint">Yüzü görünen, kendisine ait bir fotoğraf olmalı. Çıplaklık, çocuk, telefon numarası ya da reklam varsa uygun değil.</p>`}</section>
      <section class="stack tight"><h2>Şikâyetler</h2>
        ${data.reports.length ? data.reports.map((r) => html`<article class="card stack tight" key=${r.id}>
          <p><b>${r.reason}</b><br /><span class="mute small">${on(r.at)}, ${r.by} bildirdi. ${r.name} hakkında toplam ${r.total} şikâyet.</span></p>
          ${r.detail && html`<p>${r.detail}</p>`}
          ${r.evidence.length > 0 && html`<ul class="note small stack tight">${r.evidence.map((x, i) => html`<li key=${i}><b>${x.person === r.person ? r.name : r.by}:</b> ${x.body}</li>`)}</ul>`}
          <div class="row tight wrap"><button class="btn onpaper slim auto" onClick=${() => openPerson(r.person)}>Profili</button><button class="btn onpaper slim auto" onClick=${() => run(() => api.adminCloseReport(r.id))}>Kapat</button><button class="btn slim auto" onClick=${() => setOpen({ kind: 'suspend', who: { id: r.person, name: r.name } })}>Askıya al</button></div>
        </article>`) : none('Açık şikâyet yok.')}</section>
      ${data.absent.length > 0 && html`<section class="stack tight"><h2>Buluşmaya gelmeyenler</h2>
        ${data.absent.map((p) => html`<div class="card row between" key=${p.id}><span><b>${p.name}</b><br /><span class="mute small">Son 60 günde ${p.count} buluşmaya gelmedi</span></span><button class="link" onClick=${() => openPerson(p.id)}>Profili</button></div>`)}</section>`}
      ${data.suspended.length > 0 && html`<section class="stack tight"><h2>Askıdakiler</h2>
        ${data.suspended.map((p) => html`<div class="card row between" key=${p.id}><span><b>${p.name}</b><br /><span class="mute small">${on(p.at)}, ${p.phone ? `telefonu ${p.phone} ile bitiyor` : p.email}</span></span><button class="link" onClick=${() => run(() => api.adminSuspend(p.id, false))}>Askıdan al</button></div>`)}</section>`}`}
    ${open?.kind === 'confirm' && html`<${ConfirmSheet} who=${open.who} onClose=${close} onDone=${() => { close(); load(); }} />`}
    ${open?.kind === 'suspend' && html`<${Confirm} title=${`${open.who.name} askıya alınsın mı?`} text="Uygulamayı kullanamaz, başkaları onu göremez. Gelecek buluşmaları iptal olur. Sonradan geri alabilirsin." yes="Askıya al" onClose=${close} onYes=${() => run(() => api.adminSuspend(open.who.id, true))} />`}
  </div>`;
}

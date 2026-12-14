// Screens and interaction. The 3D stage lives behind everything; HTML floats on top.
import { Bouquet, emptyBouquet, addStem, encode, decode, rearrange, clampStem, MAX_STEMS, MAX_NOTE, MAX_NAME } from './state';
import { FLOWER_INFO, WRAP_INFO, RIBBON_INFO, FONTS, esc } from './catalog';
import { saveToGarden, listGarden, removeFromGarden } from './garden';
import { chime, flourish, setMusic, musicWanted } from './sound';
import { Stage, renderFlowerIcons } from './three/scene';
import { shorten, lengthen } from './shortlink';

type Step = 'flowers' | 'wrap' | 'card' | 'send';

const app = document.getElementById('app')!;
const toastEl = document.getElementById('toast')!;
const soundBtn = document.getElementById('sound')!;
const TOP = 64;

let stage: Stage;
let icons: Record<string, string> = {};

let b: Bouquet = emptyBouquet();
let gardenId: string | undefined;
let step: Step = 'flowers';
let selected: number | undefined;
let history: Bouquet[] = [];
let dockObserver: ResizeObserver | null = null;

// ---------------------------------------------------------------------------
// helpers

let toastTimer: number | undefined;
function toast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function saveDraft() { sessionStorage.setItem('ffb-draft', JSON.stringify({ code: encode(b), gardenId })); }
function loadDraft() {
  try {
    const d = JSON.parse(sessionStorage.getItem('ffb-draft') || 'null');
    const bb = d && decode(d.code);
    if (bb) { b = bb; gardenId = d.gardenId; }
  } catch { /* fresh start */ }
}

function commit(next: Bouquet, remember = true) {
  if (remember) { history.push(b); if (history.length > 60) history.shift(); }
  b = next;
  stage.setBouquet(b);
  saveDraft();
}

const baseUrl = () => `${location.origin}${location.pathname}`;

// Short links are prepared ahead of the tap, because phones only allow the share
// sheet straight after a tap (not after waiting on the network).
let link: { code: string; url: string } | null = null;
let linkPending: { code: string; p: Promise<string> } | null = null;
function prepareLink(): Promise<string> {
  const code = encode(b);
  if (link?.code === code) return Promise.resolve(link.url);
  if (linkPending?.code === code) return linkPending.p;
  const p = shorten(code).then(id => {
    const url = id ? `${baseUrl()}#s=${id}` : `${baseUrl()}#b=${code}`;
    if (encode(b) === code) link = { code, url };
    return url;
  });
  linkPending = { code, p };
  return p;
}

function sample(): Bouquet {
  let s = emptyBouquet();
  for (const f of ['peony', 'rose', 'ranunculus', 'eucalyptus', 'anemone', 'rose', 'lavender', 'cosmos', 'babysbreath', 'tulip', 'fern', 'sweetpea', 'daisy', 'peony', 'rose', 'eucalyptus'])
    s = addStem(s, f)!;
  s.wrap = 'moon'; s.ribbon = 'cream';
  return s;
}

function observeDock(el: HTMLElement | null, top = TOP) {
  dockObserver?.disconnect();
  if (!el) { stage.setInsets(top, 0); return; }
  const apply = () => stage.setInsets(top, el.getBoundingClientRect().height + 8);
  dockObserver = new ResizeObserver(apply);
  dockObserver.observe(el);
  apply();
}

function go(hash: string) {
  if (location.hash === hash) route(); else location.hash = hash;
}

const ICON = {
  left: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" transform="matrix(-1 0 0 1 24 0)"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M12 12l7-7M13 5h6v6M12 12L5 19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  in: '<svg viewBox="0 0 24 24"><path d="M19 5l-7 7M12 6v6h6M5 19l4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  bin: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// ---------------------------------------------------------------------------
// screens

function renderHome() {
  document.body.className = 'home-mode';
  stage.setBouquetVisible(true);
  stage.setAutoRotate(true);
  stage.onPick = null;
  stage.bouquet.selected = undefined;
  stage.setBouquet(sample());
  app.innerHTML = `
    <section class="screen home">
      <div class="home-title">
        <div class="kicker">a little night garden</div>
        <h1 class="h-serif">Flowers <em>for</em> B</h1>
      </div>
      <div class="home-bottom">
        <p>gather something lovely under the stars</p>
        <div class="actions">
          <button class="btn btn-primary" data-act="new">Make a bouquet</button>
          ${sessionStorage.getItem('ffb-draft') ? '<button class="btn btn-ghost" data-act="continue">Continue your bouquet</button>' : ''}
          <button class="btn btn-ghost" data-go="garden">My garden</button>
        </div>
        <div class="hint">drag to turn it · pinch to look closer</div>
      </div>
    </section>`;
  observeDock(app.querySelector('.home-bottom'), (app.querySelector('.home-title') as HTMLElement).getBoundingClientRect().bottom);
  app.querySelector('[data-act="new"]')!.addEventListener('click', () => {
    b = emptyBouquet(); gardenId = undefined; history = []; step = 'flowers'; selected = undefined;
    saveDraft(); go('#make');
  });
  app.querySelector('[data-act="continue"]')?.addEventListener('click', () => { loadDraft(); go('#make'); });
}

function renderCompose() {
  document.body.className = 'compose-mode';
  stage.setBouquetVisible(true);
  stage.setAutoRotate(false);
  stage.setBouquet(b);
  stage.onPick = i => { selected = i === selected ? undefined : i; if (i !== undefined) chime(); refreshTools(); };

  app.innerHTML = `
    <section class="screen compose">
      <div class="float-top"><div class="count"></div></div>
      <div class="stage-empty">tap a flower below to begin</div>
      <div class="dock">
        <div class="stem-tools-slot"></div>
        <nav class="steps">
          ${(['flowers', 'wrap', 'card', 'send'] as Step[]).map(s => `<button data-step="${s}" class="${s === step ? 'active' : ''}">${s}</button>`).join('')}
        </nav>
        <div class="sheet"></div>
      </div>
    </section>`;
  app.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(btn => btn.addEventListener('click', () => {
    step = btn.dataset.step as Step;
    selected = step === 'flowers' ? selected : undefined;
    app.querySelectorAll('[data-step]').forEach(x => x.classList.toggle('active', x === btn));
    renderSheet(); refreshTools();
  }));
  observeDock(app.querySelector('.dock'));
  renderSheet();
  refreshTools();
}

function refreshTools() {
  stage.bouquet.selected = selected;
  const slot = app.querySelector('.stem-tools-slot');
  const empty = app.querySelector<HTMLElement>('.stage-empty');
  const count = app.querySelector('.count');
  if (empty) empty.style.display = b.stems.length ? 'none' : '';
  if (count) count.textContent = b.stems.length ? `${b.stems.length} / ${MAX_STEMS} stems` : '';
  if (!slot) return;
  if (selected === undefined || !b.stems[selected]) { selected = undefined; stage.bouquet.selected = undefined; slot.innerHTML = ''; return; }
  const name = FLOWER_INFO.find(f => f.id === b.stems[selected!].f)?.name ?? '';
  slot.innerHTML = `
    <div class="stem-tools">
      <div class="tools-name">${esc(name)}</div>
      <div class="tools-row">
        <button data-tool="left" aria-label="Move around left">${ICON.left}</button>
        <button data-tool="right" aria-label="Move around right">${ICON.right}</button>
        <button data-tool="out" aria-label="Lean outward">${ICON.out}</button>
        <button data-tool="in" aria-label="Lean inward">${ICON.in}</button>
        <button data-tool="up" aria-label="Higher">${ICON.up}</button>
        <button data-tool="down" aria-label="Lower">${ICON.down}</button>
        <button data-tool="minus" aria-label="Smaller">${ICON.minus}</button>
        <button data-tool="plus" aria-label="Bigger">${ICON.plus}</button>
        <button data-tool="bin" class="danger" aria-label="Remove">${ICON.bin}</button>
      </div>
    </div>`;
  slot.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach(btn => btn.addEventListener('click', () => {
    if (selected === undefined) return;
    const s = { ...b.stems[selected] };
    const tool = btn.dataset.tool;
    if (tool === 'bin') {
      commit({ ...b, stems: b.stems.filter((_, i) => i !== selected) });
      selected = undefined; refreshTools(); return;
    }
    if (tool === 'left') s.a -= 22;
    if (tool === 'right') s.a += 22;
    if (tool === 'out') s.t += 0.12;
    if (tool === 'in') s.t -= 0.12;
    if (tool === 'up') s.h += 0.25;
    if (tool === 'down') s.h -= 0.25;
    if (tool === 'minus') s.s -= 0.12;
    if (tool === 'plus') s.s += 0.12;
    const stems = [...b.stems]; stems[selected] = clampStem(s);
    commit({ ...b, stems });
  }));
}

function renderSheet() {
  const sheet = app.querySelector<HTMLElement>('.sheet')!;
  sheet.style.animation = 'none'; void sheet.offsetWidth; sheet.style.animation = '';

  if (step === 'flowers') {
    sheet.innerHTML = `
      <div class="sheet-head"><span class="title">Choose your stems</span><span class="meta">tap a bloom to select it</span></div>
      <div class="shelf">
        ${FLOWER_INFO.map(f => `<button class="chip" data-flower="${f.id}"><img src="${icons[f.id] ?? ''}" alt=""/><span>${esc(f.name)}</span></button>`).join('')}
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" data-act="undo">Undo</button>
        <button class="btn btn-ghost" data-act="arrange">Re-arrange</button>
        <button class="btn btn-ghost" data-act="clear">Clear</button>
      </div>`;
    sheet.querySelectorAll<HTMLButtonElement>('[data-flower]').forEach(btn => btn.addEventListener('click', () => {
      const next = addStem(b, btn.dataset.flower!);
      if (!next) { toast(`That's a full armful — ${MAX_STEMS} stems is the most`); return; }
      commit(next); chime(); selected = undefined; refreshTools();
    }));
    sheet.querySelector('[data-act="undo"]')!.addEventListener('click', () => {
      const prev = history.pop();
      if (prev) { commit(prev, false); selected = undefined; refreshTools(); } else toast('Nothing to undo');
    });
    sheet.querySelector('[data-act="arrange"]')!.addEventListener('click', () => { commit(rearrange(b)); chime(); });
    sheet.querySelector('[data-act="clear"]')!.addEventListener('click', () => {
      if (!b.stems.length) return;
      commit({ ...b, stems: [] }); selected = undefined; refreshTools(); toast('Cleared — undo brings them back');
    });
  }

  if (step === 'wrap') {
    sheet.innerHTML = `
      <div class="sheet-head"><span class="title">Wrap it up</span><span class="meta">paper</span></div>
      <div class="swatches">
        ${WRAP_INFO.map(w => `<button class="swatch ${w.id === b.wrap ? 'active' : ''}" data-wrap="${w.id}"><i style="background:${w.swatch}"></i><span>${esc(w.name)}</span></button>`).join('')}
      </div>
      <div class="sheet-head"><span class="title">Ribbon</span></div>
      <div class="dots">
        ${RIBBON_INFO.map(r => `<button class="dot ${r.id === b.ribbon ? 'active' : ''}" data-ribbon="${r.id}" style="background:${r.color}" aria-label="${esc(r.name)}"></button>`).join('')}
      </div>`;
    sheet.querySelectorAll<HTMLButtonElement>('[data-wrap]').forEach(btn => btn.addEventListener('click', () => {
      commit({ ...b, wrap: btn.dataset.wrap! }); chime();
      sheet.querySelectorAll('[data-wrap]').forEach(x => x.classList.toggle('active', x === btn));
    }));
    sheet.querySelectorAll<HTMLButtonElement>('[data-ribbon]').forEach(btn => btn.addEventListener('click', () => {
      commit({ ...b, ribbon: btn.dataset.ribbon! }); chime();
      sheet.querySelectorAll('[data-ribbon]').forEach(x => x.classList.toggle('active', x === btn));
    }));
  }

  if (step === 'card') {
    const font = FONTS[b.font] ?? FONTS[0];
    sheet.innerHTML = `
      <div class="sheet-head"><span class="title">A little note</span></div>
      <div class="pair">
        <label class="field"><span>To</span><input data-k="to" maxlength="${MAX_NAME}" value="${esc(b.to)}" placeholder="B" autocomplete="off"/></label>
        <label class="field"><span>From</span><input data-k="from" maxlength="${MAX_NAME}" value="${esc(b.from)}" placeholder="me" autocomplete="off"/></label>
      </div>
      <label class="field"><span>Message <em class="count">${Array.from(b.note).length}/${MAX_NOTE}</em></span>
        <textarea data-k="note" maxlength="${MAX_NOTE}" rows="3" placeholder="write something only they would understand…" style="font-family:${font.css}">${esc(b.note)}</textarea></label>
      <div class="fonts">
        ${FONTS.map((f, i) => `<button data-font="${i}" class="${i === b.font ? 'active' : ''}" style="font-family:${f.css}">Aa<small>${f.name}</small></button>`).join('')}
      </div>`;
    sheet.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-k]').forEach(inp => inp.addEventListener('input', () => {
      const k = inp.dataset.k as 'to' | 'from' | 'note';
      commit({ ...b, [k]: inp.value }, false);
      if (k === 'note') sheet.querySelector('.count')!.textContent = `${Array.from(inp.value).length}/${MAX_NOTE}`;
    }));
    sheet.querySelectorAll<HTMLButtonElement>('[data-font]').forEach(btn => btn.addEventListener('click', () => {
      commit({ ...b, font: Number(btn.dataset.font) });
      sheet.querySelectorAll('[data-font]').forEach(x => x.classList.toggle('active', x === btn));
      sheet.querySelector<HTMLElement>('textarea')!.style.fontFamily = FONTS[b.font].css;
    }));
  }

  if (step === 'send') {
    const ready = b.stems.length > 0;
    sheet.innerHTML = `
      <div class="sheet-head"><span class="title">Send it into the night</span></div>
      <div class="send">
        <p>${ready ? `They'll open a link and watch it bloom${b.to ? ` — just for ${esc(b.to)}` : ''}.` : 'Add a few flowers first.'}</p>
        <button class="btn btn-primary" data-act="share" disabled>${ready ? 'Preparing your link…' : 'Share the link'}</button>
        <div class="send-row">
          <button class="btn btn-ghost" data-act="preview" ${ready ? '' : 'disabled'}>Watch it unwrap</button>
          <button class="btn btn-ghost" data-act="save" ${ready ? '' : 'disabled'}>Save to garden</button>
        </div>
      </div>`;
    const shareBtn = sheet.querySelector<HTMLButtonElement>('[data-act="share"]')!;
    shareBtn.addEventListener('click', share);
    if (ready) prepareLink().then(() => { shareBtn.disabled = false; shareBtn.textContent = 'Share the link'; });
    sheet.querySelector('[data-act="preview"]')!.addEventListener('click', () => go(`#b=${encode(b)}&p=1`));
    sheet.querySelector('[data-act="save"]')!.addEventListener('click', () => {
      const e = saveToGarden(b, gardenId, stage.snapshot());
      gardenId = e.id; saveDraft(); chime();
      toast('Planted in your garden ✿');
    });
  }
}

async function share() {
  const url = link?.code === encode(b) ? link.url : await prepareLink();
  const text = b.to ? `I made you a bouquet, ${b.to}` : 'I made you a bouquet';
  if (navigator.share) {
    try { await navigator.share({ title: 'Flowers for you', text, url }); return; }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copied — send it their way'); }
  catch { window.prompt('Copy this link:', url); }
}

function renderGarden() {
  document.body.className = 'garden-mode';
  stage.setBouquetVisible(false);
  stage.onPick = null;
  observeDock(null);
  const list = listGarden();
  app.innerHTML = `
    <section class="screen garden">
      <header><div class="kicker">kept on this phone</div><h1 class="h-serif">Your garden</h1></header>
      ${list.length ? `<div class="grid">${list.map((e, i) => `
        <article class="card" style="animation-delay:${i * 60}ms">
          <button class="thumb" data-open="${e.id}">${e.thumb ? `<img src="${e.thumb}" alt=""/>` : '<span class="no-thumb">✿</span>'}</button>
          <div class="who">${esc(e.bouquet.to ? 'for ' + e.bouquet.to : 'untitled')}</div>
          <div class="when">${new Date(e.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${e.bouquet.stems.length} stems</div>
          <div class="card-actions">
            <button data-edit="${e.id}">Edit</button>
            <button data-del="${e.id}" aria-label="Delete">✕</button>
          </div>
        </article>`).join('')}</div>`
      : `<div class="empty">Nothing planted yet.<br/><button class="btn btn-primary" data-act="new">Make a bouquet</button></div>`}
    </section>`;
  const byId = (id: string) => list.find(e => e.id === id)!;
  app.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(btn => btn.addEventListener('click', () => go(`#b=${byId(btn.dataset.open!).code}&g=1`)));
  app.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach(btn => btn.addEventListener('click', () => {
    const e = byId(btn.dataset.edit!);
    b = e.bouquet; gardenId = e.id; history = []; step = 'flowers'; selected = undefined; saveDraft(); go('#make');
  }));
  app.querySelectorAll<HTMLButtonElement>('[data-del]').forEach(btn => btn.addEventListener('click', () => {
    if (!confirm('Let this one go?')) return;
    removeFromGarden(btn.dataset.del!);
    renderGarden();
  }));
  app.querySelector('[data-act="new"]')?.addEventListener('click', () => { b = emptyBouquet(); gardenId = undefined; history = []; saveDraft(); go('#make'); });
}

function renderGift(code: string, flags: URLSearchParams) {
  const gift = decode(code);
  document.body.className = 'gift-mode';
  stage.onPick = null;
  stage.bouquet.selected = undefined;
  if (!gift || !gift.stems.length) {
    stage.setBouquetVisible(false);
    observeDock(null);
    app.innerHTML = `<section class="screen wilted"><div class="kicker">oh no</div><h1 class="h-serif">This bouquet wilted</h1>
      <p>The link seems to be incomplete. Ask them to send it again — or make one of your own.</p>
      <button class="btn btn-primary" data-act="new">Make a bouquet</button></section>`;
    app.querySelector('[data-act="new"]')!.addEventListener('click', () => { b = emptyBouquet(); gardenId = undefined; saveDraft(); go('#make'); });
    return;
  }
  const preview = flags.has('p');
  const fromGarden = flags.has('g');
  const font = FONTS[gift.font] ?? FONTS[0];
  stage.setBouquetVisible(false);
  stage.setAutoRotate(true);
  stage.setBouquet(gift);
  observeDock(null);

  app.innerHTML = `
    <section class="screen gift">
      <div class="intro">
        <div class="kicker">${gift.from ? `from ${esc(gift.from)}` : 'someone left you'}</div>
        <div class="sub">a bouquet under the stars, for</div>
        <h1 class="h-serif">${esc(gift.to || 'you')}</h1>
        <button class="btn btn-primary open-btn">Open it ✦</button>
        <div class="hint">turn your sound on for the full night</div>
      </div>
      <div class="reveal" hidden>
        <div class="note-wrap">
          <div class="note">
            <div class="face front"><div class="seal">✿</div><div class="hand" style="font-family:${font.css}">for ${esc(gift.to || 'you')}</div><div class="tap">tap to open</div></div>
            <div class="face back" style="font-family:${font.css}">
              <div class="msg">${esc(gift.note || 'thinking of you')}</div>
              ${gift.from ? `<div class="sig">— ${esc(gift.from)}</div>` : ''}
            </div>
          </div>
        </div>
        <div class="after">
          ${preview ? '<button class="btn btn-primary" data-act="back">Back to editing</button><button class="btn btn-ghost" data-act="replay">Replay</button>'
          : fromGarden ? '<button class="btn btn-ghost" data-go="garden">Back to garden</button><button class="btn btn-ghost" data-act="replay">Replay</button>'
          : '<button class="btn btn-ghost" data-act="keep">Keep in my garden</button><button class="btn btn-primary" data-act="reply">Make one back</button>'}
        </div>
      </div>
    </section>`;

  const open = () => {
    app.querySelector<HTMLElement>('.intro')!.hidden = true;
    const reveal = app.querySelector<HTMLElement>('.reveal')!;
    reveal.hidden = false;
    observeDock(reveal);
    stage.setBouquetVisible(true);
    stage.bouquet.playOpening();
    stage.flyIn();
    stage.sky.burst();
    flourish();
  };
  app.querySelector('.open-btn')!.addEventListener('click', open);
  const note = app.querySelector<HTMLElement>('.note')!;
  note.addEventListener('click', () => { note.classList.toggle('flipped'); chime(); });
  app.querySelector('[data-act="back"]')?.addEventListener('click', () => go('#make'));
  app.querySelector('[data-act="replay"]')?.addEventListener('click', () => { note.classList.remove('flipped'); open(); });
  app.querySelector('[data-act="keep"]')?.addEventListener('click', e => {
    saveToGarden(gift, undefined, stage.snapshot());
    (e.currentTarget as HTMLButtonElement).disabled = true;
    toast('Kept in your garden ✿');
  });
  app.querySelector('[data-act="reply"]')?.addEventListener('click', () => {
    b = { ...emptyBouquet(), to: gift.from, from: gift.to };
    gardenId = undefined; history = []; step = 'flowers'; saveDraft(); go('#make');
  });
  if (preview || fromGarden) open();
}

// ---------------------------------------------------------------------------

function route() {
  dockObserver?.disconnect();
  const h = location.hash;
  if (h.startsWith('#s=')) {
    const id = h.slice(3);
    document.body.className = 'gift-mode';
    stage.setBouquetVisible(false);
    observeDock(null);
    app.innerHTML = `<section class="screen gift"><div class="intro"><div class="kicker">one moment</div><div class="sub">gathering your flowers…</div></div></section>`;
    lengthen(id).then(code => {
      if (location.hash !== h) return; // they moved on while it loaded
      renderGift(code ?? '', new URLSearchParams());
    });
  } else if (h.startsWith('#b=')) {
    const [code, ...rest] = h.slice(3).split('&');
    renderGift(code, new URLSearchParams(rest.join('&')));
  } else if (h === '#make') { if (!b.stems.length && !gardenId) loadDraft(); renderCompose(); }
  else if (h === '#garden') renderGarden();
  else renderHome();
  window.scrollTo(0, 0);
}

function syncSoundBtn() { soundBtn.classList.toggle('on', musicWanted()); }

export function start() {
  stage = new Stage(document.getElementById('scene') as HTMLCanvasElement);
  try { icons = renderFlowerIcons(FLOWER_INFO.map(f => f.id)); } catch { icons = {}; }

  document.addEventListener('click', e => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-go]');
    if (t) { e.preventDefault(); go(t.dataset.go === 'home' ? '#' : `#${t.dataset.go}`); }
  });
  soundBtn.addEventListener('click', () => {
    const on = !musicWanted();
    setMusic(on); syncSoundBtn();
    if (on) chime();
    toast(on ? 'Night music on' : 'Quiet');
  });
  // resume music on the first touch if it was on last time (browsers need a gesture)
  const resume = () => { if (musicWanted()) setMusic(true); removeEventListener('pointerdown', resume); };
  addEventListener('pointerdown', resume);
  syncSoundBtn();

  addEventListener('hashchange', route);
  route();
}

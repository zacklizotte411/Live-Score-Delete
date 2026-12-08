// Scorebug control panel. Sends commands to index.html over a BroadcastChannel and
// shows the state it sends back. Both pages must be open in the same browser / OBS.

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---- Link to the scorebug page ----
const link = 'BroadcastChannel' in window ? new BroadcastChannel('scorebug-link') : null;
let snap = null, lastSeen = 0;
const send = (cmd, ...args) => { if (link) link.postMessage({ cmd, args }); };
if (link) link.onmessage = (e) => {
  if (e.data && e.data.snap) { snap = e.data.snap; lastSeen = Date.now(); render(); }
};
setInterval(() => {
  const up = Date.now() - lastSeen < 1500;
  $('#ledLink').classList.toggle('on', up);
  if (!up) send('hello');                        // keep asking until the bug answers
}, 700);
send('hello');

// ---- Colors (same +/-25 per channel as the bug) ----
function setColor(name, hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return;
  const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const css = (d) => `rgb(${rgb.map((v) => Math.min(255, Math.max(0, v + d))).join(',')})`;
  const st = document.documentElement.style;
  st.setProperty(`--${name}-light`, css(25));
  st.setProperty(`--${name}-main`, css(0));
  st.setProperty(`--${name}-dark`, css(-25));
}

// ---- Small helpers ----
const setText = (el, v) => { v = String(v); if (el.textContent !== v) el.textContent = v; };
const setField = (el, v) => { if (document.activeElement !== el) el.value = v; };   // never overwrite while typing
const ordinal = ['1ST', '2ND', '3RD', '4TH'];

// Enter / leaving a text field sends it
function onCommit(input, fn) { input.addEventListener('change', () => fn(input.value)); }

// Most common color in an image, ignoring transparent, near-white and near-black pixels.
// Pixels are grouped into buckets of 32 levels per channel; the winning bucket's average is returned as '#RRGGBB'.
function dominantColor(img) {
  const k = Math.min(1, 120 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const buckets = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], a = d[i + 3];
    if (a < 128) continue;                                   // transparent
    if (Math.min(r, gg, b) > 225) continue;                  // white
    if (Math.max(r, gg, b) < 45) continue;                   // black outline
    const key = (r >> 5) << 6 | (gg >> 5) << 3 | (b >> 5);
    const e = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += r; e.g += gg; e.b += b;
    buckets.set(key, e);
  }
  let best = null;
  for (const e of buckets.values()) if (!best || e.n > best.n) best = e;
  if (!best) return null;
  const hex = (v) => Math.round(v / best.n).toString(16).padStart(2, '0');
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`.toUpperCase();
}

// ---- Knobs ----
// options: [{label, value}]; click the cap = next, right-click / Shift = previous, wheel = step, click a label = jump
function makeKnob(el, options, pick) {
  const start = -135, step = 270 / (options.length - 1);
  el.innerHTML = '<div class="cap"><i></i></div>';
  let idx = 0, lastWheel = 0;
  const go = (i) => { i = Math.min(options.length - 1, Math.max(0, i)); if (i !== idx) pick(options[i].value, i); };
  options.forEach((o, i) => {
    const t = document.createElement('button');
    t.className = 'tick'; t.textContent = o.label;
    t.style.setProperty('--a', `${start + step * i}deg`);
    t.addEventListener('click', () => go(i));
    el.appendChild(t);
  });
  const cap = $('.cap', el);
  cap.addEventListener('click', (e) => go(idx + (e.shiftKey ? -1 : 1)));
  cap.addEventListener('contextmenu', (e) => { e.preventDefault(); go(idx - 1); });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (Date.now() - lastWheel < 160) return;
    lastWheel = Date.now();
    go(idx + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp')   { e.preventDefault(); go(idx + 1); }
    if (e.key === 'ArrowLeft'  || e.key === 'ArrowDown') { e.preventDefault(); go(idx - 1); }
  });
  return {
    show(value) {
      idx = options.findIndex((o) => o.value === value);
      if (idx >= 0) cap.style.setProperty('--a', `${start + step * idx}deg`);
      $$('.tick', el).forEach((t, k) => t.classList.toggle('on', k === idx));
    },
  };
}

const quarterKnob = makeKnob($('#quarterKnob'), [
  { label: '1ST', value: 1 }, { label: '2ND', value: 2 }, { label: 'HALF', value: 'HALF' },
  { label: '3RD', value: 3 }, { label: '4TH', value: 4 }, { label: 'OT', value: 5 }, { label: 'FINAL', value: 'FINAL' },
], (v) => send('setQuarter', v));

const downKnob = makeKnob($('#downKnob'),
  ordinal.map((label, i) => ({ label, value: i + 1 })), (v) => send('setDown', v));

// ---- Team modules (away + home) ----
function buildTeam(team, title) {
  const sec = document.createElement('section');
  sec.className = `module ${team}`;
  sec.dataset.team = team;
  sec.innerHTML = `
    <div class="label">${title}</div>
    <div class="row">
      <label class="fw"><span>CITY</span><input class="fld" data-f="abbr" maxlength="4" autocomplete="off"></label>
      <label class="fw"><span>RECORD</span><input class="fld" data-f="record" maxlength="8" autocomplete="off"></label>
    </div>
    <div class="lcd score" data-bind="score">0</div>
    <div class="row">
      ${[6, 3, 2, 1].map((p) => `<button class="btn" data-pts="${p}">+${p}</button>`).join('')}
    </div>
    <div class="row">
      <button class="btn amber latch" data-minus>SUBTRACT</button>
      <label class="fw"><span>SET SCORE</span><input class="fld" data-f="score" inputmode="numeric" maxlength="3" autocomplete="off"></label>
    </div>
    <div class="row">
      <label class="fw"><span>HEX COLOR</span><input class="fld" data-hex maxlength="7" placeholder="#002244" autocomplete="off"></label>
      <label class="swatch" title="pick a color"><input type="color" data-pick></label>
    </div>
    <div class="drop" data-drop tabindex="0">
      <input type="file" accept="image/*" hidden data-file>
      <span data-droptext>DROP LOGO FILE HERE<br><small>or click to choose</small></span>
    </div>
    <div class="row">
      <button class="btn quick" data-quick disabled><i data-quickdot></i><span>QUICK COLOR FROM LOGO</span></button>
      <button class="btn" data-logoreset>DEFAULT LOGO</button>
    </div>
    <div class="label">TIMEOUTS</div>
    <div class="row lamps">
      ${[0, 1, 2].map((i) => `<button class="lamp" data-i="${i}" aria-label="timeout ${i + 1}"></button>`).join('')}
    </div>`;
  $(`#${team}Slot`).replaceWith(sec);

  let minus = false;
  const pts = $$('[data-pts]', sec), minusBtn = $('[data-minus]', sec);
  const label = () => pts.forEach((b) => (b.textContent = (minus ? '−' : '+') + b.dataset.pts));
  pts.forEach((b) => b.addEventListener('click', () => send('addScore', team, +b.dataset.pts * (minus ? -1 : 1))));
  minusBtn.addEventListener('click', () => { minus = !minus; minusBtn.classList.toggle('on', minus); label(); });
  $$('[data-f]', sec).forEach((inp) => onCommit(inp, (v) => send('setField', team, inp.dataset.f, v)));
  // hex color: typed, or picked with the swatch
  const hex = $('[data-hex]', sec), pick = $('[data-pick]', sec);
  const normHex = (v) => { v = v.trim().replace(/^#?/, '#'); return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : null; };
  onCommit(hex, (v) => { const h = normHex(v); if (h) send('setTeamColor', team, h); else if (snap) hex.value = snap[team].color || ''; });
  // 'input' fires while you drag inside the picker, so the bug changes live. The panel's own refresh
  // must not overwrite the picker while it is open (that was undoing every pick), so remember the last pick.
  pick.addEventListener('input', () => { pick.lastInput = Date.now(); send('setTeamColor', team, pick.value); });
  pick.addEventListener('change', () => { pick.lastInput = Date.now(); send('setTeamColor', team, pick.value); });
  // logo: drop an image file (or click to choose). It is shrunk to 1600px max and sent as a data URL.
  const drop = $('[data-drop]', sec), file = $('[data-file]', sec), dropText = $('[data-droptext]', sec);
  const quickBtn = $('[data-quick]', sec), quickDot = $('[data-quickdot]', sec);
  let quick = null;
  quickBtn.addEventListener('click', () => { if (quick) send('setTeamColor', team, quick); });
  const DROP_HTML = 'DROP LOGO FILE HERE<br><small>or click to choose</small>';
  const loadLogo = (f) => {
    if (!f || !/^image\//.test(f.type)) { dropText.textContent = 'THAT IS NOT AN IMAGE'; return; }
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      send('setTeamLogo', team, c.toDataURL('image/png'));
      quick = dominantColor(img);                       // remembered for the QUICK COLOR button
      quickBtn.disabled = !quick;
      quickDot.style.background = quick || 'transparent';
      quickBtn.title = quick ? `use ${quick}` : 'no usable color found in this logo';
      URL.revokeObjectURL(url);
      dropText.textContent = f.name.toUpperCase().slice(0, 28);
    };
    img.onerror = () => { URL.revokeObjectURL(url); dropText.textContent = 'COULD NOT READ THAT FILE'; };
    img.src = url;
  };
  drop.addEventListener('click', () => file.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  file.addEventListener('change', () => { loadLogo(file.files[0]); file.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => loadLogo(e.dataTransfer.files[0]));
  $('[data-logoreset]', sec).addEventListener('click', () => { send('setTeamLogo', team, ''); send('resetTeamColor', team); dropText.innerHTML = DROP_HTML; quick = null; quickBtn.disabled = true; quickDot.style.background = 'transparent'; });
  $$('.lamp', sec).forEach((l) => l.addEventListener('click', () => {
    const k = +l.dataset.i, have = snap ? snap[team].timeouts : 3;
    send('setTimeouts', team, have === k + 1 ? k : k + 1);   // click the last lit lamp to turn it off
  }));
  return sec;
}
const teamEls = { away: buildTeam('away', 'AWAY'), home: buildTeam('home', 'HOME') };

// ---- Plain buttons with data-cmd ----
$$('[data-cmd]').forEach((b) => b.addEventListener('click', () => {
  send(b.dataset.cmd, ...(b.dataset.args ? JSON.parse(b.dataset.args) : []));
}));

// game clock
const timeIn = $('#timeIn');
const sendTime = () => { if (timeIn.value.trim()) send('setTime', timeIn.value.trim()); timeIn.value = ''; timeIn.blur(); };
$('#timeSet').addEventListener('click', sendTime);
timeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendTime(); });

// down & distance
$$('[data-side]').forEach((b) => b.addEventListener('click', () => {
  const side = b.dataset.side;
  if (snap && snap.popup === side) return;                 // already there
  send(side === 'off' ? 'setPopup' : 'togglePopup', side);
}));
const distIn = $('#distIn');
onCommit(distIn, (v) => { if (v.trim()) send('setDistance', v.trim()); });
$('#goalBtn').addEventListener('click', () => send('setDistance', 'GOAL'));

const flagIn = $('#flagIn');
const flagText = () => flagIn.value.trim() || 'FLAG';
$('#flagBtn').addEventListener('click', () => {
  const up = snap && (snap.flag.away || snap.flag.home);
  send(up ? 'clearFlag' : 'setFlag', ...(up ? [] : [flagText()]));
});
flagIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { send('setFlag', flagText()); flagIn.blur(); } });
$('#redBtn').addEventListener('click', () => send('toggleRedZone'));

// message in the box
const msgIn = $('#msgIn');
const msg = (team) => { const t = msgIn.value.trim(); if (t) send('showBanner', team, t.toUpperCase()); };
$('#msgAway').addEventListener('click', () => msg('away'));
$('#msgHome').addEventListener('click', () => msg('home'));

// press-and-hold to erase the game
const hold = $('#newGame');
let holdTimer = null;
const cancelHold = () => { clearTimeout(holdTimer); holdTimer = null; hold.classList.remove('holding'); };
hold.addEventListener('pointerdown', () => {
  hold.classList.add('holding');
  holdTimer = setTimeout(() => { cancelHold(); send('newGame'); }, 1500);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => hold.addEventListener(ev, cancelHold));

// ---- Show the bug's state ----
function render() {
  const s = snap;
  setColor('away', s.away.color); setColor('home', s.home.color); setColor('center', s.center.color);

  // game clock
  const clock = $('#clock');
  setText(clock, s.clock);
  clock.classList.toggle('red', s.clock === '0.0' || s.clock === '0:00');
  const run = $('#clockRun');
  setText(run, s.clockRunning ? 'STOP' : 'START');
  run.classList.toggle('on', s.clockRunning);
  quarterKnob.show(s.quarter);

  // teams
  for (const t of ['away', 'home']) {
    const el = teamEls[t], d = s[t];
    setText($('[data-bind="score"]', el), d.score);
    setField($('[data-f="abbr"]', el), d.abbr);
    setField($('[data-f="record"]', el), d.record);
    setField($('[data-f="score"]', el), d.score);
    if (d.color) {
      setField($('[data-hex]', el), d.color.toUpperCase());
      const pk = $('[data-pick]', el);
      const picking = document.activeElement === pk || Date.now() - (pk.lastInput || 0) < 1500;
      if (!picking && /^#[0-9a-f]{6}$/i.test(d.color)) pk.value = d.color;
    }
    $$('.lamp', el).forEach((l, i) => l.classList.toggle('on', i < d.timeouts));
  }

  // down & distance
  downKnob.show(s.down);
  $$('[data-side]').forEach((b) => b.classList.toggle('on', b.dataset.side === s.popup));
  setField(distIn, s.distance);
  $('#goalBtn').classList.toggle('on', s.distance === 'GOAL');
  const flagUp = !!(s.flag.away || s.flag.home);
  $('#flagBtn').classList.toggle('on', flagUp);
  $('#redBtn').classList.toggle('on', s.redzone);
  const play = $('#play');
  setText(play, ':' + String(Math.max(0, s.playClock)).padStart(2, '0'));
  play.classList.toggle('red', s.playClock < 10);
  const prun = $('#playRun');
  setText(prun, s.playRunning ? 'STOP' : 'START');
  prun.classList.toggle('on', s.playRunning);

  // broadcast
  const air = !s.hidden;
  $('#ledAir').classList.toggle('on', air);
  $('#ledAir').classList.add('red');
  const bug = $('#bugBtn');
  setText(bug, air ? 'ON AIR  (CLICK TO HIDE)' : 'OFF AIR  (CLICK TO SHOW)');
  bug.classList.toggle('on', air);
}

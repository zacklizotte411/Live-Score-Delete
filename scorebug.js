// ============================================================
//  EDIT THESE VALUES, then save and refresh the page
// ============================================================
let awayCity   = 'JAC';    // team abbreviation
let homeCity   = 'LAC';
let awayScore  = 0;
let homeScore  = 0;
let awayRecord = '0-0';
let homeRecord = '0-0';
let time       = '15:00';  // starting clock: 'mm:ss' like '10:49', or seconds like 649
let quarter    = 1;        // 1-4, 5 = OT, or text like 'HALF' / 'FINAL'
let awayTimeouts = 3;      // 0-3
let homeTimeouts = 3;
let awayColor   = '#002244';  // primary colors: every box on that side uses it
let homeColor   = '#0080C6';
let centerColor = '#232332';  // time / quarter box
let awayLogo    = 'away-logo.png';         // logo image file, e.g. 'jac.png' (blank = empty box)
let homeLogo    = 'home-logo.png';         // e.g. 'lac.png'
let awayLogoX = 0;         // logo position nudge (drag the logos on the page, press G to copy these)
let awayLogoY = 0;
let homeLogoX = 0;
let homeLogoY = 0;
let down       = 1;        // 1-4
let distance   = 10;       // yards to go, or 'GOAL'
let playClock  = 40;       // play clock start (seconds)
let popup      = 'off';    // down & distance box: 'away', 'home' or 'off'
let startVisible = true;   // false = the whole bug starts slid out of view (press V to bring it in)
let autoHalfFinal = true;  // when the clock hits 0:00 at the end of the 2nd quarter show HALF, at the end of the 4th / OT show FINAL
let autoSave   = true;     // remember the game across refreshes (Backspace = new game wipes it). false = always start from the values above
// ============================================================
//  KEYBOARD CONTROLS (hold Shift to undo / subtract / reverse)
//    Game clock
//      Space   start / stop        T  type in an exact time (mm:ss)
//      R       reset to 15:00      Q  next quarter (resets clock; Shift+Q = previous)
//    Score
//      Away:   A +6   S +3   D +2   F +1
//      Home:   J +6   K +3   L +2   ; +1
//      (+6 also shows TOUCHDOWN in that team's box for 4 seconds)
//      P       type in exact scores (away, then home)
//    Timeouts: 1 = away uses one, 2 = home uses one (Shift gives one back)
//    Text pop-ups (away, then home): C city abbreviations, W records
//    Down & distance box
//      B       show / hide the box on the away side
//      H       show / hide the box on the home side
//              (turning it on, or moving it to the other side, resets to 1ST & 10)
//      N       next down (Shift+N = previous)
//      Y       type in the yardage (a number, or GOAL)
//      Enter   start / stop the play clock
//      Z       reset the play clock to 40 (Shift+Z = 25)
//    X         flag message on / off in the box (turns it yellow). Shift+X = type your own text
//    E         red zone on / off (turns the box red; also automatic when the yardage is GOAL)
//              (turning the box on or moving it to the other side clears both)
//    V         slide the whole bug in / out of view
//    Auto HALF / FINAL: 3 seconds after the clock runs out at the end of Q2 the quarter box
//              shows HALF; after Q4 (if the score is not tied) or OT it shows FINAL.
//              Q moves on from HALF to the 3rd quarter. (Tied after Q4: press Q for OT.)
//    Control panel: open panel.html next to this page (same browser) for on-screen buttons
//    Backspace NEW GAME: erases the saved game and resets everything to the values above
//    (the game is saved automatically and restored when the page reloads)
//    Logos: drag with the mouse to move, double-click to reset,
//           G shows the positions to copy into the variables above
// ============================================================

/* Scorebug controller.
 *
 *   const bug = new Scorebug(document.getElementById('scorebug'));
 *   bug.update({
 *     quarter: 1,                 // 1-4, 5 = OT, or any string ("HALF", "FINAL")
 *     clock: '10:49',             // string, or seconds remaining (649)
 *     away: { abbr:'JAC', score:14, record:'10-3', timeouts:3, logo:'jac.png', color:'#002244' },
 *     home: { ... },
 *     center: { color:'#232332' }
 *   });
 *
 * update() merges, so you can send only what changed.
 */
class Scorebug {
  constructor(root, { stageWidth = 4800, stageHeight = 1200, topPad = 200, autoScale = true } = {}) {
    this.root = root;
    this.lastScore = {};     // remembers scores so a rise can trigger the pop animation
    this.topPad = topPad;   // room above the main bug for the down & distance box
    this.stage = { w: stageWidth, h: stageHeight };
    this.state = {
      quarter: 1, clock: '15:00',
      away: { abbr: '', score: 0, record: '', timeouts: 3, logo: '' },
      home: { abbr: '', score: 0, record: '', timeouts: 3, logo: '' },
      center: {},
      down: 1, distance: 10, playClock: 40, popup: 'off',
      banner: { away: '', home: '' },   // e.g. 'TOUCHDOWN', shown in that team's box
      flag:   { away: '', home: '' },   // e.g. 'FLAG': stays up (yellow box) until cleared
      redzone: false,                   // red box
    };
    if (autoScale) {
      this.fitToWindow();
      addEventListener('resize', () => this.fitToWindow());
    }
    // re-fit text once the web font has loaded
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.render());
  }

  update(patch = {}) {
    const s = this.state;
    for (const k of ['quarter', 'clock', 'down', 'distance', 'playClock', 'popup', 'redzone']) if (k in patch) s[k] = patch[k];
    for (const t of ['away', 'home', 'center', 'banner', 'flag']) if (patch[t]) Object.assign(s[t], patch[t]);
    this.render();
  }

  setLogo(team, url) { this.update({ [team]: { logo: url } }); }

  fitToWindow() {
    const k = Math.min(innerWidth / this.stage.w, innerHeight / this.stage.h);
    const x = (innerWidth  - this.stage.w * k) / 2;
    const y = (innerHeight - this.stage.h * k) / 2;
    this.root.style.transform = `translate(${x}px, ${y + this.topPad * k}px) scale(${k})`;
  }

  // '#rgb' / '#rrggbb' -> [r, g, b], or null if it isn't a valid hex color
  static parseHex(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return null;
    let h = m[1];
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }

  // sets --<name>-light (+25 R,G,B), --<name>-main, --<name>-dark (-25 R,G,B)
  setColor(name, hex) {
    const rgb = Scorebug.parseHex(hex);
    if (!rgb) return;
    const css = (d) => `rgb(${rgb.map((v) => Math.min(255, Math.max(0, v + d))).join(',')})`;
    this.root.style.setProperty(`--${name}-light`, css(25));
    this.root.style.setProperty(`--${name}-main`,  css(0));
    this.root.style.setProperty(`--${name}-dark`,  css(-25));
  }

  static quarterLabel(q) {
    if (typeof q === 'string') return q.toUpperCase();
    return { 1: '1ST', 2: '2ND', 3: '3RD', 4: '4TH' }[q] || 'OT';
  }

  static downLabel(d) {
    return { num: d, suf: { 1: 'ST', 2: 'ND', 3: 'RD', 4: 'TH' }[d] || 'TH' };
  }

  static playClockLabel(c) {
    if (typeof c === 'string') return c;
    return ':' + String(Math.max(0, Math.floor(c))).padStart(2, '0');
  }

  static clockLabel(c) {
    if (typeof c === 'string') return c;
    const s = Math.max(0, Math.floor(c));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  render() {
    const s = this.state, $ = (f) => this.root.querySelector(`[data-field="${f}"]`);
    const q = $('quarter');
    q.textContent = '';
    for (const ch of Scorebug.quarterLabel(s.quarter)) {   // digits big, letters small
      const span = document.createElement('span');
      if (/\d/.test(ch)) span.className = 'num';
      span.textContent = ch;
      q.appendChild(span);
    }
    const clockLabel = Scorebug.clockLabel(s.clock);
    $('clock').textContent = clockLabel;
    $('clock').classList.toggle('zero', clockLabel === '0.0' || clockLabel === '0:00');   // red + flash
    for (const t of ['away', 'home', 'center']) if (s[t].color) this.setColor(t, s[t].color);

    for (const t of ['away', 'home']) {
      const d = s[t];
      $(`${t}.abbr`).textContent = d.abbr;
      const sc = $(`${t}.score`), prev = this.lastScore[t];
      sc.textContent = d.score;
      if (prev !== undefined && d.score > prev) {           // points added: pop + flash
        sc.classList.remove('pop'); void sc.offsetWidth; sc.classList.add('pop');
      }
      this.lastScore[t] = d.score;
      $(`${t}.record`).textContent = d.record;

      const logo = $(`${t}.logo`), img = logo.querySelector('img');
      if (d.logo) { img.src = d.logo; logo.classList.add('has-logo'); }
      else { img.removeAttribute('src'); logo.classList.remove('has-logo'); }

      const team = this.root.querySelector(`.team.${t}`);
      team.querySelectorAll('.timeouts i').forEach((bar, i) => {
        // bars drain from the center outward: away loses from the left, home from the right
        const idx = t === 'away' ? 2 - i : i;
        bar.classList.toggle('used', idx >= d.timeouts);
      });
    }
    this.renderPopup();
    this.fitText();
  }

  // down & distance box: "1ST & 10   :40" (ST/ND/RD/TH smaller, play clock red under :10).
  // Text priority: banner (TOUCHDOWN, a few seconds) > flag message (stays up) > down & distance.
  // Color: yellow while a flag message shows, red in the red zone, otherwise the team color.
  renderPopup() {
    const s = this.state, dn = Scorebug.downLabel(s.down);
    const red = s.redzone || s.distance === 'GOAL';
    for (const t of ['away', 'home']) {
      const box = this.root.querySelector(`.popup.${t}`);
      const banner = s.banner[t], flag = s.flag[t];
      const active = !!banner || !!flag || s.popup === t;
      box.classList.toggle('show', active);
      box.classList.toggle('banner', !!banner);
      if (!active) continue;                        // leave the text and color alone while it slides away
      box.classList.toggle('flag', !banner && !!flag);
      box.classList.toggle('redzone', !banner && !flag && red);

      const text = box.querySelector('.popup-text');
      text.textContent = '';
      const msg = banner || flag;
      if (msg) {
        const span = document.createElement('span');
        span.setAttribute('data-fit', '');          // shrinks long messages to fit the box
        span.textContent = msg;
        text.appendChild(span);
        continue;
      }

      text.append(String(dn.num));
      const suf = document.createElement('span');
      suf.className = 'suf';
      suf.textContent = dn.suf;
      text.appendChild(suf);
      text.append(` & ${s.distance}   `);
      const pc = document.createElement('span');
      pc.textContent = Scorebug.playClockLabel(s.playClock);
      if (typeof s.playClock === 'number' && s.playClock < 10) pc.className = 'low';
      text.appendChild(pc);
    }
  }

  // shrink any [data-fit] text that would overflow its container
  fitText() {
    this.root.querySelectorAll('[data-fit]').forEach((el) => {
      el.style.transform = '';
      const max = el.parentElement.clientWidth - 80;
      const w = el.offsetWidth;
      if (w > max && max > 0) el.style.transform = `scale(${max / w})`;
    });
  }
}

// ---- Start the scorebug using the values at the top of this file ----
const bug = new Scorebug(document.getElementById('scorebug'));

// ---- Saved game: restore the last session (before anything is drawn) ----
const SAVE_KEY = 'scorebug-save-v1';
let saved = null;
const LOGO_KEY = 'scorebug-logos-v1';          // logos dropped in from the panel (kept apart: they can be large)
const defaultLogo = { away: awayLogo, home: homeLogo };
const defaultColor = { away: awayColor, home: homeColor };   // the values at the top of this file
if (autoSave) { try { saved = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {} }
if (saved && typeof saved === 'object') {
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const str = (v, d) => (typeof v === 'string' ? v : d);
  for (const [t, key] of [['away', 'Away'], ['home', 'Home']]) {
    const o = saved[t] || {};
    if (t === 'away') { awayCity = str(o.abbr, awayCity); awayScore = num(o.score, awayScore); awayRecord = str(o.record, awayRecord); awayTimeouts = num(o.timeouts, awayTimeouts); }
    else              { homeCity = str(o.abbr, homeCity); homeScore = num(o.score, homeScore); homeRecord = str(o.record, homeRecord); homeTimeouts = num(o.timeouts, homeTimeouts); }
  }
  for (const t of ['away', 'home']) {                       // colors typed in on the panel
    const c = saved[t] && saved[t].color;
    if (typeof c === 'string' && Scorebug.parseHex(c)) { if (t === 'away') awayColor = c; else homeColor = c; }
  }
  quarter  = (typeof saved.quarter === 'string' || typeof saved.quarter === 'number') ? saved.quarter : quarter;
  down     = num(saved.down, down);
  distance = (typeof saved.distance === 'number' || saved.distance === 'GOAL') ? saved.distance : distance;
  popup    = ['away', 'home', 'off'].includes(saved.popup) ? saved.popup : popup;
  if (saved.logos) {
    awayLogoX = num(saved.logos.away && saved.logos.away.x, awayLogoX); awayLogoY = num(saved.logos.away && saved.logos.away.y, awayLogoY);
    homeLogoX = num(saved.logos.home && saved.logos.home.x, homeLogoX); homeLogoY = num(saved.logos.home && saved.logos.home.y, homeLogoY);
  }
  if (typeof saved.hidden === 'boolean') startVisible = !saved.hidden;
}

if (autoSave) {
  try {
    const l = JSON.parse(localStorage.getItem(LOGO_KEY)) || {};
    if (typeof l.away === 'string' && l.away.startsWith('data:image/')) awayLogo = l.away;
    if (typeof l.home === 'string' && l.home.startsWith('data:image/')) homeLogo = l.home;
  } catch (e) {}
}

const FULL_QUARTER = 15 * 60;   // reset time
const OT_LENGTH    = 10 * 60;

// "10:49" -> 649, 649 -> 649, anything else -> null
function parseTime(v) {
  if (typeof v === 'number' && isFinite(v) && v >= 0) return Math.floor(v);
  const m = /^\s*(\d{1,2}):([0-5]\d)\s*$/.exec(String(v));
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}

const game = {
  remaining: (saved && typeof saved.time === 'number' && saved.time >= 0 ? saved.time : null) ?? parseTime(time) ?? FULL_QUARTER,   // seconds left (can be fractional)
  running: false,
  lastTick: 0,
  shown: null,
};
bug.update({
  quarter, down, distance, popup,
  clock: clockText(game.remaining),
  playClock: saved && typeof saved.playClock === 'number' ? Math.ceil(saved.playClock) : playClock,
  redzone: !!(saved && saved.redzone),
  flag: { away: (saved && saved.flag && saved.flag.away) || '', home: (saved && saved.flag && saved.flag.home) || '' },
  center: { color: centerColor },
  away: { abbr: awayCity, score: awayScore, record: awayRecord, timeouts: awayTimeouts, color: awayColor, logo: awayLogo },
  home: { abbr: homeCity, score: homeScore, record: homeRecord, timeouts: homeTimeouts, color: homeColor, logo: homeLogo },
});

// 1:00 and up -> "m:ss" (rounded up); under 1:00 -> seconds with tenths, e.g. "42.7"
function clockText(r) {
  const tenths = Math.ceil(r * 10 - 1e-6) / 10;
  if (tenths >= 60) {
    const s = Math.ceil(r - 1e-6);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  return tenths.toFixed(1);
}
function showClock() {
  const txt = clockText(game.remaining);
  if (txt !== game.shown) { game.shown = txt; bug.update({ clock: txt }); }
}

setInterval(() => {
  if (!game.running) return;
  const now = Date.now();
  game.remaining = Math.max(0, game.remaining - (now - game.lastTick) / 1000);
  game.lastTick = now;
  if (game.remaining === 0 && game.running) { game.running = false; scheduleQuarterEnd(); }   // stop at 0:00
  showClock();
}, 50);

// ---- Play clock + down & distance ----
const play = { remaining: saved && typeof saved.playClock === 'number' ? saved.playClock : playClock, running: false, lastTick: 0, shown: null };
function showPlay() {
  const s = Math.ceil(play.remaining);
  if (s !== play.shown) { play.shown = s; bug.update({ playClock: s }); }
}
setInterval(() => {
  if (!play.running) return;
  const now = Date.now();
  play.remaining = Math.max(0, play.remaining - (now - play.lastTick) / 1000);
  play.lastTick = now;
  if (play.remaining === 0) play.running = false;   // stop at :00
  showPlay();
}, 100);

bug.startPlayClock  = () => { if (play.remaining > 0) { play.running = true; play.lastTick = Date.now(); } };
bug.stopPlayClock   = () => { play.running = false; };
bug.togglePlayClock = () => (play.running ? bug.stopPlayClock() : bug.startPlayClock());
bug.resetPlayClock  = (sec = 40) => { play.running = false; play.remaining = sec; play.shown = null; showPlay(); };

bug.changeDown = (dir) => bug.update({ down: ((bug.state.down - 1 + dir + 4) % 4) + 1 });   // 1-4, wraps around
bug.setDistance = (v) => {                       // bug.setDistance(10) or bug.setDistance('GOAL')
  const t = String(v).trim();
  if (/^\d{1,2}$/.test(t) && +t > 0) bug.update({ distance: +t });
  else if (/^goal$/i.test(t)) bug.update({ distance: 'GOAL' });
  else return false;
  return true;
};
bug.setPopup = (side) => { if (side !== 'off') lastSide = side; bug.update({ popup: side }); };          // 'away', 'home' or 'off'
bug.togglePopup = (side) => {                                  // side: 'away' or 'home'
  if (bug.state.popup === side) return bug.setPopup('off');   // already there: hide it
  lastSide = side;
  bug.update({ popup: side, down: 1, distance: 10, redzone: false, flag: { away: '', home: '' } });   // newly shown / switched sides: 1ST & 10
};

// ---- Clock controls (also usable from the console) ----
bug.startClock  = () => { if (game.remaining > 0) { game.running = true; game.lastTick = Date.now(); } };
bug.stopClock   = () => { game.running = false; };
bug.toggleClock = () => (game.running ? bug.stopClock() : bug.startClock());
bug.setTime = (v) => {                       // bug.setTime('10:49') or bug.setTime(649)
  const s = parseTime(v);
  if (s === null) return false;
  game.remaining = s; game.shown = null; showClock();
  return true;
};
bug.resetTime = () => { bug.stopClock(); bug.setTime(FULL_QUARTER); };

bug.addScore = (team, pts) => {
  const next = Math.max(0, bug.state[team].score + pts);
  bug.update({ [team]: { score: next } });
  if (pts === 6) bug.showBanner(team, 'TOUCHDOWN');           // touchdowns only (not field goals)
};

// ---- Banner in a team's down & distance box ----
const BANNER_MS = 4000;
const bannerTimers = {};
bug.showBanner = (team, text, ms = BANNER_MS) => {
  clearTimeout(bannerTimers[team]);
  bug.update({ banner: { [team]: text } });
  bannerTimers[team] = setTimeout(() => bug.update({ banner: { [team]: '' } }), ms);
};

// ---- Flag message (yellow box) and red zone (red box) ----
// The flag shows on the side the box is on (or the last side used if the box is off).
let lastSide = popup === 'home' ? 'home' : 'away';
bug.setFlag = (text = 'FLAG') => {
  const side = bug.state.popup !== 'off' ? bug.state.popup : lastSide;
  lastSide = side;
  bug.update({ flag: { away: '', home: '', [side]: String(text).toUpperCase().slice(0, 30) } });
};
bug.clearFlag  = () => bug.update({ flag: { away: '', home: '' } });
bug.toggleFlag = () => (bug.state.flag.away || bug.state.flag.home ? bug.clearFlag() : bug.setFlag());
bug.setRedZone    = (on) => bug.update({ redzone: !!on });
bug.toggleRedZone = () => bug.setRedZone(!bug.state.redzone);

// ---- Slide the whole bug in / out ----
if (!startVisible) bug.root.classList.add('hidden');
bug.showBug   = () => bug.root.classList.remove('hidden');
bug.hideBug   = () => bug.root.classList.add('hidden');
bug.toggleBug = () => bug.root.classList.toggle('hidden');
bug.addTimeouts = (team, n) => {
  const next = Math.min(3, Math.max(0, bug.state[team].timeouts + n));
  bug.update({ [team]: { timeouts: next } });
};
// Quarter: 1-4, 5 = OT, or text ('HALF', 'FINAL'). Moving to a numbered quarter resets the clock.
bug.setQuarter = (q) => {
  bug.stopClock();
  clearTimeout(endTimer);
  bug.update({ quarter: q });
  if (typeof q === 'number') bug.setTime(q === 5 ? OT_LENGTH : FULL_QUARTER);
  else bug.setTime(0);                                  // HALF / FINAL: clock at zero
};
bug.changeQuarter = (dir) => {
  const q = bug.state.quarter;
  if (q === 'HALF') {                                   // forward = 3rd quarter, back = 2nd quarter at 0:00
    if (dir > 0) bug.setQuarter(3); else { bug.setQuarter(2); bug.setTime(0); }
    return;
  }
  if (q === 'FINAL') {                                  // back = undo FINAL
    if (dir < 0) { bug.setQuarter(game.lastQuarter || 4); bug.setTime(0); }
    return;
  }
  if (typeof q !== 'number') return;
  const next = Math.min(5, Math.max(1, q + dir));
  if (next === q) return;
  bug.setQuarter(next);
};

// ---- Auto HALF / FINAL ----
// A few seconds after the clock runs out (so the red 0.0 flash is seen), swap the quarter box.
const END_DELAY = 3000;
let endTimer;
function scheduleQuarterEnd() {
  if (!autoHalfFinal) return;
  const q = bug.state.quarter;
  if (q !== 2 && q !== 4 && q !== 5) return;
  clearTimeout(endTimer);
  endTimer = setTimeout(() => {
    if (game.remaining !== 0 || game.running || bug.state.quarter !== q) return;   // something changed: do nothing
    const tied = bug.state.away.score === bug.state.home.score;
    if (q === 2) { game.lastQuarter = 2; bug.update({ quarter: 'HALF' }); }
    else if (q === 5 || !tied) { game.lastQuarter = q; bug.update({ quarter: 'FINAL' }); }
  }, END_DELAY);
}

// ---- Setters used by the control panel (also fine from the console) ----
bug.setField = (team, field, value) => {            // bug.setField('away', 'abbr' | 'record' | 'score', value)
  if (team !== 'away' && team !== 'home') return false;
  let v = String(value).trim();
  if (field === 'abbr') v = v.toUpperCase().slice(0, 4);
  else if (field === 'record') v = v.slice(0, 8);
  else if (field === 'score') { if (!/^\d{1,3}$/.test(v)) return false; v = +v; }
  else return false;
  if (v === '') return false;
  bug.update({ [team]: { [field]: v } });
  return true;
};
bug.setTimeouts = (team, n) => bug.update({ [team]: { timeouts: Math.min(3, Math.max(0, Math.round(+n) || 0)) } });
bug.setTeamColor = (team, hex) => {                 // bug.setTeamColor('away', '#002244')
  let h = String(hex).trim();
  if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(h)) h = '#' + h;
  if ((team !== 'away' && team !== 'home') || !Scorebug.parseHex(h)) return false;
  bug.update({ [team]: { color: h } });
  return true;
};
bug.resetTeamColor = (team) => bug.setTeamColor(team, defaultColor[team]);   // back to the color variable
// url = image URL / data URL; '' puts the logo file from the variables back
bug.setTeamLogo = (team, url) => {
  if (team !== 'away' && team !== 'home') return false;
  const dropped = typeof url === 'string' && url.startsWith('data:image/');
  bug.setLogo(team, dropped ? url : defaultLogo[team]);
  if (autoSave) {
    try {
      const l = JSON.parse(localStorage.getItem(LOGO_KEY)) || {};
      if (dropped) l[team] = url; else l[team] = null;
      localStorage.setItem(LOGO_KEY, JSON.stringify(l));
    } catch (e) {}
  }
  return true;
};
bug.setDown = (n) => { if (n >= 1 && n <= 4) bug.update({ down: Math.round(n) }); };

// ---- Pop-up editing: asks for the away value, then the home value ----
// parse(text) returns the cleaned value, or null/'' to leave that team unchanged.
function editBoth(label, field, parse) {
  const wasRunning = game.running;
  bug.stopClock();                                  // don't lose clock time while a pop-up is open
  for (const t of ['away', 'home']) {
    const v = prompt(`Enter the ${t} ${label}`, bug.state[t][field]);
    if (v === null) break;                          // Cancel stops editing
    const value = parse(v.trim());
    if (value === null || value === '') continue;
    bug.update({ [t]: { [field]: value } });
  }
  if (wasRunning) bug.startClock();
}

// ---- Logo dragging ----
const logoPos = { away: { x: awayLogoX, y: awayLogoY }, home: { x: homeLogoX, y: homeLogoY } };
const logoText = () =>
  `let awayLogoX = ${logoPos.away.x};\nlet awayLogoY = ${logoPos.away.y};\n` +
  `let homeLogoX = ${logoPos.home.x};\nlet homeLogoY = ${logoPos.home.y};`;

for (const t of ['away', 'home']) {
  const el = bug.root.querySelector(`.logo.${t}`);
  const place = () => { el.style.transform = `translate(${logoPos[t].x}px, ${logoPos[t].y}px)`; };
  place();

  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    const k = bug.root.getBoundingClientRect().width / 4800;      // page scale -> stage units
    const start = { x: e.clientX, y: e.clientY, ox: logoPos[t].x, oy: logoPos[t].y };
    el.classList.add('dragging');
    el.onpointermove = (ev) => {
      logoPos[t].x = Math.round(start.ox + (ev.clientX - start.x) / k);
      logoPos[t].y = Math.round(start.oy + (ev.clientY - start.y) / k);
      place();
    };
    el.onpointerup = el.onpointercancel = () => {
      el.onpointermove = el.onpointerup = el.onpointercancel = null;
      el.classList.remove('dragging');
      console.log(logoText());
    };
  });
  el.addEventListener('dblclick', () => { logoPos[t].x = logoPos[t].y = 0; place(); console.log(logoText()); });
}

// ---- Saving the game ----
// Saved twice a second (and when the page closes). A running clock comes back stopped.
let skipSave = false;
function saveGame() {
  if (!autoSave || skipSave) return;
  const s = bug.state;
  const side = (t) => ({ abbr: s[t].abbr, score: s[t].score, record: s[t].record, timeouts: s[t].timeouts, color: s[t].color });
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      away: side('away'), home: side('home'),
      quarter: s.quarter, time: game.remaining,
      down: s.down, distance: s.distance, popup: s.popup,
      playClock: play.remaining, redzone: s.redzone, flag: s.flag,
      logos: logoPos, hidden: bug.root.classList.contains('hidden'),
    }));
  } catch (e) {}
}
setInterval(saveGame, 500);
addEventListener('beforeunload', saveGame);

// Wipes the saved game and reloads with the values at the top of this file.
bug.newGame = () => {
  skipSave = true;
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(LOGO_KEY); } catch (e) {}
  location.reload();
};

// ---- Keyboard ----
const SCORE_KEYS = {
  KeyA: ['away', 6], KeyS: ['away', 3], KeyD: ['away', 2], KeyF: ['away', 1],
  KeyJ: ['home', 6], KeyK: ['home', 3], KeyL: ['home', 2], Semicolon: ['home', 1],
};
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const sign = e.shiftKey ? -1 : 1;

  if (e.code === 'Space') { e.preventDefault(); bug.toggleClock(); }
  else if (e.code === 'KeyR') bug.resetTime();
  else if (e.code === 'KeyT') {
    bug.stopClock();
    const v = prompt('Enter the exact time (mm:ss), e.g. 10:49', Scorebug.clockLabel(Math.ceil(game.remaining)));
    if (v !== null && !bug.setTime(v)) alert('Please use the format mm:ss, e.g. 10:49');
  }
  else if (e.code === 'KeyC') editBoth('city abbreviation', 'abbr', (v) => v.toUpperCase().slice(0, 4));
  else if (e.code === 'KeyP') editBoth('score', 'score', (v) => (/^\d{1,3}$/.test(v) ? +v : null));
  else if (e.code === 'KeyW') editBoth('record (e.g. 10-3)', 'record', (v) => v.slice(0, 8));
  else if (e.code === 'KeyG') prompt('Copy these lines over the logo position variables at the top of scorebug.js:', logoText().replace(/\n/g, ' '));
  else if (e.code === 'KeyV') bug.toggleBug();
  else if (e.code === 'KeyX') {
    if (!e.shiftKey) bug.toggleFlag();
    else {
      const v = prompt('Flag message (shown in the yellow box)', 'FLAG');
      if (v !== null && v.trim()) bug.setFlag(v.trim());
    }
  }
  else if (e.code === 'KeyE') bug.toggleRedZone();
  else if (e.code === 'Backspace') {
    e.preventDefault();
    if (confirm('Start a NEW GAME? This erases the saved game and resets everything.')) bug.newGame();
  }
  else if (e.code === 'KeyB') bug.togglePopup('away');
  else if (e.code === 'KeyH') bug.togglePopup('home');
  else if (e.code === 'KeyN') bug.changeDown(sign);
  else if (e.code === 'KeyY') {
    const v = prompt('Enter the yards to go (a number, or GOAL)', bug.state.distance);
    if (v !== null && !bug.setDistance(v)) alert('Please enter a number from 1 to 99, or GOAL');
  }
  else if (e.code === 'Enter') bug.togglePlayClock();
  else if (e.code === 'KeyZ') bug.resetPlayClock(e.shiftKey ? 25 : 40);
  else if (e.code === 'KeyQ') bug.changeQuarter(sign);
  else if (SCORE_KEYS[e.code]) { const [t, p] = SCORE_KEYS[e.code]; bug.addScore(t, p * sign); }
  else if (e.code === 'Digit1') bug.addTimeouts('away', -sign);   // Shift gives one back
  else if (e.code === 'Digit2') bug.addTimeouts('home', -sign);
});

// ---- Control panel link (panel.html) ----
// The panel sends commands over a BroadcastChannel; this page runs them and sends back its state.
// Both pages must be open in the same browser (or the same OBS) to see each other.
const LINK_CMDS = new Set([
  'toggleClock', 'startClock', 'stopClock', 'resetTime', 'setTime', 'setQuarter', 'changeQuarter',
  'addScore', 'setField', 'setTeamColor', 'resetTeamColor', 'setTeamLogo', 'addTimeouts', 'setTimeouts',
  'setPopup', 'togglePopup', 'setDown', 'changeDown', 'setDistance',
  'togglePlayClock', 'startPlayClock', 'stopPlayClock', 'resetPlayClock',
  'setFlag', 'clearFlag', 'toggleFlag', 'setRedZone', 'toggleRedZone',
  'showBanner', 'showBug', 'hideBug', 'toggleBug', 'newGame',
]);
const link = 'BroadcastChannel' in window ? new BroadcastChannel('scorebug-link') : null;

function snapshot() {
  const s = bug.state, side = (t) => ({ abbr: s[t].abbr, score: s[t].score, record: s[t].record, timeouts: s[t].timeouts, color: s[t].color });
  return {
    away: side('away'), home: side('home'), center: { color: s.center.color },
    quarter: s.quarter, clock: clockText(game.remaining), clockRunning: game.running,
    down: s.down, distance: s.distance, popup: s.popup,
    playClock: Math.ceil(play.remaining), playRunning: play.running,
    redzone: s.redzone, flag: { ...s.flag }, banner: { ...s.banner },
    hidden: bug.root.classList.contains('hidden'),
  };
}
if (link) {
  const sendSnapshot = () => link.postMessage({ snap: snapshot() });
  link.onmessage = (e) => {
    const d = e.data;
    if (d && typeof d.cmd === 'string') document.body.classList.add('linked');   // the panel is talking to us
    if (d && typeof d.cmd === 'string' && LINK_CMDS.has(d.cmd) && typeof bug[d.cmd] === 'function') {
      bug[d.cmd](...(Array.isArray(d.args) ? d.args : []));
    }
    sendSnapshot();                       // any message (even 'hello') gets the current state back
  };
  setInterval(sendSnapshot, 250);
}

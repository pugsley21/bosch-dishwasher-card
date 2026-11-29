/*
 * Bosch Dishwasher Card for Home Assistant
 * For Bosch/Siemens dishwashers using the official Home Connect integration.
 *
 * Usage (or just add it from the card picker and use the visual editor):
 *   type: custom:bosch-dishwasher-card
 *   image_style: auto   # auto | illustration | custom | none
 *   image: /local/other.png   # used when image_style is custom
 *   ... every entity is optional: anything left out is found automatically
 *   from the Home Connect integration (see FIELDS below)
 *
 * Picture: auto uses /config/www/my-dishwasher.png when that file exists,
 * otherwise the drawn dishwasher.
 * Programme: when the dishwasher is idle, tap the programme name to choose one
 * (sets the Selected program entity; it does not start a cycle).
 * Icons show a label on hover and can be tapped: child lock and power toggle,
 * stop/pause/resume press buttons, the rest open the entity's more-info.
 */
const FIELDS = [
  // key, label, domain, default entity suffix
  ['operation_state', 'Operation state', 'sensor', 'operation_state'],
  ['program', 'Active program', 'select', 'active_program'],
  ['selected_program', 'Selected program (used by the programme picker)', 'select', 'selected_program'],
  ['remote_control', 'Remote control (picker is disabled when off)', 'binary_sensor', 'remote_control'],
  ['progress', 'Program progress', 'sensor', 'program_progress'],
  ['finish_time', 'Program finish time', 'sensor', 'program_finish_time'],
  ['connectivity', 'Connectivity', 'binary_sensor', 'connectivity'],
  ['door', 'Door', 'sensor', 'door'],
  ['child_lock', 'Child lock', 'switch', 'child_lock'],
  ['salt', 'Salt nearly empty', 'sensor', 'salt_nearly_empty'],
  ['rinse_aid', 'Rinse aid nearly empty', 'sensor', 'rinse_aid_nearly_empty'],
  ['delay_start', 'Start in (delay)', 'number', 'start_in_relative'],
  ['silence', 'Silence on demand', 'switch', 'silence_on_demand'],
  ['extra_dry', 'Extra dry', 'switch', 'extra_dry'],
  ['hygiene', 'Hygiene', 'switch', 'hygiene'],
  ['power', 'Power switch', 'switch', 'power'],
  ['stop_program', 'Stop program button', 'button', 'stop_program'],
  ['pause_program', 'Pause program button (if your model has one)', 'button', 'pause_program'],
  ['resume_program', 'Resume program button (if your model has one)', 'button', 'resume_program'],
];
const DEF = {};
FIELDS.forEach(([key, , domain, suffix]) => { DEF[key] = [domain, suffix]; });

// Home Connect translation keys that differ from the default (the key is normally the suffix above)
const TKEY = { hygiene: ['hygiene_plus', 'hygiene'] };

// Default picture: your own file /config/www/my-dishwasher.png if it exists,
// otherwise the drawn illustration below
const DEFAULT_IMAGE = '/local/my-dishwasher.png';

// Seven segment digits drawn as SVG polygons
const SEGS = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg',
  5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g',
};
const DW = 18, DH = 34, T = 3.6, G = 1.4;
const L = T / 2, R = DW - T / 2, TOP = T / 2, MID = DH / 2, BOT = DH - T / 2;
const hbar = (cy, x1, x2) => {
  const h = T / 2;
  return `${x1},${cy} ${x1 + h},${cy - h} ${x2 - h},${cy - h} ${x2},${cy} ${x2 - h},${cy + h} ${x1 + h},${cy + h}`;
};
const vbar = (cx, y1, y2) => {
  const h = T / 2;
  return `${cx},${y1} ${cx + h},${y1 + h} ${cx + h},${y2 - h} ${cx},${y2} ${cx - h},${y2 - h} ${cx - h},${y1 + h}`;
};
const POLY = {
  a: hbar(TOP, L + G, R - G),
  b: vbar(R, TOP + G, MID - G),
  c: vbar(R, MID + G, BOT - G),
  d: hbar(BOT, L + G, R - G),
  e: vbar(L, MID + G, BOT - G),
  f: vbar(L, TOP + G, MID - G),
  g: hbar(MID, L + G, R - G),
};

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function timeSvg(text, on, off) {
  const [h, m] = (text || ' :  ').split(':');
  const chars = [h[0], m[0], m[1]];
  const xs = [0, 34, 57];
  const showColon = !!text && text !== '-:--';
  let ghost = '';
  let lit = '';
  chars.forEach((ch, i) => {
    for (const k of 'abcdefg') {
      ghost += `<polygon points="${POLY[k]}" transform="translate(${xs[i]} 0)"/>`;
    }
    for (const k of SEGS[ch] || '') {
      lit += `<polygon points="${POLY[k]}" transform="translate(${xs[i]} 0)"/>`;
    }
  });
  const dots = (y) => `<rect x="24.2" y="${y}" width="3.6" height="3.6"/>`;
  const colon = dots(DH * 0.3) + dots(DH * 0.64);
  return `<svg viewBox="0 0 75 ${DH}" style="width:124px;height:56px" aria-hidden="true">
    <g fill="${esc(off)}">${ghost}${colon}</g>
    <g class="glow" fill="${esc(on)}">${lit}${showColon ? colon : ''}</g>
  </svg>`;
}

// Generic front-loading dishwasher illustration (not a specific model)
function dishwasherSvg(running, on) {
  const lit = esc(on);
  return `<svg viewBox="0 0 100 112" style="width:88px;height:98px" aria-hidden="true">
    <defs>
      <linearGradient id="bdBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2d333a"/>
        <stop offset="1" stop-color="#1a1e22"/>
      </linearGradient>
    </defs>
    <rect x="6" y="3" width="88" height="104" rx="8" fill="url(#bdBody)" stroke="#3a424a" stroke-width="1.5"/>
    <rect x="6" y="3" width="88" height="19" rx="8" fill="#14171a"/>
    <rect x="62" y="8" width="26" height="9" rx="2" fill="#0a0c0e"/>
    ${running ? `<rect x="66" y="11" width="18" height="3" rx="1" fill="${lit}"/>` : ''}
    <circle cx="17" cy="12.5" r="2.6" fill="${running ? lit : '#2a2f34'}"/>
    <circle cx="27" cy="12.5" r="2.6" fill="#2a2f34"/>
    <rect x="12" y="28" width="76" height="72" rx="4" fill="#1f2429" stroke="#353c43"/>
    <rect x="22" y="33" width="56" height="5" rx="2.5" fill="#3d454d"/>
    <rect x="12" y="107" width="16" height="4" rx="1.5" fill="#14171a"/>
    <rect x="72" y="107" width="16" height="4" rx="1.5" fill="#14171a"/>
  </svg>`;
}

class BoschDishwasherCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  setConfig(config) {
    this._config = { entity_prefix: 'dishwasher', show_details: true, ...config };
    this._sigLast = null;
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    // Entities not set in the config are discovered from the Home Connect registry
    if (!this._auto || !Object.keys(this._auto).length) this._auto = BoschDishwasherCard.getStubConfig(hass);
    this._update();
  }

  connectedCallback() {
    this._timer = setInterval(() => this._update(), 15000);
    this._update();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }

  static getConfigElement() {
    return document.createElement('bosch-dishwasher-card-editor');
  }

  // Finds the dishwasher's entities straight from the Home Connect entity registry.
  // Matches by the integration's own translation key within one device, so renamed
  // entity IDs still work. Used when adding the card and whenever an entity isn't set.
  static getStubConfig(hass) {
    const cfg = {};
    try {
      const reg = (hass && hass.entities) || {};
      const hc = Object.keys(reg).filter((id) => reg[id].platform === 'home_connect');
      // appliances = devices that have an operation state entity; prefer the one offering dishcare programs
      const devices = [...new Set(hc.filter((id) => reg[id].translation_key === 'operation_state').map((id) => reg[id].device_id))];
      const offersDish = (dev) => hc.some((id) => reg[id].device_id === dev && id.startsWith('select.')
        && reg[id].translation_key === 'active_program'
        && [String((hass.states[id] || {}).state), ...(((hass.states[id] || {}).attributes || {}).options || [])]
          .some((o) => String(o).startsWith('dishcare_')));
      const dev = devices.find(offersDish) || devices[0];
      const mine = hc.filter((id) => reg[id].device_id === dev);
      FIELDS.forEach(([key, , domain, suffix]) => {
        const keys = TKEY[key] || [suffix];
        let id = mine.find((i) => i.startsWith(`${domain}.`) && keys.includes(reg[i].translation_key));
        if (!id && key === 'connectivity') {
          id = mine.find((i) => i.startsWith('binary_sensor.')
            && hass.states[i] && (hass.states[i].attributes || {}).device_class === 'connectivity');
        }
        if (id) cfg[key] = id;
      });
    } catch (e) { /* fall back to entity ID guessing below */ }
    if (!Object.keys(cfg).length) {
      try {
        const reg = (hass && hass.entities) || {};
        const prefix = Object.keys(reg)
          .filter((id) => reg[id].platform === 'home_connect' && id.startsWith('sensor.') && id.endsWith('_operation_state'))
          .map((id) => id.slice('sensor.'.length, -'_operation_state'.length))[0];
        if (prefix) {
          FIELDS.forEach(([key, , domain, suffix]) => {
            const id = `${domain}.${prefix}_${suffix}`;
            if (hass.states[id]) cfg[key] = id;
          });
        }
      } catch (e) { /* nothing found */ }
    }
    return cfg;
  }

  _id(key) {
    const d = DEF[key];
    return this._config[key] || (this._auto && this._auto[key]) || `${d[0]}.${this._config.entity_prefix}_${d[1]}`;
  }
  _obj(key) { return this._hass && this._hass.states[this._id(key)]; }
  _raw(key) { const o = this._obj(key); return o ? o.state : undefined; }
  _avail(key) { const o = this._obj(key); return !!o && o.state !== 'unavailable'; }
  _ok(key) { const o = this._obj(key); return !!o && o.state !== 'unavailable' && o.state !== 'unknown'; }
  _fmt(key) {
    const o = this._obj(key);
    if (!o) return '';
    try { if (this._hass.formatEntityState) return this._hass.formatEntityState(o); } catch (e) { /* fall through */ }
    return o.state;
  }

  _display() {
    if (!this._avail('operation_state')) return '';
    const op = this._raw('operation_state');
    if ((op === 'run' || op === 'pause') && this._ok('finish_time')) {
      const ms = Date.parse(this._raw('finish_time')) - Date.now();
      if (!isNaN(ms)) {
        const mins = Math.max(0, Math.ceil(ms / 60000));
        return `${Math.min(Math.floor(mins / 60), 9)}:${String(mins % 60).padStart(2, '0')}`;
      }
    }
    return '-:--';
  }

  _update() {
    if (!this._hass || !this._config) return;
    // don't redraw while the programme dropdown is open
    const ae = this.shadowRoot.activeElement;
    if (ae && ae.tagName === 'SELECT') return;
    const states = Object.keys(DEF).map((k) => this._raw(k) || '-').join('|');
    const sig = `${states}#${this._display()}#${JSON.stringify(this._config)}`;
    if (sig === this._sigLast) return;
    this._sigLast = sig;
    this._render();
  }

  // Handles taps on the icons: more-info, toggle a switch, or press a button
  _act(act, key) {
    const id = this._id(key);
    if (act === 'more') {
      this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true }));
      return;
    }
    const busy = ['run', 'pause', 'delayedstart'].includes(this._raw('operation_state'));
    if (act === 'stop' && !window.confirm('Stop the current program?')) return;
    if (act === 'power' && this._raw('power') === 'on' && busy
      && !window.confirm('The dishwasher is busy. Turn it off anyway?')) return;
    if (act === 'press' || act === 'stop') {
      this._hass.callService('button', 'press', { entity_id: id });
    } else {
      this._hass.callService('switch', 'toggle', { entity_id: id });
    }
  }

  _render() {
    const c = this._config;
    const on = c.digit_color || '#ff4a3d';
    const off = c.unlit_color || '#2b1311';
    const warn = c.warning_color || '#ffb020';
    const op = this._raw('operation_state');
    const col = (lit, color) => (lit ? `style="color:${esc(color)}"` : '');

    // Icon with a hover label; clickable when it has an action
    const ic = (icon, lit, color, title, act, key) => {
      const attrs = act
        ? ` class="ic act" role="button" tabindex="0" data-act="${act}" data-key="${key}"`
        : ' class="ic"';
      return `<span${attrs} title="${esc(title)}" aria-label="${esc(title)}"><ha-icon icon="${icon}" ${col(lit, color)}></ha-icon></span>`;
    };
    const busy = ['run', 'pause', 'delayedstart'].includes(op);
    const canPause = this._avail('pause_program') && op === 'run';
    const canResume = this._avail('resume_program') && op === 'pause';
    const pauseTitle = canPause ? 'Running (tap to pause)' : canResume ? 'Paused (tap to resume)' : 'Paused';
    const pauseKey = canPause ? 'pause_program' : canResume ? 'resume_program' : 'operation_state';
    const pauseAct = canPause || canResume ? 'press' : 'more';

    const lamps = this._avail('operation_state') ? [
      ['mdi:dishwasher', op === 'run', on, 'Running', 'more', 'operation_state'],
      ['mdi:timer-sand', op === 'delayedstart', on, 'Delayed start', 'more', 'operation_state'],
      ['mdi:pause-circle-outline', op === 'pause', on, pauseTitle, pauseAct, pauseKey],
      ['mdi:check-circle-outline', op === 'finished', on, 'Finished', 'more', 'operation_state'],
      ['mdi:alert-circle-outline', op === 'error' || op === 'actionrequired', warn, 'Error or action required', 'more', 'operation_state'],
    ].map(([icon, lit, color, title, act, key]) => ic(icon, lit, color, title, act, key)).join('') : '';

    const notOff = (v) => !['off', 'unavailable', 'unknown'].includes(v);
    const lockOn = this._raw('child_lock') === 'on';
    const indicators = [
      ['connectivity', 'mdi:wifi', (v) => v === 'on', '#e6e9ec', (v) => `Wi-Fi: ${v === 'on' ? 'connected' : 'offline'}`, 'more'],
      ['door', 'mdi:door-open', (v) => v === 'open', warn, () => `Door: ${this._fmt('door')}`, 'more'],
      ['child_lock', 'mdi:lock', (v) => v === 'on', on, () => `Child lock: ${lockOn ? 'on (tap to unlock)' : 'off (tap to lock)'}`, 'toggle'],
      ['salt', 'mdi:shaker-outline', notOff, warn, (v) => `Salt: ${notOff(v) ? 'running low' : 'OK'}`, 'more'],
      ['rinse_aid', 'mdi:blur', notOff, warn, (v) => `Rinse aid: ${notOff(v) ? 'running low' : 'OK'}`, 'more'],
    ].filter(([k]) => this._avail(k))
      .map(([k, icon, test, color, title, act]) => ic(icon, test(this._raw(k)), color, title(this._raw(k)), act, k)).join('');

    const powerOn = this._raw('power') === 'on';
    const controls = [
      this._avail('stop_program') && busy ? ic('mdi:stop-circle-outline', true, warn, 'Stop program (tap)', 'stop', 'stop_program') : '',
      this._avail('power') ? ic('mdi:power', powerOn, on, `Power: ${powerOn ? 'on (tap to turn off)' : 'off (tap to turn on)'}`, 'power', 'power') : '',
    ].join('');

    // Programme: the running one while busy, otherwise the selected one
    const progKey = busy && this._ok('program') ? 'program'
      : this._ok('selected_program') ? 'selected_program'
        : this._ok('program') ? 'program' : null;
    const program = progKey ? esc(this._fmt(progKey)) : '';

    // Programme picker: only while idle, and only if remote control is on
    const remoteOk = !this._avail('remote_control') || this._raw('remote_control') === 'on';
    const canPick = this._ok('selected_program') && !busy && op !== 'finished' && remoteOk
      && (this._avail('operation_state'));
    const optLabel = (o) => {
      try {
        if (this._hass.formatEntityState) {
          const t = this._hass.formatEntityState(this._obj('selected_program'), o);
          if (t && t !== o && !String(t).startsWith('dishcare_')) return t;
        }
      } catch (e) { /* use the fallback */ }
      return String(o).replace(/^.*_program_/, '').replace(/_/g, ' ').replace(/^./, (ch) => ch.toUpperCase());
    };
    let progHtml = program;
    if (canPick) {
      const cur = this._raw('selected_program');
      const opts = (this._obj('selected_program').attributes.options || []);
      progHtml = `<span class="pick" title="Programme (tap to change)"><select class="progsel" aria-label="Programme">${
        opts.map((o) => `<option value="${esc(o)}"${o === cur ? ' selected' : ''}>${esc(optLabel(o))}</option>`).join('')
      }</select><ha-icon icon="mdi:menu-down"></ha-icon></span>`;
    }
    const pct = this._ok('progress') ? `${Math.round(Number(this._raw('progress')))}%` : '';
    const opText = this._avail('operation_state') ? esc(this._fmt('operation_state')) : '';

    // image_style: auto (default) | illustration | custom | none
    let style = c.image_style;
    if (!style || style === 'photo') style = c.show_picture === false ? 'none' : (c.image ? 'custom' : 'auto');
    let src = '';
    if (style === 'auto') src = DEFAULT_IMAGE;
    if (style === 'custom') src = c.image || '';
    if (this._imgFailed === src) src = '';
    let picture = '';
    if (style !== 'none') {
      picture = src
        ? `<img src="${esc(src)}" alt="" style="max-width:92px;max-height:120px;width:auto;height:auto;object-fit:contain;border-radius:6px">`
        : dishwasherSvg(op === 'run', on);
    }

    const row = (icon, label, value) => `<div class="drow"><ha-icon icon="${icon}"></ha-icon><span class="dl">${label}</span><span class="dv">${value}</span></div>`;
    let details = '';
    if (c.show_details !== false && this._avail('operation_state') && op !== 'inactive') {
      const rows = [];
      if (this._avail('program')) rows.push(row('mdi:tune-vertical-variant', 'Programme', program));
      if (pct) rows.push(row('mdi:progress-clock', 'Progress', pct));
      if (this._ok('finish_time')) {
        const t = new Date(this._raw('finish_time'));
        if (!isNaN(t)) rows.push(row('mdi:clock-end', 'Finishes', esc(t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))));
      }
      if (this._ok('delay_start')) rows.push(row('mdi:clock-start', 'Delay start', esc(this._fmt('delay_start'))));
      [['silence', 'mdi:volume-off', 'Silence on demand'],
        ['extra_dry', 'mdi:weather-windy', 'Extra dry'],
        ['hygiene', 'mdi:shield-check-outline', 'Hygiene']].forEach(([k, icon, label]) => {
        if (this._avail(k)) {
          rows.push(`<div class="drow"><ha-icon icon="${icon}"></ha-icon><span class="dl">${label}</span><ha-switch data-key="${k}"></ha-switch></div>`);
        }
      });
      details = rows.length ? `<div class="details">${rows.join('')}</div>` : '';
    }

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          background: linear-gradient(#191c20, #0a0c0e);
          border: 2px solid #333a41;
          border-radius: 14px;
          color: #e6e9ec;
          overflow: hidden;
        }
        .panel { padding: 14px 18px 10px; }
        .top { display: flex; align-items: flex-start; gap: 16px; }
        .pic { flex: none; line-height: 0; }
        .info { flex: 1; min-width: 0; }
        .right { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
        .row { display: flex; align-items: center; justify-content: space-between; }
        .prog { min-height: 18px; font-size: 15px; letter-spacing: 1px; text-transform: uppercase; color: #aab2ba; }
        .pick { display: inline-flex; align-items: center; cursor: pointer; }
        .progsel { appearance: none; -webkit-appearance: none; background: transparent; border: 0; color: inherit; font: inherit; letter-spacing: inherit; text-transform: uppercase; cursor: pointer; padding: 0 2px 0 0; margin: 0; }
        .progsel option { background: #1a1e22; color: #e6e9ec; text-transform: none; }
        .pick ha-icon { --mdc-icon-size: 20px; color: #7d868e; pointer-events: none; }
        .pick:hover ha-icon { color: #e6e9ec; }
        .opstate { font-size: 15px; letter-spacing: 1px; text-transform: uppercase; color: #aab2ba; }
        .lamps { display: flex; gap: 10px; min-height: 22px; margin: 8px 0 6px; }
        .lamps ha-icon { --mdc-icon-size: 22px; color: #2a2f34; }
        .pct { font-size: 30px; color: #e6e9ec; }
        .rule { border-top: 1px solid #262b30; margin: 10px 0; }
        .ind, .ctl { display: flex; align-items: center; min-height: 26px; }
        .ind .ic { margin-right: 18px; }
        .ctl { gap: 16px; }
        .ind ha-icon, .ctl ha-icon { --mdc-icon-size: 22px; color: #2a2f34; }
        .ic { display: inline-flex; }
        .act { cursor: pointer; border-radius: 50%; }
        .act:hover ha-icon { filter: brightness(1.5); }
        .act:focus-visible { outline: 2px solid #5d6770; outline-offset: 3px; }
        .glow { filter: drop-shadow(0 0 2.5px rgba(255, 74, 61, 0.55)); }
        .details { border-top: 1px solid #262b30; background: #0e1013; padding: 4px 18px 8px; }
        .drow { display: flex; align-items: center; gap: 14px; min-height: 42px; color: #cfd5db; }
        .drow ha-icon { --mdc-icon-size: 22px; color: #7d868e; }
        .dl { flex: 1; }
        .dv { color: #e6e9ec; }
      </style>
      <ha-card>
        <div class="panel">
          <div class="top">
            ${picture ? `<div class="pic">${picture}</div>` : ''}
            <div class="info">
              <div class="prog">${progHtml}</div>
              <div class="lamps">${lamps}</div>
              <div class="pct">${pct}</div>
            </div>
            <div class="right">
              <span class="digits">${timeSvg(this._display(), on, off)}</span>
              <span class="opstate">${opText}</span>
            </div>
          </div>
          <div class="rule"></div>
          <div class="row"><span class="ind">${indicators}</span><span class="ctl">${controls}</span></div>
        </div>
        ${details}
      </ha-card>`;

    // If the picture file is missing, fall back to the drawn illustration
    const img = this.shadowRoot.querySelector('.pic img');
    if (img) {
      img.addEventListener('error', () => {
        this._imgFailed = img.getAttribute('src');
        this._sigLast = null;
        this._update();
      });
    }

    const sel = this.shadowRoot.querySelector('.progsel');
    if (sel) {
      sel.addEventListener('change', () => {
        this._hass.callService('select', 'select_option', { entity_id: this._id('selected_program'), option: sel.value });
        sel.blur();
      });
    }

    this.shadowRoot.querySelectorAll('.act').forEach((el) => {
      const run = () => this._act(el.dataset.act, el.dataset.key);
      el.addEventListener('click', run);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); }
      });
    });

    this.shadowRoot.querySelectorAll('ha-switch[data-key]').forEach((sw) => {
      const key = sw.dataset.key;
      sw.checked = this._raw(key) === 'on';
      sw.addEventListener('change', () => {
        this._hass.callService('switch', sw.checked ? 'turn_on' : 'turn_off', { entity_id: this._id(key) });
      });
    });
  }
}

// Visual editor with entity pickers
const SCHEMA = [
  ...FIELDS.map(([name, label, domain]) => ({
    name, label, selector: { entity: { domain, integration: 'home_connect' } },
  })),
  {
    name: 'image_style',
    label: 'Dishwasher picture',
    selector: {
      select: {
        mode: 'dropdown',
        options: [
          { value: 'auto', label: 'Automatic (my-dishwasher.png if it exists, else drawn)' },
          { value: 'illustration', label: 'Drawn illustration' },
          { value: 'custom', label: 'My own image (URL below)' },
          { value: 'none', label: 'No picture' },
        ],
      },
    },
  },
  { name: 'image', label: 'My own image URL (e.g. /local/my-dishwasher.png)', selector: { text: {} } },
  { name: 'show_details', label: 'Show detail list while a program is active', selector: { boolean: {} } },
  {
    type: 'grid',
    name: '',
    schema: [
      { name: 'digit_color', label: 'Display colour', selector: { text: {} } },
      { name: 'unlit_color', label: 'Unlit segment colour', selector: { text: {} } },
      { name: 'warning_color', label: 'Warning colour', selector: { text: {} } },
    ],
  },
];

class BoschDishwasherCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  async _ensureLoaded() {
    if (customElements.get('ha-form')) return;
    const helpers = await window.loadCardHelpers();
    const card = await helpers.createCardElement({ type: 'entities', entities: [] });
    if (card && card.constructor && card.constructor.getConfigElement) await card.constructor.getConfigElement();
  }

  async _render() {
    await this._ensureLoaded();
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => s.label || s.name;
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        const next = {};
        Object.entries(ev.detail.value || {}).forEach(([k, v]) => {
          if (v !== '' && v !== undefined && v !== null) next[k] = v;
        });
        this._config = next;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = SCHEMA;
    const data = { show_details: true, ...this._config };
    if (!data.image_style || data.image_style === 'photo') data.image_style = data.show_picture === false ? 'none' : (data.image ? 'custom' : 'auto');
    delete data.show_picture;
    this._form.data = data;
  }
}

if (!customElements.get('bosch-dishwasher-card')) {
  customElements.define('bosch-dishwasher-card', BoschDishwasherCard);
}
if (!customElements.get('bosch-dishwasher-card-editor')) {
  customElements.define('bosch-dishwasher-card-editor', BoschDishwasherCardEditor);
}
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'bosch-dishwasher-card',
  name: 'Bosch Dishwasher Card',
  description: 'Display-style card for Bosch dishwashers using the Home Connect integration',
});

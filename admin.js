/* Admin page: choose what visitors can open, and connect GitHub so changes can be saved. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), GH = window.GitHubPublish, { KEYS, MODES } = window.SITE;
  const INFO = {
    site: ['Whole website', 'Pausing this closes every page to visitors.'],
    articles: ['Articles', 'Visitors see a locked message.'],
    contact: ['Contact form', 'Your email address stays visible.']
  };
  const LABEL = { open: 'Open', paused: 'Pause', maintenance: 'Maintenance' }, TONE = { open: 'var(--accent-2)', paused: 'var(--gold)', maintenance: 'var(--office)' };
  let saved = {}; KEYS.forEach(k => { saved[k] = window.SITE.mode(k); });
  const chosen = () => { const o = {}; KEYS.forEach(k => { o[k] = $('input[name="' + k + '"]:checked').value; }); return o; };
  const dirty = () => { const c = chosen(); return KEYS.some(k => c[k] !== saved[k]); };
  const say = (text, cls) => { const s = $('#status'); s.textContent = text; s.className = cls || ''; };
  const error = (el, text) => { el.textContent = text; el.hidden = !text; };
  const parse = text => { const o = JSON.parse(text.slice(text.indexOf('= {') + 2, text.lastIndexOf('}') + 1)); const c = {}; KEYS.forEach(k => { c[k] = MODES.includes(o[k]) ? o[k] : 'open'; }); return c; };
  const build = c => '/* What visitors can open. Change it from admin.html, or edit it here.\n   Each value is "open", "paused" or "maintenance". */\nwindow.SITE_CONFIG = ' + JSON.stringify(c, null, 2) + ';\n';

  $('#rows').innerHTML = KEYS.map(k => '<div class="ad-row" role="radiogroup" aria-label="' + INFO[k][0] + '"><div><b>' + INFO[k][0] + '</b><small>' + INFO[k][1] + '</small></div><div class="ad-seg">' +
    MODES.map(m => '<label style="--c:' + TONE[m] + '"><input type="radio" name="' + k + '" value="' + m + '" /><span>' + LABEL[m] + '</span></label>').join('') + '</div></div>').join('');
  const paint = () => KEYS.forEach(k => { $('input[name="' + k + '"][value="' + saved[k] + '"]').checked = true; });
  function refresh() {
    const on = GH.connected();
    $('#ghOn').hidden = !on; $('#ghForm').hidden = on;
    $('#save').disabled = !on || !dirty();
    if (!on) say('Connect GitHub below to save changes.'); else say(dirty() ? 'You have unsaved changes.' : '');
  }
  /* the copy on GitHub is newer than the one the browser may have cached */
  async function load() {
    if (!GH.connected()) return;
    try { const c = parse(await GH.readText('site-config.js')); if (!dirty()) { saved = c; paint(); refresh(); } } catch (e) { say(e.message, 'bad'); }
  }
  function show() {
    const own = window.Owner.isOwner();
    $('#login').hidden = own; $('#panel').hidden = !own; $('#logout').hidden = !own;
    if (own) { paint(); refresh(); load(); } else $('#user').focus();
  }

  $('#login').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#loginErr'), b = $('#login button'); error(err, ''); b.disabled = true;
    try {
      const r = await window.Owner.login($('#user').value, $('#pass').value); $('#pass').value = '';
      if (r.ok) show(); else error(err, r.wait ? 'Too many attempts. Please wait ' + r.wait + ' seconds.' : 'Wrong username or password.');
    } catch (x) { error(err, 'This browser cannot check the login. Please use a modern browser on https.'); }
    b.disabled = false;
  });
  $('#logout').addEventListener('click', () => { window.Owner.logout(); show(); });
  $('#modes').addEventListener('change', refresh);
  $('#modes').addEventListener('submit', async e => {
    e.preventDefault(); const c = chosen();
    if (c.site !== 'open' && saved.site === 'open' && !confirm('Close the whole website to visitors?')) return;
    $('#save').disabled = true; say('Saving...');
    try {
      await GH.commit([{ name: 'site-config.js', data: new TextEncoder().encode(build(c)) }], 'Update site status from admin page');
      saved = c; refresh(); say('Saved. Visitors will see it in a few minutes.', 'good');
    } catch (x) { refresh(); say(x.message, 'bad'); }
  });
  $('#ghForm').addEventListener('submit', async e => {
    e.preventDefault(); error($('#ghErr'), ''); $('#ghGo').disabled = true;
    try { await GH.connect($('#token').value.trim(), $('#remember').checked); refresh(); load(); } catch (x) { error($('#ghErr'), x.message); }
    $('#token').value = ''; $('#ghGo').disabled = false;
  });
  $('#ghOff').addEventListener('click', () => { GH.disconnect(); refresh(); });
  show();
})();

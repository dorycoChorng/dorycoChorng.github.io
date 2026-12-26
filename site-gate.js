/* Reads site-config.js and shows the paused / maintenance screens. Loaded in <head>, before the page is drawn. */
(function () {
  'use strict';
  const MODES = ['open', 'paused', 'maintenance'], KEYS = ['site', 'articles', 'contact'];
  const root = document.documentElement, cfg = window.SITE_CONFIG || {};
  const isOwner = () => { try { return sessionStorage.getItem('doryco_owner_session') === '1'; } catch (e) { return false; } };
  const mode = k => (MODES.includes(cfg[k]) ? cfg[k] : 'open');
  window.SITE = { MODES, KEYS, mode, isOwner };

  const TEXT = {
    en: {
      paused: ['This website is paused', 'It is closed for now. Please check back later.'],
      maintenance: ['Under maintenance', 'I am making some improvements. Please check back soon.'],
      cPaused: 'The contact form is paused for now. You can still email me.',
      cMaintenance: 'The contact form is under maintenance. You can still email me.', owner: 'Owner login'
    },
    km: {
      paused: ['គេហទំព័រនេះត្រូវបានផ្អាក', 'វាត្រូវបានបិទជាបណ្តោះអាសន្ន។ សូមត្រឡប់មកវិញពេលក្រោយ។'],
      maintenance: ['កំពុងថែទាំ', 'ខ្ញុំកំពុងធ្វើឱ្យគេហទំព័រប្រសើរឡើង។ សូមត្រឡប់មកវិញឆាប់ៗ។'],
      cPaused: 'ទម្រង់ទំនាក់ទំនងត្រូវបានផ្អាក។ អ្នកនៅតែអាចផ្ញើអ៊ីមែលមកខ្ញុំបាន។',
      cMaintenance: 'ទម្រង់ទំនាក់ទំនងកំពុងថែទាំ។ អ្នកនៅតែអាចផ្ញើអ៊ីមែលមកខ្ញុំបាន។', owner: 'ចូលជាម្ចាស់'
    }
  };
  const closed = mode('site') !== 'open' && !isOwner();
  if (closed) root.classList.add('site-closed');
  let savedKm = false;
  try { savedKm = localStorage.getItem('lang') === 'km'; } catch (e) { /* storage may be blocked */ }
  const lang = () => TEXT[root.getAttribute('lang') === 'km' || (closed && savedKm) ? 'km' : 'en'];

  document.addEventListener('DOMContentLoaded', () => {
    if (closed) {
      const g = document.createElement('main'), h = document.createElement('h1'), p = document.createElement('p'), a = document.createElement('a');
      g.className = 'gate'; a.href = 'admin.html';
      [h.textContent, p.textContent] = lang()[mode('site')]; a.textContent = lang().owner;
      g.append(h, p, a); document.body.appendChild(g);
      return;
    }
    const form = document.getElementById('contactForm');
    if (form && mode('contact') !== 'open') {
      const p = document.createElement('p'); p.className = 'gate-note';
      const paint = () => { p.textContent = lang()[mode('contact') === 'paused' ? 'cPaused' : 'cMaintenance']; };
      paint(); form.hidden = true; form.style.display = 'none'; form.after(p);
      if (form.previousElementSibling) form.previousElementSibling.hidden = true;
      new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] });
    }
  });
})();

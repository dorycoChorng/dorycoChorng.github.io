/* Owner login, shared by the articles page and the admin page.
   Only a salted hash is kept here. This login hides the owner tools; the thing that really protects
   the website is GitHub, which refuses to save anything without the owner's access token. */
(function () {
  'use strict';
  const OWNER = {"salt":"c33fcfb40c40b928cce7bb84d179fd9c","iter":210000,"hash":"8f978bfc5174b500b39602343b055eeb728ee010817d17b10dbc00ee11ff34aa"};
  const KEY = 'doryco_owner_session';
  const hexToBytes = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  const bytesToHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const sameHex = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
  let fails = 0, lockedUntil = 0;
  window.Owner = {
    isOwner() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } },
    logout() { try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } },
    /* resolves to { ok }, { wait: seconds } or { fail: true }; throws when the browser has no crypto */
    async login(user, pass) {
      const now = Date.now();
      if (now < lockedUntil) return { wait: Math.ceil((lockedUntil - now) / 1000) };
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', enc.encode(user.trim().toLowerCase() + '\n' + pass), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(OWNER.salt), iterations: OWNER.iter, hash: 'SHA-256' }, key, 256);
      if (sameHex(bytesToHex(bits), OWNER.hash)) { fails = 0; sessionStorage.setItem(KEY, '1'); return { ok: true }; }
      if (++fails >= 5) { fails = 0; lockedUntil = Date.now() + 60000; return { wait: 60 }; }
      return { fail: true };
    }
  };
})();

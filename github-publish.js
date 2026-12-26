/* Saves files straight to the website's GitHub repository, as one commit.
   The access token is typed by the owner and stays in this browser; it is never part of the website. */
(function () {
  'use strict';
  const REPO = 'dorycoChorng/dorycoChorng.github.io', BRANCH = 'main', KEY = 'doryco_gh_token';
  const API = 'https://api.github.com/repos/' + REPO;
  const read = s => { try { return s.getItem(KEY); } catch (e) { return null; } };
  const token = () => read(sessionStorage) || read(localStorage) || '';
  async function call(path, method, body, tk) {
    let r;
    try {
      r = await fetch(API + path, {
        method: method || 'GET', cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + (tk || token()), 'X-GitHub-Api-Version': '2022-11-28' },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { throw new Error('Could not reach GitHub. Check your internet connection.'); }
    if (r.ok) return r.json();
    if (r.status === 401) throw new Error('GitHub did not accept the token. It may be wrong or expired.');
    if (r.status === 403 || r.status === 404) throw new Error('This token cannot change the website. It needs Contents: Read and write on this repository.');
    if (r.status === 409 || r.status === 422) throw new Error('The website changed while saving. Please try again.');
    throw new Error('GitHub error ' + r.status + '. Please try again.');
  }
  const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); };
  window.GitHubPublish = {
    connected: () => !!token(),
    async connect(tk, remember) {
      const repo = await call('', 'GET', null, tk);
      if (!repo.permissions || !repo.permissions.push) throw new Error('This token cannot change the website. It needs Contents: Read and write on this repository.');
      this.disconnect(); (remember ? localStorage : sessionStorage).setItem(KEY, tk);
    },
    disconnect() { [sessionStorage, localStorage].forEach(s => { try { s.removeItem(KEY); } catch (e) { /* ignore */ } }); },
    async readText(path) {
      const f = await call('/contents/' + encodeURIComponent(path) + '?ref=' + BRANCH);
      return new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0)));
    },
    /* files: [{ name, data: Uint8Array }] */
    async commit(files, message) {
      const parent = (await call('/git/ref/heads/' + BRANCH)).object.sha;
      const base = (await call('/git/commits/' + parent)).tree.sha, tree = [];
      for (const f of files) tree.push({ path: f.name, mode: '100644', type: 'blob', sha: (await call('/git/blobs', 'POST', { content: b64(f.data), encoding: 'base64' })).sha });
      const t = await call('/git/trees', 'POST', { base_tree: base, tree });
      const c = await call('/git/commits', 'POST', { message, tree: t.sha, parents: [parent] });
      await call('/git/refs/heads/' + BRANCH, 'PATCH', { sha: c.sha, force: false });
    }
  };
})();

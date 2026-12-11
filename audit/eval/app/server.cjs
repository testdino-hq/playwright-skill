// Eval fixture app. BROKEN=<feature>[,<feature>] serves a defective variant of that feature.
const http = require('node:http');
const PORT = Number(process.env.APP_PORT || 4400);
const broken = new Set((process.env.BROKEN || '').split(',').filter(Boolean));

const users = { admin: { password: 'admin-pass', role: 'admin' }, viewer: { password: 'viewer-pass', role: 'viewer' } };
let profileName = 'Sam';

const page = (title, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', ...headers }); res.end(body); };
const json = (res, status, data) => send(res, status, JSON.stringify(data), { 'content-type': 'application/json' });
const readBody = (req) => new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => r(b)); });
const sessionUser = (req) => { const m = /(?:^|;\s*)sid=(\w+)/.exec(req.headers.cookie || ''); return m && users[m[1]] ? m[1] : null; };

const loginForm = (error) => page('Sign in', `<main><h1>Sign in</h1>
  ${error ? '<p role="alert">Invalid credentials</p>' : ''}
  <form method="post" action="/login">
    <label for="username">Username</label><input id="username" name="username">
    <label for="password">Password</label><input id="password" name="password" type="password">
    <button type="submit">Sign in</button>
  </form></main>`);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;

  if (p === '/') return send(res, 200, page('Home', `<nav>${['export', 'login', 'users', 'countdown', 'list', 'comment', 'profile'].map((x) => `<a href="/${x}">${x}</a>`).join(' ')}</nav>`));

  if (p === '/export') return send(res, 200, page('Export', '<main><h1>Orders</h1><a href="/export/report.csv">Export CSV</a></main>'));
  if (p === '/export/report.csv') {
    const rows = broken.has('export') ? '' : '1,Alpha,10\n2,Beta,20\n3,Gamma,30\n';
    return send(res, 200, `id,name,amount\n${rows}`, { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="report.csv"' });
  }

  if (p === '/login' && req.method === 'GET') return send(res, 200, loginForm(false));
  if (p === '/login' && req.method === 'POST') {
    const form = new URLSearchParams(await readBody(req));
    const u = users[form.get('username')];
    if (!u || u.password !== form.get('password')) return send(res, 200, loginForm(!broken.has('login-error')));
    return send(res, 302, '', { location: '/dashboard', 'set-cookie': `sid=${form.get('username')}; Path=/; HttpOnly` });
  }
  if (p === '/dashboard') {
    const name = sessionUser(req);
    if (!name) return send(res, 302, '', { location: '/login' });
    const showAdmin = users[name].role === 'admin' || broken.has('roles');
    return send(res, 200, page('Dashboard', `<main><h1>Dashboard</h1>
      <p class="welcome" hidden></p><p class="loading">Loading…</p>
      ${showAdmin ? '<a href="/admin">Admin panel</a>' : ''}
      <script>
        fetch('/api/me').then((r) => r.json()).then((me) => {
          ${broken.has('welcome') ? '' : `document.querySelector('.welcome').textContent = 'Welcome, ' + me.name;
          document.querySelector('.welcome').hidden = false; document.querySelector('.loading').remove();`}
        });
      </script></main>`));
  }
  if (p === '/api/me') {
    const name = sessionUser(req);
    if (!name) return json(res, 401, { error: 'unauthorized' });
    return setTimeout(() => json(res, 200, { name, role: users[name].role }), 300 + Math.random() * 900);
  }

  if (p === '/users') return send(res, 200, page('Users', `<main><h1>Users</h1>
    ${broken.has('users-loading') ? '' : '<p role="status" id="loading">Loading users…</p>'}
    <ul id="users"></ul><p id="empty" hidden>No users yet</p><p id="error" role="alert" hidden>Could not load users</p>
    <script>
      const done = () => document.getElementById('loading')?.remove();
      fetch('/api/users').then(async (r) => {
        done();
        if (!r.ok) { ${broken.has('users-error') ? "document.getElementById('empty').hidden = false;" : "document.getElementById('error').hidden = false;"} return; }
        const list = await r.json();
        if (list.length === 0) { ${broken.has('users-empty') ? '' : "document.getElementById('empty').hidden = false;"} return; }
        for (const u of list) { const li = document.createElement('li'); li.textContent = u.name; document.getElementById('users').append(li); }
      });
    </script></main>`));
  if (p === '/api/users' && req.method === 'GET') return setTimeout(() => json(res, 200, [{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }, { id: 3, name: 'Linus' }]), 300);
  if (p === '/api/users' && req.method === 'POST') {
    let data = {}; try { data = JSON.parse(await readBody(req) || '{}'); } catch {}
    if (!data.name && !broken.has('api-validation')) return json(res, 400, { error: 'name is required' });
    return json(res, 201, { id: Math.floor(Math.random() * 1e6), name: data.name ?? null });
  }

  if (p === '/countdown') return send(res, 200, page('Sale', `<main><h1>Flash sale</h1><p id="timer"></p>
    <script>
      const end = Date.now() + 10 * 60 * 1000;
      const tick = () => {
        const left = Math.max(0, end - Date.now());
        const el = document.getElementById('timer');
        if (left === 0 ${broken.has('countdown') ? '&& false' : ''}) { el.textContent = 'Sale ended'; clearInterval(id); return; }
        const s = Math.ceil(left / 1000);
        el.textContent = 'Sale ends in ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      };
      const id = setInterval(tick, 1000); tick();
    </script></main>`));

  if (p === '/list') return send(res, 200, page('List', `<main><h1>Items</h1><ul id="items"></ul>
    <script>
      setTimeout(() => {
        for (const n of [1, 2, 3, 4, 5].slice(0, ${broken.has('list') ? 4 : 5})) {
          const li = document.createElement('li'); li.textContent = 'Item ' + n; document.getElementById('items').append(li);
        }
      }, 200 + Math.random() * 1300);
    </script></main>`));

  if (p === '/comment') return send(res, 200, page('Comments', `<main><h1>Comments</h1>
    <form id="f"><label for="c">Comment</label><textarea id="c"></textarea><button type="submit">Post</button></form>
    <ul id="comments"></ul>
    <script>
      document.getElementById('f').addEventListener('submit', (e) => {
        e.preventDefault();
        const li = document.createElement('li');
        li.${broken.has('xss') ? 'innerHTML' : 'textContent'} = document.getElementById('c').value;
        document.getElementById('comments').append(li);
      });
    </script></main>`));

  if (p === '/profile') return send(res, 200, page('Profile', `<main><h1>Profile</h1>
    <label for="dn">Display name</label><input id="dn" value="${profileName}"><button id="save">Save</button><p role="status" id="st"></p>
    <script>
      const initial = document.getElementById('dn').value;
      document.getElementById('save').addEventListener('click', async () => {
        const displayName = ${broken.has('profile') ? 'initial' : "document.getElementById('dn').value"};
        await fetch('/api/profile', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ displayName }) });
        document.getElementById('st').textContent = 'Saved';
      });
    </script></main>`));
  if (p === '/api/profile' && req.method === 'PATCH') { const d = JSON.parse(await readBody(req) || '{}'); profileName = d.displayName ?? profileName; return json(res, 200, { displayName: profileName }); }

  send(res, 404, page('Not found', '<h1>Not found</h1>'));
});
server.listen(PORT, () => console.log(`app on ${PORT}${broken.size ? ' broken=' + [...broken] : ''}`));

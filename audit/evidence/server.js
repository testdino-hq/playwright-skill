const http = require('http');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/set-cookie') { res.setHeader('Set-Cookie', 'sid=abc; Path=/'); return res.end('ok'); }
  if (u.pathname === '/whoami') { res.setHeader('content-type','text/plain'); return res.end('cookie=' + (req.headers.cookie || 'none')); }
  if (u.pathname === '/file') { res.setHeader('Content-Disposition', 'attachment; filename=a.csv'); return res.end('a,b'); }
  if (u.pathname === '/api/data') { res.setHeader('content-type','application/json'); return res.end('{"v":1}'); }
  res.setHeader('content-type', 'text/html');
  res.end(`<html><body><h1 id=h>Home</h1><a id=dl href="/file">Export</a>
  <button id=load onclick="fetch('/api/data').then(r=>r.json()).then(()=>document.getElementById('out').textContent='loaded')">Load</button><div id=out></div>
  <div class=anim style="animation: spin 1s infinite">x</div></body></html>`);
}).listen(4321);

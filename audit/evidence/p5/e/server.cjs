const http = require('http');
const html = `<!doctype html><title>t</title>
<h1>Upload</h1>
<label>Resume <input type="file" id="f" multiple></label>
<p id="out"></p>
<button id="b" onclick="fetch('/api/ping').then(r=>r.text()).then(t=>document.getElementById('out').textContent=t)">Ping</button>
<script>document.getElementById('f').addEventListener('change', e => { document.getElementById('out').textContent = [...e.target.files].map(f=>f.name).join(','); });</script>`;
http.createServer((req, res) => {
  if (req.url.startsWith('/api/ping')) { res.setHeader('content-type','text/plain'); return res.end('pong'); }
  res.setHeader('content-type','text/html'); res.end(html);
}).listen(process.env.PORT || 4390, () => console.log('listening', process.env.PORT || 4390));

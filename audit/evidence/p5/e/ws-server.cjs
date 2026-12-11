// Page that opens a WebSocket; the server sends one frame per connection.
const http = require('http');
const { wsServer: WebSocketServer } = require('/tmp/p5-cli/node_modules/playwright-core/lib/utilsBundle');
const html = `<!doctype html><title>ws</title><script>const s = new WebSocket('ws://' + location.host); s.onopen = () => s.send('hello-from-page');</script>`;
const server = http.createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(html); });
const wss = new WebSocketServer({ server });
wss.on('connection', (sock) => setTimeout(() => sock.send('price:42'), 200));
server.listen(4391, () => console.log('ws listening 4391'));

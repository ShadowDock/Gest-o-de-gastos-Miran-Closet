/* Servidor estatico so para teste local (nao vai para o site).
   Uso:  node _referencia/servidor-local.js
   Abre em http://localhost:4178/
   Service worker precisa de http:// ou https:// — nao funciona
   abrindo o index.html direto do disco (file://). */
const http = require('http');
const fs   = require('fs');
const path = require('path');

const RAIZ  = path.join(__dirname, '..');
const PORTA = 4178;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css' : 'text/css; charset=utf-8',
  '.js'  : 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png' : 'image/png',
  '.svg' : 'image/svg+xml'
};

http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const arquivo = path.join(RAIZ, rel);
  if (!arquivo.startsWith(RAIZ)) { res.writeHead(403).end(); return; }

  fs.readFile(arquivo, (err, buf) => {
    if (err) { res.writeHead(404, {'Content-Type':'text/plain'}).end('404'); return; }
    res.writeHead(200, {
      'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(buf);
  });
}).listen(PORTA, () => console.log('MiranCloset em http://localhost:' + PORTA + '/'));

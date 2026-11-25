/* ============================================================
   SERVICE WORKER — MiranCloset
   Faz o app funcionar offline e controla a atualizacao.

   Como a atualizacao funciona:
   1. Ao abrir com internet, o navegador rebaixa este arquivo.
   2. Se ele mudou (o __BUILD__ e trocado pelo hash do commit a cada
      deploy), o navegador instala a versao nova EM SEGUNDO PLANO e
      ela fica "esperando" — nada muda na tela.
   3. O app mostra o banner "Nova versao disponivel".
   4. Só quando a pessoa clica em Atualizar e que o skipWaiting roda,
      o cache antigo e apagado e a pagina recarrega.

   Nenhum dado do usuario passa por aqui. Os dados ficam no
   IndexedDB/localStorage, que o service worker nao toca.
   ============================================================ */

const VERSAO = 'miran-__BUILD__';

const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/fontes.css',
  './css/tokens.css',
  './css/bundle.css',
  './css/telas.css',
  './css/transicao.css',
  './css/tema.css',
  './css/responsivo.css',
  './assets/fonts/fraunces-6NUT8FyLNQOQZAnv9ZwNpOskzA.woff2',
  './assets/fonts/fraunces-6NUV8FyLNQOQZAnv9ZwIlOk.woff2',
  './assets/fonts/instrumentsans-pxiTypc9vsFDm051Uf6KVwgkfoSxQ0GsQv8ToedPibnr0SZe1Q.woff2',
  './assets/fonts/jost-92zatBhPNqw73oTd4g.woff2',
  './assets/logos/miran-closet-vermelho.png',
  './assets/logos/miran-closet-perfil.png',
  './js/bundle.js',
  './js/versao.js',
  './js/util.js',
  './js/cores.js',
  './js/mcui.js',
  './js/catalogo-resgate.js',
  './js/armazenamento.js',
  './js/dados.js',
  './js/contas.js',
  './js/auth.js',
  './js/valores.js',
  './js/nav.js',
  './js/dashboard.js',
  './js/estoque.js',
  './js/venda.js',
  './js/gastos.js',
  './js/fiado.js',
  './js/encomendas.js',
  './js/condicionais.js',
  './js/historico.js',
  './js/relatorios.js',
  './js/config.js',
  './js/pwa.js',
  './js/init.js',
  './icons/192.png',
  './icons/512.png',
  './icons/512-maskable.png'
];

/* Instala: baixa tudo e guarda no cache desta versao.
   Nao chama skipWaiting — quem decide o momento e a usuaria. */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSAO).then(c => c.addAll(ARQUIVOS))
  );
});

/* Ativa: apaga os caches das versoes anteriores e assume o controle. */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Busca: offline-first. Serve do cache; se nao tiver, tenta a rede.
   Se a rede trouxer, guarda para a proxima vez (cobre arquivo novo
   que nao estava na lista). Se nao houver rede nem cache e for
   navegacao, devolve o index. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  /* ignoreSearch: o index.html pede os arquivos com ?v=<build> para o
     navegador nao servir CSS velho do cache dele. No cache do service
     worker eles estao guardados sem a query, entao a busca precisa
     ignorar essa parte, senao o app para de funcionar offline. */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copia = res.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true });
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});

/* O app pede a troca quando a usuaria clica em "Atualizar agora". */
self.addEventListener('message', e => {
  if (e.data === 'ATUALIZAR_AGORA') self.skipWaiting();
});

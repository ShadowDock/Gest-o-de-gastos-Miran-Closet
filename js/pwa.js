/* ============================================================
   PWA: instalacao, offline e atualizacao
   Nada aqui toca os dados da loja. So cuida do codigo do app.
   ============================================================ */

let _swReg = null;        // registro do service worker
let _recarregando = false; // trava para nao recarregar duas vezes
let _ultimaChecagem = 0;

/* ---- banner de atualizacao ---- */
function mostrarBannerUpd() {
  document.getElementById('upd-banner')?.classList.add('show');
}
function fecharBannerUpd() {
  document.getElementById('upd-banner')?.classList.remove('show');
}

/* Chamado pelo botao "Atualizar agora". Manda o service worker novo
   assumir; o controllerchange abaixo recarrega a pagina. */
function aplicarAtualizacao() {
  const esperando = _swReg && _swReg.waiting;
  if (!esperando) { location.reload(); return; }
  fecharBannerUpd();
  esperando.postMessage('ATUALIZAR_AGORA');
}

/* Botao "Verificar atualizacoes" nas Configuracoes. */
async function verificarAtualizacao(manual) {
  if (!_swReg) {
    if (manual) toast('Atualizacoes indisponiveis neste modo', 'warning');
    return;
  }
  if (!navigator.onLine) {
    if (manual) toast('Sem internet agora. Tente mais tarde', 'warning');
    return;
  }
  try {
    await _swReg.update();
    _ultimaChecagem = Date.now();
    if (manual) {
      if (_swReg.waiting) mostrarBannerUpd();
      else toast('Voce ja esta na versao mais recente', 'info');
    }
  } catch {
    if (manual) toast('Nao foi possivel verificar agora', 'error');
  }
}

/* ---- rodape da sidebar: versao + online/offline ---- */
function atualizarRodapePWA() {
  const el = document.getElementById('sb-foot');
  if (!el) return;
  const on = navigator.onLine;
  el.innerHTML =
    // quem sabe se houve carimbo e o versao.js; aqui so se le o resultado
    `<span title="Versão instalada">${appSemCarimbo() ? 'dev' : 'v' + appVersaoCurta()}</span>` +
    ` · <span class="mc-conexao${on ? '' : ' off'}" title="${on ? 'Conectada. As atualizações chegam sozinhas' : 'Sem internet. O app funciona normalmente'}">` +
    `${on ? 'Online' : 'Offline'}</span>`;
}

/* ---- bloco "Atualizacoes" nas Configuracoes ---- */
function renderInfoUpd() {
  const el = document.getElementById('config-upd-info');
  if (!el) return;
  const temSW = !!_swReg;
  const esperando = temSW && !!_swReg.waiting;
  el.innerHTML = `
    <div class="mc-stack" style="gap:var(--space-4)">
      <div class="mc-tiles">
        <div class="mc-tile"><b style="font-size:17px;line-height:24px">${appVersaoCurta()}</b><span>Versão</span></div>
        <div class="mc-tile"><b style="font-size:17px;line-height:24px">${appVersaoData()}</b><span>Atualizado em</span></div>
        <div class="mc-tile"><b style="font-size:17px;line-height:24px">${temSW ? 'Sim' : 'Não'}</b><span>Funciona offline</span></div>
        <div class="mc-tile"><b style="font-size:17px;line-height:24px">${navigator.onLine ? 'Online' : 'Offline'}</b><span>Agora</span></div>
      </div>
      ${esperando
        ? '<div class="mc-callout mc-callout--success"><i data-i="check"></i><span><b>Uma versão nova já foi baixada</b> e está pronta para ser aplicada.</span></div>'
        : temSW
          ? '<span class="mc-muted" style="font-size:13px">O app está instalado e funciona sem internet. Quando houver versão nova, um aviso aparece na tela.</span>'
          : '<span class="mc-muted" style="font-size:13px">Abra o app pelo endereço do site, e não pelo arquivo, para que ele funcione offline.</span>'}
    </div>`;
  if (window.Miran) Miran.hydrate(el);
}

/* ---- registro ---- */
function iniciarPWA() {
  atualizarRodapePWA();
  window.addEventListener('online',  atualizarRodapePWA);
  window.addEventListener('offline', atualizarRodapePWA);

  if (!('serviceWorker' in navigator)) return;      // file:// ou navegador antigo
  if (location.protocol === 'file:') return;         // service worker nao roda em file://

  navigator.serviceWorker.register('./sw.js', { scope: './' }).then(reg => {
    _swReg = reg;

    // ja havia uma versao nova esperando de uma sessao anterior
    if (reg.waiting && navigator.serviceWorker.controller) mostrarBannerUpd();

    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      if (!novo) return;
      novo.addEventListener('statechange', () => {
        // controller existe = ja havia uma versao instalada antes,
        // ou seja, esta e uma ATUALIZACAO e nao a primeira instalacao
        if (novo.state === 'installed' && navigator.serviceWorker.controller) {
          mostrarBannerUpd();
        }
      });
    });
  }).catch(() => { /* sem service worker o app segue funcionando online */ });

  // quando o novo assume o controle, recarrega uma unica vez
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (_recarregando) return;
    _recarregando = true;
    location.reload();
  });

  // procura atualizacao ao voltar para o app (no maximo 1x a cada 30 min)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - _ultimaChecagem < 30 * 60 * 1000) return;
    verificarAtualizacao(false);
  });
}

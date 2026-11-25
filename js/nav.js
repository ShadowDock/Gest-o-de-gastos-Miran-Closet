/* ============================================================
   NAV
   ============================================================ */
function navTo(page) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.mc-nav a').forEach(n => n.removeAttribute('aria-current'));
  document.getElementById('sec-' + page)?.classList.add('active');
  document.querySelector(`[data-p="${page}"]`)?.setAttribute('aria-current', 'page');
  const map = {
    dashboard: renderDash,
    estoque: renderEstoque,
    venda: initVenda,
    gastos: renderGastos,
    fiado: renderFiado,
    encomendas: initEncomendas,
    condicionais: initCondicionais,
    historico: renderHist,
    relatorios: renderRel,
    config: renderConfig
  };
  if (map[page]) map[page]();
}


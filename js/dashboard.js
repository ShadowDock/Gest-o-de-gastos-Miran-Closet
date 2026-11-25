/* ============================================================
   DASHBOARD
   ============================================================ */

function saudacaoHora() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function nomeContaAtiva() {
  const c = getContas().find(x => x.id === getIdAtivo());
  return (c && c.nome) || 'Miran';
}

/* Quantos dias ainda faltam para o mes acabar, contando hoje. */
function diasRestantesMes() {
  const n = new Date();
  const ultimo = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  return ultimo - n.getDate();
}

/* Rotulo curto do mes para o grafico: "nov". Mostra o ano so quando
   a barra nao e do ano corrente, para nao confundir dois novembros. */
function lblMesCurto(ym) {
  const ms = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const [y, m] = ym.split('-');
  const rot = ms[parseInt(m) - 1];
  return y === String(new Date().getFullYear()) ? rot : `${rot}/${y.slice(2)}`;
}

function renderDash() {
  const d = dados();
  const n = new Date();
  const mes = mesAtual();

  document.getElementById('dash-dt').textContent =
    n.toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('dash-saudacao').innerHTML =
    `${saudacaoHora()}, <em>${nomeContaAtiva()}</em>`;

  const va = d.vendas.filter(v => !v.cancelada);
  const totVend  = va.reduce((s, v) => s + vTotal(v), 0);
  const totCusto = va.reduce((s, v) => s + vCusto(v, d.produtos), 0);
  const totGastos = d.gastos.reduce((s, g) => s + g.val, 0);
  const totInv = d.produtos.reduce((s, p) => s + p.custo * prodQtdTotal(p), 0);
  const lucro = totVend - totCusto;
  const margem = totVend > 0 ? (lucro / totVend * 100) : 0;
  const totPecas = d.produtos.reduce((s, p) => s + prodQtdTotal(p), 0);

  // Recebido no mes: parcelas que caem no mes atual, separando o que veio
  // de venda direta do que veio de entrada de fiado.
  let totMes = 0, nVendasMes = 0, nEntradasMes = 0;
  va.forEach(v => gerarParcelas(v, null).forEach(p => {
    if (p.mes !== mes) return;
    totMes += p.val;
    if (v.pag === 'Fiado' && Array.isArray(v.pagamentos)) nEntradasMes++; else nVendasMes++;
  }));
  const gMes = d.gastos.filter(g => g.data && g.data.startsWith(mes));
  const totGMes = gMes.reduce((s, g) => s + g.val, 0);
  const saldoMes = totMes - totGMes;

  /* ---- livro-caixa: um card so, dividido por hairlines ---- */
  const celula = (ic, lbl, valor, sub, hero) => `
    <div class="mc-ledger__cell${hero ? ' is-hero' : ''}">
      <span class="mc-ledger__label"><i data-i="${ic}"></i><span class="mc-eyebrow">${lbl}</span></span>
      ${valorMc(valor, 'xl')}
      <span class="mc-ledger__sub">${sub}</span>
    </div>`;

  const fin = document.getElementById('dash-fin');
  fin.innerHTML =
    celula('cabide', 'Investido em estoque', totInv, `${d.produtos.length} produto(s) · ${totPecas} peça(s)`) +
    celula('sacola', 'Total vendido', totVend, `${va.length} venda(s) ativa(s)`, true) +
    celula('relatorio', 'Lucro bruto', lucro, `Margem ${margem.toFixed(1)}%`) +
    celula('recibo', 'Total em gastos', totGastos, `${d.gastos.length} lançamento(s)`);
  icones(fin);

  /* ---- KPIs do mes ---- */
  const kpi = (ic, lbl, valor, sub, sinal) => `
    <div class="mc-card mc-kpi">
      <div class="mc-kpi__head"><span class="mc-kpi__icon"><i data-i="${ic}"></i></span><span class="mc-eyebrow">${lbl}</span></div>
      <div class="mc-kpi__body">
        <span class="mc-kpi__value${sinal || ''}">${valor}</span>
        <span class="mc-ledger__sub">${sub}</span>
      </div>
    </div>`;

  const partes = [];
  if (nVendasMes) partes.push(`${nVendasMes} venda(s)`);
  if (nEntradasMes) partes.push(`${nEntradasMes} entrada(s) de fiado`);

  const kpiEl = document.getElementById('dash-kpi');
  kpiEl.innerHTML =
    kpi('etiqueta', 'Peças em estoque', totPecas, `${d.produtos.length} produto(s)`) +
    kpi('carteira', 'Recebido este mês', brl(totMes), partes.length ? partes.join(' + ') : 'nada recebido ainda') +
    kpi('recibo', 'Gastos do mês', brl(totGMes), `${gMes.length} lançamento(s)`) +
    kpi('meta', 'Saldo do mês', (saldoMes >= 0 ? '+ ' : '− ') + brl(Math.abs(saldoMes)),
        'recebido − gastos', saldoMes >= 0 ? ' is-pos' : ' is-neg');
  icones(kpiEl);

  ajustarValores(fin);
  ajustarValores(kpiEl);

  renderMeta(d, totMes);
  renderGrafico(d);
  renderPendencias(d);
  renderContadoresMenu(d);
  renderVendasRecentes(va);
}

/* ============================================================
   PENDENCIAS
   ============================================================ */
function renderPendencias(d) {
  const el = document.getElementById('dash-cond-alert');
  if (!el) return;

  const condAts   = (d.condicionais || []).filter(c => c.status === 'aberto' && c.prazo && c.prazo < hoje());
  const condAbert = (d.condicionais || []).filter(c => c.status === 'aberto');
  const fiadoPend = d.vendas.filter(v => v.pag === 'Fiado' && !v.cancelada && saldoFiado(v) > 0.001);
  const fiadoSaldo = fiadoPend.reduce((s, v) => s + saldoFiado(v), 0);
  const encAtras  = (d.encomendas || []).filter(e => e.status === 'aguardando' && e.prazo && e.prazo < hoje());
  const encChegou = (d.encomendas || []).filter(e => e.status === 'chegou');

  const itens = [];
  const item = (tom, ic, titulo, detalhe, destino) => itens.push(
    `<a class="mc-alert-item" onclick="navTo('${destino}')" style="cursor:pointer">
      <span class="mc-alert-item__icon tone-${tom}"><i data-i="${ic}"></i></span>
      <span class="mc-alert-item__text"><b>${titulo}</b><small>${detalhe}</small></span>
      <i data-i="seta"></i>
    </a>`);

  if (condAts.length) {
    const nomes = [...new Set(condAts.map(c => c.cli))].slice(0, 3).join(', ');
    item('danger', 'alerta', `${condAts.length} condicional(is) atrasada(s)`, nomes, 'condicionais');
  } else if (condAbert.length) {
    item('info', 'condicional', `${condAbert.length} condicional(is) em aberto`, 'Peças fora da loja', 'condicionais');
  }
  if (encAtras.length) {
    const nomes = [...new Set(encAtras.map(e => e.cli))].slice(0, 3).join(', ');
    item('danger', 'pacote', `${encAtras.length} encomenda(s) atrasada(s)`, nomes, 'encomendas');
  }
  if (fiadoPend.length) {
    item('warning', 'caderneta', `${brl(fiadoSaldo)} a receber no fiado`,
         `${fiadoPend.length} cliente(s)`, 'fiado');
  }
  if (encChegou.length) {
    item('info', 'chegou', `${encChegou.length} encomenda(s) chegaram`, 'Avise as clientes', 'encomendas');
  }

  el.innerHTML = itens.length
    ? `<div class="mc-card">
         <div class="mc-card__head"><h3>Pendências</h3><span class="mc-badge mc-badge--danger">${itens.length}</span></div>
         <div class="mc-alerts">${itens.join('')}</div>
       </div>`
    : `<div class="mc-card">
         <div class="mc-card__head"><h3>Pendências</h3></div>
         <div class="mc-card__body"><p class="mc-hint" style="margin:0">Nada pendente por aqui. Tudo em dia.</p></div>
       </div>`;
  icones(el);
}

/* Contadores de atraso ao lado do item do menu. */
function renderContadoresMenu(d) {
  const marcar = (id, qtd) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = qtd;
    el.hidden = !qtd;
  };
  marcar('nav-cond-atraso',
    (d.condicionais || []).filter(c => c.status === 'aberto' && c.prazo && c.prazo < hoje()).length);
  marcar('nav-enc-atraso',
    (d.encomendas || []).filter(e => e.status === 'aguardando' && e.prazo && e.prazo < hoje()).length);
}

/* ============================================================
   VENDAS RECENTES
   ============================================================ */
function renderVendasRecentes(va) {
  const rec = [...va].sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))).slice(0, 6);
  const cnt = document.getElementById('dash-cnt');
  if (cnt) cnt.textContent = `${rec.length} recentes`;

  const el = document.getElementById('dash-recent');
  if (!rec.length) {
    el.innerHTML = `<div class="mc-empty">
      <i data-i="sacola"></i>
      <b>Nenhuma venda ainda</b>
      <span>Registre a primeira venda e ela aparece aqui.</span>
    </div>`;
    icones(el);
    return;
  }

  el.innerHTML = `<div class="mc-table-wrap"><table class="mc-table">
    <thead><tr><th>Data</th><th>Cliente</th><th>Produto</th><th>Pagamento</th><th class="r">Total</th></tr></thead>
    <tbody>${rec.map(v => {
      const it = (v.itens && v.itens.length) ? v.itens[0] : { nomeProd: v.nomeProd, tam: v.tam, cor: v.cor };
      const extras = (v.itens && v.itens.length > 1) ? ` <small class="mc-muted">+${v.itens.length - 1}</small>` : '';
      return `<tr>
        <td class="mc-num mc-muted">${fdtCurto(v.data)}</td>
        <td class="strong">${v.cli || 'Balcão'}</td>
        <td>${celulaProduto(it.nomeProd, it.tam, it.cor)}${extras}</td>
        <td>${badgePag(v.pag, v.parcelas)}</td>
        <td class="num strong">${brl(vTotal(v))}</td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
  icones(el);
}

/* ============================================================
   META DO MES
   ============================================================ */
let _editandoMeta = false;

function renderMeta(d, totMes) {
  const el = document.getElementById('dash-meta');
  if (!el) return;
  const meta = parseFloat(d.meta) || 0;
  const mesNome = new Date().toLocaleDateString('pt-BR', { month: 'long' });

  if (_editandoMeta) {
    el.className = 'mc-card mc-goal';
    el.innerHTML = `
      <div class="mc-stack">
        <span class="mc-eyebrow">Meta de ${mesNome}</span>
        <label class="mc-field">
          <span class="mc-label">Quanto você quer vender neste mês</span>
          <input class="mc-input" type="number" id="meta-input" min="0" step="0.01"
            value="${meta || ''}" placeholder="Ex: 10000"
            onkeydown="if(event.key==='Enter')salvarMeta();if(event.key==='Escape')cancelarMetaEdit()">
        </label>
        <div class="mc-row" style="gap:8px">
          <button class="mc-btn mc-btn--ink mc-btn--sm" onclick="salvarMeta()">Salvar meta</button>
          <button class="mc-btn mc-btn--ghost mc-btn--sm" onclick="cancelarMetaEdit()">Cancelar</button>
        </div>
      </div>`;
    setTimeout(() => { const i = document.getElementById('meta-input'); if (i) { i.focus(); i.select(); } }, 30);
    return;
  }

  if (meta <= 0) {
    el.className = 'mc-card mc-goal is-empty';
    el.innerHTML = `
      <div class="mc-stack">
        <span class="mc-eyebrow">Meta de ${mesNome}</span>
        <p class="mc-hint" style="margin:0">Defina uma meta para acompanhar o mês de relance.</p>
        <div><button class="mc-btn mc-btn--ghost mc-btn--sm" onclick="editarMeta()"><i data-i="meta"></i>Definir meta</button></div>
      </div>`;
    icones(el);
    return;
  }

  const pct = Math.min((totMes / meta) * 100, 100);
  const atingiu = totMes >= meta;
  const falta = Math.max(0, meta - totMes);
  const dias = diasRestantesMes();

  el.className = 'mc-card mc-goal' + (atingiu ? ' is-done' : '');
  el.innerHTML = `
    <div class="mc-goal__top">
      <div class="mc-stack">
        <span class="mc-eyebrow">${atingiu ? 'Meta de ' + mesNome + ' batida' : 'Meta de ' + mesNome}</span>
        ${valorMc(totMes, 'l')}
        <span class="mc-muted" style="font-size:13px">
          de ${brl(meta)}${atingiu ? '' : ` · faltam <b style="color:var(--ink)">${brl(falta)}</b>`}
        </span>
      </div>
      <span class="mc-goal__pct">${atingiu ? '<i data-i="trofeu"></i>' : pct.toFixed(0) + '%'}</span>
    </div>
    <div class="mc-progress mc-progress--goal"><span style="width:${pct.toFixed(1)}%"></span></div>
    <div class="mc-row" style="justify-content:space-between">
      <span class="mc-muted" style="font-size:13px">${dias === 0 ? 'último dia do mês' : `${dias} dia(s) restante(s)`}</span>
      <button class="mc-btn mc-btn--quiet mc-btn--sm" onclick="editarMeta()"><i data-i="editar"></i>Alterar</button>
    </div>`;
  icones(el);
}

function editarMeta() { _editandoMeta = true; renderDash(); }
function cancelarMetaEdit() { _editandoMeta = false; renderDash(); }
function salvarMeta() {
  const v = parseFloat(document.getElementById('meta-input').value) || 0;
  const dd = dados();
  dd.meta = v > 0 ? v : 0;
  salvar(dd);
  _editandoMeta = false;
  toast(v > 0 ? `Meta de ${brl(v)} definida` : 'Meta removida');
  renderDash();
}

/* ============================================================
   GRAFICO DE FATURAMENTO
   ============================================================ */
function renderGrafico(d) {
  const meses = u6m();
  const atual = mesAtual();
  const va = d.vendas.filter(v => !v.cancelada);
  const tots = {};
  meses.forEach(m => tots[m] = 0);
  va.forEach(v => gerarParcelas(v, null).forEach(p => { if (tots[p.mes] !== undefined) tots[p.mes] += p.val; }));
  const maxV = Math.max(...Object.values(tots), 1);

  document.getElementById('bar-chart').innerHTML = meses.map(m => {
    const v = tots[m];
    const h = Math.max((v / maxV) * 100, v > 0 ? 3 : 0);
    return `<div class="mc-bar${m === atual ? ' is-current' : ''}">
      <div class="mc-bar__fill" style="height:${h.toFixed(1)}%"><span class="mc-bar__tip">${brl(v)}</span></div>
    </div>`;
  }).join('');

  document.getElementById('bar-labels').innerHTML = meses.map(m =>
    `<span class="${m === atual ? 'is-current' : ''}">${lblMesCurto(m)}</span>`
  ).join('');
}

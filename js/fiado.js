/* ============================================================
   FIADO
   ============================================================ */

function totalPagoFiado(v) {
  return (v.pagamentos||[]).reduce((s,p)=>s+p.valor,0);
}
function saldoFiado(v) { return Math.max(0, vTotal(v) - totalPagoFiado(v)); }
function liquidado(v)  { return saldoFiado(v)<=0.001; }

/* ============================================================
   SITUACAO DA CADERNETA

   Quatro estados, cada um com o seu selo. O que importa nao e so
   "deve ou nao deve": e ha quanto tempo nao entra dinheiro.
   ============================================================ */
function statusFiado(v) {
  if (liquidado(v)) return '<span class="mc-badge mc-badge--success"><i data-i="check"></i>Liquidado</span>';
  const pags = v.pagamentos || [];
  if (!pags.length) {
    const dias = Math.round((new Date(hoje()) - new Date(v.data)) / 86400000);
    return `<span class="mc-badge mc-badge--danger"><i data-i="alerta"></i>Sem pagamento · ${dias}d</span>`;
  }
  const ultima = pags.reduce((a,b)=>a.data>b.data?a:b);
  const dias = Math.round((new Date(hoje()) - new Date(ultima.data)) / 86400000);
  if (dias > 30) return `<span class="mc-badge mc-badge--warning"><i data-i="alerta"></i>${dias}d sem entrada</span>`;
  return `<span class="mc-badge">Em dia · última há ${dias}d</span>`;
}

/* As pilulas escrevem no select escondido, que continua sendo o lugar
   onde o filtro mora (e por onde os testes o mudam). */
function setFiltFiado(valor) {
  const sel = document.getElementById('fiado-filt');
  if (sel) sel.value = valor;
  renderFiado();
}

function renderFiltrosFiado(filt) {
  const el = document.getElementById('fiado-filtros');
  if (!el) return;
  const press = v => filt === v ? 'true' : 'false';
  el.innerHTML = `
    <button class="mc-filter" aria-pressed="${press('')}" onclick="setFiltFiado('')">Todos</button>
    <button class="mc-filter" aria-pressed="${press('pendente')}" onclick="setFiltFiado('pendente')">Pendentes</button>
    <button class="mc-filter" aria-pressed="${press('liquidado')}" onclick="setFiltFiado('liquidado')"><i data-i="check"></i>Liquidados</button>`;
  icones(el);
}

function renderFiado() {
  const d=dados();
  const busca=(document.getElementById('fiado-busca')?.value||'').toLowerCase();
  const filt=document.getElementById('fiado-filt')?.value||'';
  renderFiltrosFiado(filt);

  let lista=d.vendas.filter(v=>v.pag==='Fiado'&&!v.cancelada);
  if (busca) lista=lista.filter(v=>(v.cli||'').toLowerCase().includes(busca));
  if (filt==='pendente') lista=lista.filter(v=>!liquidado(v));
  if (filt==='liquidado') lista=lista.filter(v=>liquidado(v));
  // pendentes primeiro, liquidadas no fim; dentro de cada grupo, a mais nova em cima
  lista=[...lista].sort((a,b)=>{
    const la=liquidado(a)?1:0, lb=liquidado(b)?1:0;
    if (la!==lb) return la-lb;
    return b.data>a.data?1:-1;
  });

  /* ---- faixa financeira ---- */
  const totGeral=lista.reduce((s,v)=>s+vTotal(v),0);
  const totPago=lista.reduce((s,v)=>s+totalPagoFiado(v),0);
  const totSaldo=lista.reduce((s,v)=>s+saldoFiado(v),0);
  const pctGeral=totGeral>0?(totPago/totGeral)*100:0;

  const celula=(icone,rotulo,valor,heroi)=>`
    <div class="mc-ledger__cell${heroi?' is-hero':''}">
      <span class="mc-ledger__label"><i data-i="${icone}"></i><span class="mc-eyebrow">${rotulo}</span></span>
      ${valor}
    </div>`;

  const resumo=document.getElementById('fiado-resumo');
  resumo.innerHTML=
    celula('caderneta','Total fiado', valorMc(totGeral,'xl')) +
    celula('check','Total recebido', valorMc(totPago,'xl')) +
    celula('historico','A receber', valorMc(totSaldo,'xl'), true) +
    celula('relatorio','% recebido', `<span class="mc-money mc-money--xl">${pctGeral.toFixed(0)}%</span>`);
  icones(resumo);
  if (typeof ajustarValores==='function') ajustarValores(resumo);

  /* ---- cadernetas ---- */
  const el=document.getElementById('fiado-lista');
  if (!lista.length) {
    el.innerHTML=`<div class="mc-card"><div class="mc-empty">
      <div class="mc-empty__art"><i data-i="${busca||filt?'busca':'caderneta'}"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>${busca||filt?'Nenhum resultado':'Nenhuma venda no fiado'}</h4>
      <p>${busca||filt?'Troque a busca ou o filtro para ver as outras.':'Um fiado nasce quando você registra uma venda com pagamento Fiado.'}</p>
      ${busca||filt
        ? `<button class="mc-btn mc-btn--ghost" onclick="limparFiltrosFiado()">Limpar busca e filtros</button>`
        : `<button class="mc-btn mc-btn--ghost" onclick="navTo('venda')"><i data-i="sacola"></i>Ir para Nova venda</button>`}
    </div></div>`;
    icones(el);
    return;
  }

  el.innerHTML=`<div class="mc-grid-2" style="gap:var(--space-6);align-items:start">${lista.map(v=>{
    const tot=vTotal(v), pago=totalPagoFiado(v), saldo=saldoFiado(v);
    const pct=tot>0?Math.min((pago/tot)*100,100):0;
    const liq=liquidado(v);
    const pags=v.pagamentos||[];
    const itensStr=(v.itens&&v.itens.length?v.itens:([{nomeProd:v.nomeProd,tam:v.tam,cor:v.cor}]))
      .map(it=>`${it.nomeProd}${it.tam?' '+it.tam:''}${it.cor?' '+it.cor:''}`).join(' + ');
    const ultima=pags.length?pags.reduce((a,b)=>a.data>b.data?a:b):null;

    return `<article class="mc-tab${liq?' is-settled':''}">
      <div class="mc-tab__head">
        <div>
          <h3 class="mc-tab__who">${v.cli}</h3>
          <div class="mc-tab__meta">${fdtCurto(v.data)} · ${itensStr}</div>
          ${v.obs?`<div class="mc-tab__meta" style="font-style:italic">“${v.obs}”</div>`:''}
        </div>
        ${statusFiado(v)}
      </div>

      <div class="mc-tab__sum">
        <span class="mc-eyebrow">Total da venda</span>
        ${valorMc(tot,'l')}
      </div>

      <div class="mc-tab__bar">
        <div class="mc-progress mc-progress--success mc-progress--thin"><span style="width:${pct.toFixed(0)}%"></span></div>
      </div>

      <div class="mc-tab__split">
        <span>Recebido <b>${brl(pago)}</b></span>
        <span>Saldo <b>${brl(saldo)}</b></span>
      </div>

      <ul class="mc-tab__entries">${pags.map((pg,i)=>`
        <li class="mc-tab__entry">
          <span class="d">${fdtCurto(pg.data)}</span>
          <span class="o">${pg.forma?badgePag(pg.forma):''}${pg.obs?(pg.forma?' · ':'')+pg.obs:''}</span>
          <span class="v">+ ${brl(pg.valor)}</span>
          <button class="is-edit" aria-label="Editar entrada" title="Editar entrada" onclick="editarPagFiado('${v.id}',${i})"><i data-i="editar"></i></button>
          <button aria-label="Remover entrada" title="Remover entrada" onclick="excluirPagFiado('${v.id}',${i})"><i data-i="lixeira"></i></button>
        </li>`).join('')}</ul>

      <div class="mc-tab__foot">
        ${liq
          ? `<span class="mc-stamp"><i data-i="check" style="width:14px;height:14px"></i>Liquidado</span>
             <span class="mc-muted" style="font-size:13px">${ultima?`quitado em ${fdtCurto(ultima.data)}`:''}</span>`
          : `<span class="mc-tab__due"><i data-i="historico" style="width:16px;height:16px"></i>Faltam ${brl(saldo)}</span>
             <button class="mc-btn mc-btn--ink mc-btn--sm" onclick="abrirPagFiado('${v.id}')"><i data-i="carteira"></i>Registrar entrada</button>`}
      </div>
    </article>`;
  }).join('')}</div>`;
  icones(el);
  if (typeof ajustarValores==='function') ajustarValores(el);
}

function limparFiltrosFiado() {
  const b=document.getElementById('fiado-busca'); if (b) b.value='';
  const f=document.getElementById('fiado-filt'); if (f) f.value='';
  renderFiado();
}

let _fiadoVendaId=null;
let _fiadoPagIdx=null;   // null = entrada nova; numero = editando aquela entrada

/* Quanto ainda cabe de entrada nesta venda. Ao EDITAR, o valor antigo da
   propria entrada nao conta como pago, senao nunca daria para aumenta-lo. */
function saldoDisponivelFiado(v, idxEditando) {
  const pagos=(v.pagamentos||[]).reduce((s,p,i)=> i===idxEditando ? s : s+(parseFloat(p.valor)||0), 0);
  return Math.max(0, vTotal(v)-pagos);
}

function abrirPagFiado(vendaId) {
  _fiadoVendaId=vendaId;
  _fiadoPagIdx=null;
  const d=dados(), v=d.vendas.find(x=>x.id===vendaId);
  if (!v) return;
  document.getElementById('fp-data').value=hoje();
  document.getElementById('fp-val').value='';
  document.getElementById('fp-forma').value='';
  document.getElementById('fp-obs').value='';
  document.getElementById('fiado-mo-ttl').textContent='Registrar entrada';
  document.getElementById('fiado-mo-btn').innerHTML='<i data-i="carteira"></i>Registrar';
  prepararFiadoMo(v);
}

function editarPagFiado(vendaId, idx) {
  const d=dados(), v=d.vendas.find(x=>x.id===vendaId);
  const pg=v&&v.pagamentos&&v.pagamentos[idx];
  if (!pg) return;
  _fiadoVendaId=vendaId;
  _fiadoPagIdx=idx;
  document.getElementById('fp-data').value=pg.data||hoje();
  document.getElementById('fp-val').value=pg.valor;
  document.getElementById('fp-forma').value=pg.forma||'';
  document.getElementById('fp-obs').value=pg.obs||'';
  document.getElementById('fiado-mo-ttl').textContent='Editar entrada';
  document.getElementById('fiado-mo-btn').innerHTML='<i data-i="check"></i>Salvar';
  prepararFiadoMo(v);
}

/* Parte comum das duas aberturas do modal: quem e, e o bloco com o
   saldo devedor (ocre) e o que ja foi pago (salvia). */
function prepararFiadoMo(v) {
  document.getElementById('fiado-mo-sub').textContent=`${v.cli} · fiado de ${fdt(v.data)}`;
  const disp=saldoDisponivelFiado(v, _fiadoPagIdx);
  document.getElementById('fiado-mo-saldo').innerHTML=`
    <div class="mc-stack">
      <span class="mc-eyebrow">${_fiadoPagIdx===null?'Saldo devedor':'Pode lançar até'}</span>
      <b style="color:var(--warning)">${brl(disp)}</b>
    </div>
    <div class="mc-stack">
      <span class="mc-eyebrow">Já pago</span>
      <b style="color:var(--success)">${brl(totalPagoFiado(v))}</b>
    </div>`;
  alertaFiado('');
  const mo=document.getElementById('fiado-mo');
  mo.classList.add('open');
  icones(mo);
}

/* Aviso dentro do modal, acima dos botoes. */
function alertaFiado(html, tipo='danger') {
  const el=document.getElementById('fiado-mo-alert');
  if (!el) return;
  if (!html) { el.innerHTML=''; return; }
  el.innerHTML=`<div class="mc-callout mc-callout--${tipo}"><i data-i="alerta"></i><span>${html}</span></div>`;
  icones(el);
}

function fecharFiadoMo() {
  document.getElementById('fiado-mo').classList.remove('open');
  alertaFiado('');
  _fiadoVendaId=null;
  _fiadoPagIdx=null;
}

function salvarPagFiado() {
  const data=document.getElementById('fp-data').value;
  const valor=parseFloat(document.getElementById('fp-val').value)||0;
  const forma=document.getElementById('fp-forma').value;
  const obs=document.getElementById('fp-obs').value.trim();
  if (!data) { alertaFiado('<b>Falta a data.</b> Informe quando o pagamento entrou.'); return; }
  if (valor<=0) { alertaFiado('<b>Valor inválido.</b> Precisa ser maior que zero.'); return; }
  const dd=dados(), v=dd.vendas.find(x=>x.id===_fiadoVendaId);
  if (!v) return;
  if (!v.pagamentos) v.pagamentos=[];

  const editando=_fiadoPagIdx!==null;
  if (editando && !v.pagamentos[_fiadoPagIdx]) { fecharFiadoMo(); renderFiado(); return; }

  const disp=saldoDisponivelFiado(v, editando?_fiadoPagIdx:null);
  if (valor>disp+0.001) {
    alertaFiado(`<b>Valor acima do saldo.</b> Esta conta aceita no máximo ${brl(disp)}.`);
    return;
  }
  alertaFiado('');

  if (editando) {
    v.pagamentos[_fiadoPagIdx]={...v.pagamentos[_fiadoPagIdx], data, valor, forma, obs};
  } else {
    v.pagamentos.push({id:uid(),data,valor,forma,obs});
  }
  salvar(dd);
  fecharFiadoMo();
  toast(editando?'Entrada atualizada':'Entrada registrada', 'success', `${brl(valor)} · ${v.cli}`);
  renderFiado();
}

function excluirPagFiado(vendaId,idx) {
  abrirMo('🗑️','Remover a entrada?','Deseja remover este pagamento? O saldo será restaurado.','Remover','btn-d',()=>{
    const dd=dados(), v=dd.vendas.find(x=>x.id===vendaId);
    if (v&&v.pagamentos) { v.pagamentos.splice(idx,1); salvar(dd); toast('Entrada removida','warning'); renderFiado(); }
  });
}


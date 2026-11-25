/* ============================================================
   HISTÓRICO DE VENDAS

   A lista de tudo que a loja vendeu, com os filtros em cima, a
   faixa de numeros (mc-statline) no meio e a tabela embaixo.

   Uma venda nunca some: ela e estornada, fica riscada e a acao
   muda de "Estornar" para "Excluir". So a venda ja estornada
   pode ser apagada de verdade.
   ============================================================ */
function limparFiltHist() {
  ['h-ini','h-fim'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('h-pag').value='';
  document.getElementById('h-status').value='';
  renderHist();
}

function cancelarVenda(id) {
  const d=dados(), v=d.vendas.find(x=>x.id===id);
  // a venda que veio de uma encomenda nunca saiu do estoque: a loja
  // comprou aquela peca para aquela cliente. Prometer devolucao ali
  // seria mentira.
  const temEstoque=(v&&v.itens&&v.itens.length)
    ? v.itens.some(it=>it.prodId)
    : !!(v&&v.prodId);
  const msg=`Estornar a venda de "${v?.nomeProd}" para ${v?.cli}?`
    + (temEstoque?' As peças voltam para o estoque.':' Esta venda não baixou estoque, então nada volta para lá.');
  abrirMo('↩️','Estornar a venda?',msg,'Estornar','btn-w',()=>{
    const dd=dados(), vv=dd.vendas.find(x=>x.id===id);
    if (vv&&!vv.cancelada) {
      vv.cancelada=true;
      const itens = (vv.itens&&vv.itens.length) ? vv.itens
                  : [{prodId:vv.prodId, cor:vv.cor, tam:vv.tam, qtd:vv.qtd||1}];
      itens.forEach(it=>{
        const p=dd.produtos.find(p=>p.id===it.prodId);
        if (p) moverEstoque(p, it.cor, it.tam, it.qtd);
      });
      salvar(dd);
      toast('Venda estornada', 'warning', temEstoque?'As peças voltaram para o estoque':vv.cli);
      renderHist();
    }
  });
}

function excluirVenda(id) {
  const d=dados(), v=d.vendas.find(x=>x.id===id);
  if (!v?.cancelada) return;
  abrirMo('🗑️','Excluir a venda estornada?',
    `A venda de "${v.nomeProd}" para ${v.cli} sai do histórico para sempre. Não dá para desfazer.`,
    'Excluir','btn-d',()=>{
      const dd=dados();
      dd.vendas=dd.vendas.filter(x=>x.id!==id);
      salvar(dd); toast('Venda excluída','warning', v.cli); renderHist();
    });
}

/* Uma peca por linha: "Vestido midi linho · M · Caramelo". */
function histItens(v) {
  const linha=(nome,tam,cor,qtd,desc)=>{
    const partes=[nome||'—', tam||'—', cor].filter(Boolean).join(' · ');
    const vezes=qtd>1?` ×${qtd}`:'';
    const dsc=desc>0?` <span class="is-disc">− ${brl(desc)}</span>`:'';
    return `<span>${partes}${vezes}${dsc}</span>`;
  };
  if (v.itens&&v.itens.length) {
    const um=v.itens.length===1;
    return `<div class="cell-stack">${v.itens.map(it=>
      linha(it.nomeProd, it.tam, it.cor, um?1:it.qtd, it.desc)).join('')}</div>`;
  }
  return `<div class="cell-stack">${linha(v.nomeProd, v.tam, v.cor, 1, 0)}</div>`;
}

function histQtd(v) {
  if (v.itens&&v.itens.length) return v.itens.reduce((s,it)=>s+it.qtd,0);
  return v.qtd||1;
}

/* A celula do total empilha ate tres linhas: o valor, o desconto e o
   parcelamento. */
function histTotal(v) {
  const linhas=[`<span class="total strong">${brl(vTotal(v))}</span>`];

  const desc=vDescontoTotal(v);
  if (desc>0) linhas.push(`<small class="is-disc">− ${brl(desc)} desc. (de ${brl(vBruto(v))})</small>`);

  const parc=parseInt(v.parcelas)||1;
  if ((v.pag==='Cartão de Crédito'||v.pag==='Fiado')&&parc>1)
    linhas.push(`<small>${parc}× de ${brl(vTotal(v)/parc)}</small>`);

  return `<div class="cell-stack">${linhas.join('')}</div>`;
}

function renderHist() {
  const d=dados();
  const ini=document.getElementById('h-ini').value;
  const fim=document.getElementById('h-fim').value;
  const pag=document.getElementById('h-pag').value;
  const status=document.getElementById('h-status').value;
  const filtrando=!!(ini||fim||pag||status);

  let lista=[...d.vendas].sort((a,b)=>b.data>a.data?1:-1);
  if (ini) lista=lista.filter(v=>v.data>=ini);
  if (fim) lista=lista.filter(v=>v.data<=fim);
  if (pag) lista=lista.filter(v=>v.pag===pag);
  if (status==='ativa') lista=lista.filter(v=>!v.cancelada);
  if (status==='cancelada') lista=lista.filter(v=>v.cancelada);

  const ativas=lista.filter(v=>!v.cancelada);
  const canceladas=lista.length-ativas.length;
  const totP=ativas.reduce((s,v)=>s+vTotal(v),0);

  const stats=document.getElementById('hist-stats');
  stats.innerHTML=`
    <span><i data-i="recibo"></i><b>${lista.length}</b> venda(s)</span>
    <span><i data-i="check"></i><b>${ativas.length}</b> ativa(s)</span>
    <span><i data-i="fechar"></i><b>${canceladas}</b> cancelada(s)</span>
    <span style="margin-left:auto"><i data-i="dinheiro"></i><b>${brl(totP)}</b></span>`;
  icones(stats);

  const el=document.getElementById('hist-table');
  if (!lista.length) {
    el.innerHTML=`<div class="mc-empty">
      <div class="mc-empty__art"><i data-i="${filtrando?'busca':'historico'}"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>${filtrando?'Nenhuma venda neste filtro':'Nenhuma venda ainda'}</h4>
      <p>${filtrando?'Solte os filtros para ver o resto do histórico.':'Assim que você registrar a primeira venda, ela aparece aqui.'}</p>
      ${filtrando?`<button class="mc-btn mc-btn--ghost" onclick="limparFiltHist()">Limpar os filtros</button>`:''}
    </div>`;
    icones(el);
    return;
  }

  el.innerHTML=`<div class="mc-table-wrap"><table class="mc-table">
    <thead><tr>
      <th>Data</th><th>Cliente</th><th>Produto(s)</th>
      <th class="r">Qtd</th><th class="r">Total</th>
      <th>Pagamento</th><th>Status</th><th class="r">Ação</th>
    </tr></thead>
    <tbody>${lista.map(v=>`<tr class="${v.cancelada?'is-cancelled':''}">
      <td class="mc-num mc-muted">${fdtCurto(v.data)}</td>
      <td><div class="cell-stack">
        <span class="strong">${v.cli}</span>
        ${v.obs?`<small style="font-style:italic">“${v.obs}”</small>`:''}
      </div></td>
      <td>${histItens(v)}</td>
      <td class="num">${histQtd(v)}</td>
      <td class="num">${histTotal(v)}</td>
      <td>${badgePag(v.pag, v.parcelas)}</td>
      <td>${v.cancelada
        ? '<span class="mc-badge mc-badge--solid">Cancelada</span>'
        : '<span class="mc-badge mc-badge--success"><i data-i="check"></i>Ativa</span>'}</td>
      <td class="r">${v.cancelada
        ? `<button class="mc-btn mc-btn--danger-ghost mc-btn--sm" onclick="excluirVenda('${v.id}')"><i data-i="lixeira"></i>Excluir</button>`
        : `<button class="mc-btn mc-btn--ghost mc-btn--sm" onclick="cancelarVenda('${v.id}')"><i data-i="estornar"></i>Estornar</button>`}</td>
    </tr>`).join('')}</tbody></table></div>`;

  icones(el);
}

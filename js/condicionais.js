/* ============================================================
   CONDICIONAIS

   Peca que a cliente leva para provar em casa. Sai do estoque na
   saida e volta na devolucao; se virar venda, nao baixa de novo.
   O desenho: formulario com mini-carrinho em cima, lista embaixo
   com as pilulas de filtro no cabecalho do card.
   ============================================================ */
let condCarrinho = [];   // [{prodId,nomeProd,tam,cor,qtd,val}]
let editCondId   = null;
let _condResolId = null;

/* Dois lugares de aviso, cada um junto do botao que resolve:
   'item' fica acima do mini-carrinho, 'final' acima de Registrar. */
function alertaCond(onde, tipo, html) {
  const el = document.getElementById(onde === 'final' ? 'cond-alert-final' : 'cond-alert');
  if (!el) return;
  if (!html) { el.innerHTML = ''; return; }
  const ic = tipo === 'success' ? 'check' : (tipo === 'info' ? 'info' : 'alerta');
  el.innerHTML = `<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

function limparAlertasCond() {
  alertaCond('item','danger','');
  alertaCond('final','danger','');
}

/* Titulo do card e texto do botao mudam entre registrar e editar. */
function modoFormCond(editando) {
  const ttl = document.getElementById('cond-form-ttl');
  const bt  = document.getElementById('btn-salvar-cond');
  const cc  = document.getElementById('btn-cancel-cond');
  if (ttl) ttl.textContent = editando ? 'Editar condicional' : 'Nova condicional';
  if (bt)  bt.innerHTML = editando
    ? '<i data-i="check"></i>Salvar alterações'
    : '<i data-i="condicional"></i>Registrar condicional';
  if (cc)  cc.style.display = editando ? 'inline-flex' : 'none';
  if (bt)  icones(bt.parentElement);
}

function initCondicionais() {
  const dt=document.getElementById('cd-dt');
  if (dt) dt.textContent=new Date().toLocaleDateString('pt-BR',
    { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  document.getElementById('cd-data').value = hoje();
  // prazo default: 7 days from now
  const p = new Date(); p.setDate(p.getDate()+7);
  document.getElementById('cd-prazo').value = p.toISOString().slice(0,10);
  const sel = document.getElementById('cd-prod');
  sel.innerHTML = '<option value="">Selecionar produto...</option>';
  // uma linha por cor: o valor carrega "idDoProduto||cor"
  [...dados().produtos].sort((a,b)=>(a.num||9e9)-(b.num||9e9)).forEach(p=>{
    prodVariacoes(p).forEach(v=>{
      const un=v.tamanhos.reduce((s,t)=>s+t.qtd,0);
      if (un<=0) return;
      const o=document.createElement('option');
      o.value=p.id+'||'+(v.cor||'');
      o.textContent=`#${p.num||"?"} · ${p.nome}${v.cor?' · '+v.cor:''} (${un} un.)`;
      sel.appendChild(o);
    });
  });
  document.getElementById('cd-tam').innerHTML='<option value="">—</option>';
  renderCondCarrinho();
  renderCondicionais();
}

// lê o "idDoProduto||cor" do seletor
function condSelecionado() {
  const raw=document.getElementById('cd-prod').value;
  if (!raw) return null;
  const [id,cor]=raw.split('||');
  const p=dados().produtos.find(x=>x.id===id);
  return p ? {p, cor:cor||''} : null;
}

function aoSelecionarCondProd() {
  const sel=condSelecionado();
  const ts=document.getElementById('cd-tam');
  ts.innerHTML='<option value="">Selecionar...</option>';
  if (sel) {
    const {p,cor}=sel;
    document.getElementById('cd-val').value=p.preco;
    document.getElementById('cd-qtd').value=1;
    const tams=prodTamanhos(p,cor).filter(t=>t.qtd>0);
    tams.forEach(t=>{
      const o=document.createElement('option'); o.value=t.tam; o.textContent=`${t.tam} (${t.qtd} un.)`; ts.appendChild(o);
    });
    if (tams.length===1) ts.value=tams[0].tam;
    atualizarCondEstInfo();
  } else {
    document.getElementById('cd-val').value='';
    document.getElementById('cd-est-info').textContent='';
  }
}

function atualizarCondEstInfo() {
  const sel=condSelecionado(), tam=document.getElementById('cd-tam').value;
  if (!sel||!tam) { document.getElementById('cd-est-info').textContent=''; return; }
  document.getElementById('cd-est-info').textContent=`Estoque: ${estoqueDe(sel.p, sel.cor, tam)} un.`;
}

function adicionarCondItem() {
  const selc=condSelecionado();
  const prodId=selc?selc.p.id:'';
  const cor=selc?selc.cor:'';
  const tam=document.getElementById('cd-tam').value;
  const qtd=parseInt(document.getElementById('cd-qtd').value)||0;
  const val=parseFloat(document.getElementById('cd-val').value)||0;
  limparAlertasCond();
  if (!prodId) { alertaCond('item','danger','<b>Nenhum produto escolhido.</b> Selecione a peça na lista.'); return; }
  if (!tam) { alertaCond('item','danger','<b>Falta o tamanho.</b> Escolha um dos tamanhos disponíveis.'); return; }
  if (qtd<=0) { alertaCond('item','danger','<b>Quantidade inválida.</b> Precisa ser maior que zero.'); return; }
  if (val<=0) { alertaCond('item','danger','<b>Falta o valor unitário.</b> Informe quanto a peça vale.'); return; }
  const p=selc.p;
  const disp=estoqueDe(p, cor, tam);
  const jaNoCart=condCarrinho.filter(c=>c.prodId===prodId&&c.cor===cor&&c.tam===tam).reduce((s,c)=>s+c.qtd,0);
  if (disp < jaNoCart+qtd) {
    alertaCond('item','danger',`<b>Estoque insuficiente.</b> Só há ${disp} un. de ${p.nome}${cor?' '+cor:''} ${tam}${jaNoCart?` — ${jaNoCart} já nesta condicional`:''}.`);
    return;
  }
  condCarrinho.push({prodId,nomeProd:p.nome,tam,cor,qtd,val,custo:parseFloat(p.custo)||0});
  document.getElementById('cd-prod').value='';
  document.getElementById('cd-tam').innerHTML='<option value="">—</option>';
  document.getElementById('cd-qtd').value='1';
  document.getElementById('cd-val').value='';
  document.getElementById('cd-est-info').textContent='';
  renderCondCarrinho();
}

function removerCondItem(idx) { condCarrinho.splice(idx,1); renderCondCarrinho(); }

/* Mini-carrinho da condicional: as pecas que vao sair com a cliente.
   O total vai para o rodape do card, ao lado do botao. */
function renderCondCarrinho() {
  const el=document.getElementById('cond-cart-body');
  const tot=document.getElementById('cond-cart-tot');
  if (!el) return;

  const pecas=condCarrinho.reduce((s,it)=>s+it.qtd,0);
  const valor=condCarrinho.reduce((s,it)=>s+it.val*it.qtd,0);
  if (tot) tot.innerHTML=pecas
    ? `${pecas} ${pecas===1?'peça':'peças'} · <b style="color:var(--ink)">${brl(valor)}</b>`
    : '';

  if (!condCarrinho.length) {
    el.innerHTML=`<div class="mc-empty" style="padding:var(--space-8) var(--space-6)">
      <div class="mc-empty__art"><i data-i="condicional"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>Nenhuma peça ainda</h4>
      <p>Escolha a peça acima e clique em Adicionar.</p>
    </div>`;
    icones(el);
    return;
  }

  el.innerHTML=`<table class="mc-table mc-table--compact">
    <thead><tr><th>Produto</th><th>Tam</th><th>Cor</th><th class="r">Qtd</th><th class="r">Valor</th><th></th></tr></thead>
    <tbody>${condCarrinho.map((it,i)=>`<tr>
      <td><div class="mc-cell-product"><span class="strong">${it.nomeProd}</span></div></td>
      <td>${chipTam(it.tam)}</td>
      <td>${it.cor?chipCor(it.cor):'<span class="mc-muted">—</span>'}</td>
      <td class="num">${it.qtd}</td>
      <td class="num">${brl(it.val*it.qtd)}</td>
      <td><button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Remover" title="Remover" onclick="removerCondItem(${i})"><i data-i="fechar"></i></button></td>
    </tr>`).join('')}</tbody>
  </table>`;
  icones(el);
}

function salvarCondicional() {
  const cli=document.getElementById('cd-cli').value.trim();
  const data=document.getElementById('cd-data').value;
  const prazo=document.getElementById('cd-prazo').value;
  const obs=document.getElementById('cd-obs').value.trim();
  limparAlertasCond();
  if (!cli) { alertaCond('final','danger','<b>Falta a cliente.</b> Informe para quem as peças estão saindo.'); return; }
  if (!data||!prazo) { alertaCond('final','danger','<b>Faltam as datas.</b> Informe a saída e o prazo de retorno.'); return; }
  if (!condCarrinho.length) { alertaCond('final','danger','<b>Nenhuma peça adicionada.</b> Monte a condicional antes de registrar.'); return; }

  const dd=dados();
  // verify & deduct stock
  for (const it of condCarrinho) {
    const p=dd.produtos.find(x=>x.id===it.prodId);
    if (!p) { alertaCond('final','danger',`<b>Produto não encontrado.</b> "${it.nomeProd}" saiu do cadastro.`); return; }
    if (estoqueDe(p, it.cor, it.tam) < it.qtd) { alertaCond('final','danger',`<b>Estoque insuficiente.</b> ${it.nomeProd}${it.cor?' '+it.cor:''} ${it.tam} não tem ${it.qtd} un. disponíveis.`); return; }
  }
  for (const it of condCarrinho) {
    const p=dd.produtos.find(x=>x.id===it.prodId);
    moverEstoque(p, it.cor, it.tam, -it.qtd);
  }

  if (editCondId) {
    // editing: restore old stock first (already restored in editarCond)
    const i=dd.condicionais.findIndex(c=>c.id===editCondId);
    if (i!==-1) dd.condicionais[i]={...dd.condicionais[i],cli,data,prazo,obs,itens:[...condCarrinho]};
    toast('Condicional atualizada'); editCondId=null;
    modoFormCond(false);
  } else {
    dd.condicionais.push({id:uid(),cli,data,prazo,obs,status:'aberto',dataResol:null,itens:[...condCarrinho]});
    toast('Condicional registrada. Estoque reservado.','info');
  }
  salvar(dd); limparCond(); renderCondicionais();
  alertaCond('final','success','<b>Condicional salva.</b> As peças já saíram do estoque.');
  setTimeout(()=>alertaCond('final','success',''),4000);
}

function limparCond() {
  condCarrinho=[];
  ['cd-cli','cd-val','cd-obs'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('cd-prod').value='';
  document.getElementById('cd-tam').innerHTML='<option value="">—</option>';
  document.getElementById('cd-qtd').value='1';
  document.getElementById('cd-data').value=hoje();
  const p=new Date(); p.setDate(p.getDate()+7);
  document.getElementById('cd-prazo').value=p.toISOString().slice(0,10);
  document.getElementById('cd-est-info').textContent='';
  limparAlertasCond();
  renderCondCarrinho();
}

function cancelarCond() {
  editCondId=null;
  modoFormCond(false);
  limparCond();
}

function editarCond(id) {
  const dd=dados(), c=dd.condicionais.find(x=>x.id===id); if(!c||c.status!=='aberto') return;
  // devolve o estoque antes de reabrir a condicional para edição
  for (const it of c.itens) {
    const p=dd.produtos.find(x=>x.id===it.prodId); if(!p) continue;
    moverEstoque(p, it.cor, it.tam, it.qtd);
  }
  salvar(dd);
  editCondId=id;
  condCarrinho=c.itens.map(it=>({...it}));
  document.getElementById('cd-cli').value=c.cli;
  document.getElementById('cd-data').value=c.data;
  document.getElementById('cd-prazo').value=c.prazo;
  document.getElementById('cd-obs').value=c.obs||'';
  renderCondCarrinho();
  // repopulate product selector
  initCondicionais();
  modoFormCond(true);
  document.getElementById('cond-form-card').scrollIntoView({behavior:'smooth'});
}

function devolverCond(id) {
  const dd=dados(), c=dd.condicionais.find(x=>x.id===id); if(!c||c.status!=='aberto') return;
  abrirMo('↩️','Devolver condicional?',`Marcar condicional de "${c.cli}" como devolvida? O estoque será restaurado.`,'Confirmar','btn-w',()=>{
    const d2=dados(), c2=d2.condicionais.find(x=>x.id===id); if(!c2) return;
    c2.status='devolvido'; c2.dataResol=hoje();
    for (const it of c2.itens) {
      const p=d2.produtos.find(x=>x.id===it.prodId); if(!p) continue;
      moverEstoque(p, it.cor, it.tam, it.qtd);
    }
    salvar(d2); toast('Condicional devolvida. Estoque restaurado.','warning'); renderCondicionais();
  });
}

function resolverVendido(id) {
  _condResolId=id;
  document.getElementById('cond-data-venda').value=hoje();
  document.getElementById('cond-pag').value='';
  document.getElementById('cond-parcelas').value='1';
  document.getElementById('cond-parcelas-wrap').style.display='none';
  document.getElementById('cond-mo').classList.add('open');
}

function fecharCondMo() { document.getElementById('cond-mo').classList.remove('open'); _condResolId=null; }

function aoMudarCondPag() {
  const pag=document.getElementById('cond-pag').value;
  document.getElementById('cond-parcelas-wrap').style.display=(pag==='Fiado'||pag==='Cartão de Crédito')?'flex':'none';
}

function confirmarCondVendido() {
  const pag=document.getElementById('cond-pag').value;
  const data=document.getElementById('cond-data-venda').value;
  const parcelas=parseInt(document.getElementById('cond-parcelas').value)||1;
  if (!pag||!data) { toast('Preencha pagamento e data','error'); return; }
  const dd=dados(), cond=dd.condicionais.find(c=>c.id===_condResolId);
  if (!cond||cond.status!=='aberto') { fecharCondMo(); return; }
  const primeiro=cond.itens[0];
  const nomeRes=cond.itens.length===1?primeiro.nomeProd:`${primeiro.nomeProd} +${cond.itens.length-1}`;
  dd.vendas.push({
    id:uid(), cli:cond.cli, pag, obs:cond.obs||'', data, cancelada:false,
    parcelas: pag==='Cartão de Crédito' ? parcelas : 1,
    pagamentos: pag==='Fiado' ? [] : undefined,
    // garante o custo mesmo em condicionais antigas, que foram criadas sem ele
    itens:cond.itens.map(it=>({...it, custo: it.custo != null ? it.custo : (resolverCusto(it.prodId, it.nomeProd, dd.produtos) ?? 0)})),
    prodId:primeiro.prodId, nomeProd:nomeRes, tam:primeiro.tam, cor:primeiro.cor, qtd:primeiro.qtd, val:primeiro.val
  });
  cond.status='vendido'; cond.dataResol=data;
  salvar(dd); fecharCondMo();
  toast('Condicional convertida em venda');
  renderCondicionais();
}

function excluirCond(id) {
  const dd=dados(), c=dd.condicionais.find(x=>x.id===id);
  abrirMo('🗑️','Excluir condicional?',`Excluir condicional de "${c?.cli}"? ${c?.status==='aberto'?'O estoque será restaurado.':''}`,'Excluir','btn-d',()=>{
    const d2=dados(), c2=d2.condicionais.find(x=>x.id===id); if(!c2) return;
    if (c2.status==='aberto') {
      for (const it of c2.itens) {
        const p=d2.produtos.find(x=>x.id===it.prodId); if(!p) continue;
        moverEstoque(p, it.cor, it.tam, it.qtd);
      }
    }
    d2.condicionais=d2.condicionais.filter(x=>x.id!==id);
    salvar(d2); toast('Condicional excluída','warning'); renderCondicionais();
  });
}

let _filtCondAtual='';
function setFiltCond(f) { _filtCondAtual=f; renderCondicionais(); }

/* Pilulas de filtro no cabecalho do card. "Atrasados" e a unica que
   chama atencao, com o contador em vinho. */
function renderCondFiltros(atrasados) {
  const el=document.getElementById('cond-filtros');
  if (!el) return;
  const f=_filtCondAtual;
  const press=v=>f===v?'true':'false';
  el.innerHTML=`
    <button class="mc-filter" aria-pressed="${press('')}" onclick="setFiltCond('')">Todos</button>
    <button class="mc-filter" aria-pressed="${press('aberto')}" onclick="setFiltCond('aberto')"><span style="width:8px;height:8px;border-radius:50%;background:var(--warning)"></span>Em aberto</button>
    <button class="mc-filter mc-filter--alert" aria-pressed="${press('atrasado')}" onclick="setFiltCond('atrasado')"><i data-i="alerta"></i>Atrasados${atrasados?`<span class="n">${atrasados}</span>`:''}</button>
    <button class="mc-filter" aria-pressed="${press('vendido')}" onclick="setFiltCond('vendido')"><i data-i="check"></i>Vendidos</button>
    <button class="mc-filter" aria-pressed="${press('devolvido')}" onclick="setFiltCond('devolvido')"><i data-i="estornar"></i>Devolvidos</button>`;
  icones(el);
}

/* Selo de situacao da condicional. */
function condBadge(c) {
  if (c.status==='vendido')   return '<span class="mc-badge mc-badge--success"><i data-i="check"></i>Vendido</span>';
  if (c.status==='devolvido') return '<span class="mc-badge mc-badge--outline"><i data-i="estornar"></i>Devolvido</span>';
  return (c.prazo && c.prazo < hoje())
    ? '<span class="mc-badge mc-badge--danger"><i data-i="alerta"></i>Atrasada</span>'
    : '<span class="mc-badge mc-badge--warning"><span class="dot"></span>Em aberto</span>';
}

/* Pilula do prazo: quanto falta, ou quanto ja passou. So faz sentido
   enquanto a condicional esta aberta. */
function condPrazo(c) {
  if (c.status!=='aberto' || !c.prazo) return '<span class="mc-muted" style="font-size:13px">—</span>';
  const dias=Math.round((new Date(c.prazo)-new Date(hoje()))/86400000);
  if (dias<0) {
    const d=-dias;
    return `<span class="mc-due mc-due--late"><i data-i="alerta"></i>${d}d de atraso</span>`;
  }
  if (dias===0) return '<span class="mc-due mc-due--soon">vence hoje</span>';
  return `<span class="mc-due ${dias<=2?'mc-due--soon':'mc-due--ok'}">${dias}d restante${dias>1?'s':''}</span>`;
}

function renderCondicionais() {
  const dd=dados();
  let lista=[...dd.condicionais].sort((a,b)=>b.data>a.data?1:-1);
  const f=_filtCondAtual;
  if (f==='aberto') lista=lista.filter(c=>c.status==='aberto'&&(!c.prazo||c.prazo>=hoje()));
  else if (f==='atrasado') lista=lista.filter(c=>c.status==='aberto'&&c.prazo&&c.prazo<hoje());
  else if (f==='vendido') lista=lista.filter(c=>c.status==='vendido');
  else if (f==='devolvido') lista=lista.filter(c=>c.status==='devolvido');

  const atrasados=dd.condicionais.filter(c=>c.status==='aberto'&&c.prazo&&c.prazo<hoje()).length;
  renderCondFiltros(atrasados);

  const el=document.getElementById('cond-table');
  if (!lista.length) {
    el.innerHTML=`<div class="mc-empty">
      <div class="mc-empty__art"><i data-i="${f?'busca':'condicional'}"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>${f?'Nenhuma condicional neste filtro':'Nenhuma condicional'}</h4>
      <p>${f?'Troque o filtro para ver as outras.':'Monte a primeira no formulário acima quando uma cliente levar peças para provar.'}</p>
      ${f?`<button class="mc-btn mc-btn--ghost" onclick="setFiltCond('')">Ver todas</button>`:''}
    </div>`;
    icones(el);
    return;
  }

  el.innerHTML=`<div class="mc-table-wrap"><table class="mc-table">
    <thead><tr>
      <th>Saída</th><th>Prazo</th><th>Cliente</th><th>Itens</th>
      <th class="r">Total</th><th>Status</th><th class="r">Ações</th>
    </tr></thead>
    <tbody>${lista.map(c=>{
      const tot=c.itens.reduce((s,it)=>s+it.val*it.qtd,0);
      const aberto=c.status==='aberto';
      return `<tr${c.status==='devolvido'?' style="opacity:.6"':''}>
        <td class="mc-num mc-muted" title="${escAttr(fdt(c.data))}">${fdtCurto(c.data)}</td>
        <td><div class="cell-stack">
          <span class="mc-num">${fdtCurto(c.prazo)}</span>
          ${condPrazo(c)}
        </div></td>
        <td><div class="cell-stack">
          <span class="strong" style="white-space:nowrap">${c.cli}</span>
          ${c.obs?`<small style="font-style:italic">“${c.obs}”</small>`:''}
        </div></td>
        <td><div class="cell-stack">${c.itens.map(it=>
          `<span>${it.nomeProd} · ${it.tam}${it.cor?' · '+it.cor:''}${it.qtd>1?` · ${it.qtd} un.`:''}</span>`).join('')}</div></td>
        <td class="num strong">${brl(tot)}</td>
        <td>${condBadge(c)}</td>
        <td><div class="actions">
          ${aberto?`<button class="mc-btn mc-btn--ink mc-btn--sm" onclick="resolverVendido('${c.id}')"><i data-i="check"></i>Vendido</button>`:''}
          ${aberto?`<button class="mc-btn mc-btn--ghost mc-btn--icon mc-btn--sm" aria-label="Devolver" title="Devolver" onclick="devolverCond('${c.id}')"><i data-i="estornar"></i></button>`:''}
          ${aberto?`<button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Editar" title="Editar" onclick="editarCond('${c.id}')"><i data-i="editar"></i></button>`:''}
          <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Excluir" title="Excluir" onclick="excluirCond('${c.id}')"><i data-i="lixeira"></i></button>
        </div></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
  icones(el);
}

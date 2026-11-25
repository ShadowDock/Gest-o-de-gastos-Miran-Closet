/* ============================================================
   ENCOMENDAS

   Pedido de cliente: peca que a loja ainda nao tem e vai buscar.
   Cada encomenda e um ticket (CardEncomenda), a via do pedido que
   a loja guarda. O ciclo e aguardando -> chegou -> entregue, com
   cancelada como saida.

   O status "atrasada" nao existe gravado: e a encomenda que ainda
   esta aguardando e cujo prazo ja passou. Quem calcula isso e o
   statusRealEnc, e tanto o filtro quanto a ordem usam ele.
   ============================================================ */
let _filtEnc = '';
let _editEncId = null;

function initEncomendas() {
  if (!_editEncId) {
    document.getElementById('enc-data').value = hoje();
    const p = new Date(); p.setDate(p.getDate()+14);
    document.getElementById('enc-prazo').value = p.toISOString().slice(0,10);
  }
  renderEncomendas();
}

/* Aviso dentro do formulario, logo acima dos botoes. */
function alertaEnc(tipo, html) {
  const el = document.getElementById('enc-alert');
  if (!el) return;
  if (!html) { el.innerHTML = ''; return; }
  const ic = tipo === 'success' ? 'check' : (tipo === 'info' ? 'info' : 'alerta');
  el.innerHTML = `<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

/* Titulo do card e o botao mudam entre registrar e editar. */
function modoFormEnc(editando) {
  const ttl = document.getElementById('enc-form-ttl');
  const bt  = document.getElementById('btn-salvar-enc');
  const cc  = document.getElementById('btn-cancel-enc');
  if (ttl) ttl.textContent = editando ? 'Editar encomenda' : 'Nova encomenda';
  if (bt)  bt.innerHTML = editando
    ? '<i data-i="check"></i>Salvar alterações'
    : '<i data-i="pacote"></i>Registrar encomenda';
  if (cc)  cc.style.display = editando ? 'inline-flex' : 'none';
  if (bt)  icones(bt.parentElement);
}

/* O status que a tela mostra, com a atrasada separada da aguardando. */
function statusRealEnc(e) {
  if (e.status === 'entregue' || e.status === 'cancelada' || e.status === 'chegou') return e.status;
  return (e.prazo && e.prazo < hoje()) ? 'atrasada' : 'aguardando';
}

function setFiltEnc(f) {
  _filtEnc = f;
  renderEncomendas();
}

function renderFiltrosEnc(atrasadas) {
  const el = document.getElementById('enc-filtros');
  if (!el) return;
  const press = v => _filtEnc === v ? 'true' : 'false';
  el.innerHTML = `
    <button class="mc-filter" aria-pressed="${press('')}" onclick="setFiltEnc('')" id="fe-todos">Todos</button>
    <button class="mc-filter" aria-pressed="${press('aguardando')}" onclick="setFiltEnc('aguardando')" id="fe-aguardando"><span style="width:8px;height:8px;border-radius:50%;background:var(--warning)"></span>Aguardando</button>
    <button class="mc-filter mc-filter--alert" aria-pressed="${press('atrasada')}" onclick="setFiltEnc('atrasada')" id="fe-atrasada"><i data-i="alerta"></i>Atrasadas${atrasadas?`<span class="n">${atrasadas}</span>`:''}</button>
    <button class="mc-filter" aria-pressed="${press('chegou')}" onclick="setFiltEnc('chegou')" id="fe-chegou"><i data-i="chegou"></i>Chegou</button>
    <button class="mc-filter" aria-pressed="${press('entregue')}" onclick="setFiltEnc('entregue')" id="fe-entregue"><i data-i="check"></i>Entregues</button>
    <button class="mc-filter" aria-pressed="${press('cancelada')}" onclick="setFiltEnc('cancelada')" id="fe-cancelada"><i data-i="fechar"></i>Canceladas</button>`;
  icones(el);
}

/* Etiqueta de status. Atrasada e a unica que grita. */
function badgeEnc(e) {
  switch (statusRealEnc(e)) {
    case 'entregue':  return '<span class="mc-badge mc-badge--success"><i data-i="check"></i>Entregue</span>';
    case 'cancelada': return '<span class="mc-badge mc-badge--outline"><i data-i="fechar"></i>Cancelada</span>';
    case 'chegou':    return '<span class="mc-badge mc-badge--info"><i data-i="chegou"></i>Chegou na loja</span>';
    case 'atrasada':  return '<span class="mc-badge mc-badge--danger"><i data-i="alerta"></i>Atrasada</span>';
    default:          return '<span class="mc-badge mc-badge--warning"><span class="dot"></span>Aguardando</span>';
  }
}

/* Contador de prazo. Sai de cena quando a encomenda ja terminou. */
function prazoEnc(e) {
  if (e.status === 'entregue' || e.status === 'cancelada' || !e.prazo) return '';
  const dias = Math.round((new Date(e.prazo) - new Date(hoje())) / 86400000);
  if (dias < 0)   return `<span class="mc-due mc-due--late"><i data-i="alerta"></i>${-dias}d de atraso</span>`;
  if (dias === 0) return '<span class="mc-due mc-due--soon">vence hoje</span>';
  return `<span class="mc-due mc-due--ok">${dias}d p/ prazo</span>`;
}

/* Ordem da lista: atrasada na frente, depois o que esta em andamento,
   entregue e cancelada no fim. Dentro de cada grupo, a mais recente
   primeiro. */
const PESO_ENC = { atrasada: 0, aguardando: 1, chegou: 1, entregue: 2, cancelada: 3 };

function renderEncomendas() {
  const d = dados();
  const todas = d.encomendas || [];

  const atrasadas = todas.filter(e => statusRealEnc(e) === 'atrasada').length;
  renderFiltrosEnc(atrasadas);

  let lista = [...todas].sort((a,b) => {
    const pa = PESO_ENC[statusRealEnc(a)], pb = PESO_ENC[statusRealEnc(b)];
    if (pa !== pb) return pa - pb;
    return (b.data || '') > (a.data || '') ? 1 : -1;
  });
  if (_filtEnc) lista = lista.filter(e => statusRealEnc(e) === _filtEnc);

  const cnt = document.getElementById('enc-cnt');
  if (cnt) cnt.textContent = lista.length
    ? `${lista.length} ${lista.length === 1 ? 'encomenda' : 'encomendas'}`
    : '';

  const el = document.getElementById('enc-lista');
  if (!lista.length) {
    el.innerHTML = `<div class="mc-empty">
      <div class="mc-empty__art"><i data-i="${_filtEnc?'busca':'pacote'}"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>${_filtEnc?'Nenhuma encomenda neste filtro':'Nenhuma encomenda'}</h4>
      <p>${_filtEnc?'Troque o filtro para ver as outras.':'Registre a primeira no formulário acima quando uma cliente pedir uma peça que a loja não tem.'}</p>
      ${_filtEnc?`<button class="mc-btn mc-btn--ghost" onclick="setFiltEnc('')">Ver todas</button>`:''}
    </div>`;
    icones(el);
    return;
  }

  el.innerHTML = `<div class="mc-grid-2" style="gap:var(--space-6);align-items:start">${lista.map(e => {
    const st       = statusRealEnc(e);
    const isFinal  = st === 'entregue' || st === 'cancelada';
    const val      = parseFloat(e.val) || 0;
    const entrada  = parseFloat(e.entrada) || 0;
    const restante = Math.max(0, val - entrada);
    const qtd      = parseInt(e.qtd) || 1;
    const classe   = st === 'entregue' ? ' is-done' : (st === 'cancelada' ? ' is-cancelled' : '');

    return `<article class="mc-order${classe}">
      <div class="mc-order__top">
        <h3 class="mc-order__who">${e.cli}</h3>
        ${badgeEnc(e)}
        ${prazoEnc(e)}
        ${st==='entregue'&&e.pag?badgePag(e.pag,e.parcelas):''}
      </div>
      <div class="mc-order__meta">
        <span><i data-i="calendario"></i>Pedido ${fdtCurto(e.data)}</span>
        ${e.prazo?`<span><i data-i="pacote"></i>Prazo ${fdtCurto(e.prazo)}</span>`:''}
      </div>
      <div class="mc-order__cut"></div>
      <div class="mc-order__body">
        <div>
          <div class="mc-order__item">${e.desc}</div>
          <div class="mc-order__spec">
            ${e.cor?chipCor(e.cor):''}
            ${e.tam&&e.tam!=='—'?chipTam(e.tam):''}
            <span class="mc-muted" style="font-size:13px">${qtd} un.</span>
          </div>
          ${e.obs?`<div class="mc-order__note">“${e.obs}”</div>`:''}
        </div>
        ${val>0?`<div class="mc-order__value">
          ${valorMc(val,'l')}
          ${entrada>0?`<small>Sinal ${brl(entrada)} · Restante ${brl(restante)}</small>`:''}
        </div>`:''}
      </div>
      <div class="mc-order__actions">
        ${st==='aguardando'||st==='atrasada'?`<button class="mc-btn mc-btn--ink mc-btn--sm" onclick="mudarStatusEnc('${e.id}','chegou')"><i data-i="chegou"></i>Marcar como chegou</button>`:''}
        ${st==='chegou'?`<button class="mc-btn mc-btn--brand mc-btn--sm" onclick="entregarEncomenda('${e.id}')"><i data-i="check"></i>Marcar como entregue</button>`:''}
        ${!isFinal?`<button class="mc-btn mc-btn--quiet mc-btn--sm" onclick="editarEncomenda('${e.id}')"><i data-i="editar"></i>Editar</button>`:''}
        ${!isFinal?`<button class="mc-btn mc-btn--quiet mc-btn--sm" onclick="mudarStatusEnc('${e.id}','cancelada')">Cancelar</button>`:''}
        ${isFinal?`<button class="mc-btn mc-btn--quiet mc-btn--sm" onclick="excluirEncomenda('${e.id}')"><i data-i="lixeira"></i>Excluir</button>`:''}
      </div>
    </article>`;
  }).join('')}</div>`;

  icones(el);
  ajustarValores(el);
}

function salvarEncomenda() {
  const cli=document.getElementById('enc-cli').value.trim();
  const desc=document.getElementById('enc-desc').value.trim();
  const data=document.getElementById('enc-data').value;
  const prazo=document.getElementById('enc-prazo').value;
  const cor=document.getElementById('enc-cor').value.trim();
  const tam=document.getElementById('enc-tam').value;
  const qtd=parseInt(document.getElementById('enc-qtd').value)||1;
  const val=parseFloat(document.getElementById('enc-val').value)||0;
  const custo=parseFloat(document.getElementById('enc-custo').value)||0;
  const entrada=parseFloat(document.getElementById('enc-entrada').value)||0;
  const obs=document.getElementById('enc-obs').value.trim();
  alertaEnc('danger','');

  if (!cli||!desc||!data) {
    alertaEnc('danger','<b>Faltam dados.</b> Preencha cliente, descrição e data do pedido.');
    return;
  }
  if (entrada>val&&val>0) {
    alertaEnc('danger','<b>Entrada não pode ser maior que o valor combinado.</b> Confira os dois campos.');
    return;
  }

  const dd=dados();
  if (!dd.encomendas) dd.encomendas=[];
  if (_editEncId) {
    const i=dd.encomendas.findIndex(e=>e.id===_editEncId);
    if (i!==-1) dd.encomendas[i]={...dd.encomendas[i],cli,desc,data,prazo,cor,tam,qtd,val,custo,entrada,obs};
    _editEncId=null;
    modoFormEnc(false);
    salvar(dd); limparEncomenda(); renderEncomendas();
    toast('Encomenda atualizada', 'success', `${desc} · ${cli}`);
    return;
  }

  dd.encomendas.push({id:uid(),cli,desc,data,prazo,cor,tam,qtd,val,custo,entrada,obs,status:'aguardando'});
  salvar(dd); limparEncomenda(); renderEncomendas();
  toast('Encomenda registrada', 'success', `${desc} · ${cli}`);
}

function limparEncomenda() {
  ['enc-cli','enc-desc','enc-cor','enc-val','enc-custo','enc-entrada','enc-obs'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('enc-tam').value='';
  document.getElementById('enc-qtd').value='1';
  document.getElementById('enc-data').value=hoje();
  const p=new Date(); p.setDate(p.getDate()+14);
  document.getElementById('enc-prazo').value=p.toISOString().slice(0,10);
  alertaEnc('danger','');
}

function cancelarEncEdit() {
  _editEncId=null;
  modoFormEnc(false);
  limparEncomenda();
}

function editarEncomenda(id) {
  const d=dados(), e=(d.encomendas||[]).find(x=>x.id===id); if(!e) return;
  _editEncId=id;
  document.getElementById('enc-cli').value=e.cli||'';
  document.getElementById('enc-desc').value=e.desc||'';
  document.getElementById('enc-data').value=e.data||hoje();
  document.getElementById('enc-prazo').value=e.prazo||'';
  document.getElementById('enc-cor').value=e.cor||'';
  document.getElementById('enc-tam').value=e.tam||'';
  document.getElementById('enc-qtd').value=e.qtd||1;
  document.getElementById('enc-val').value=e.val||'';
  document.getElementById('enc-custo').value=e.custo||'';
  document.getElementById('enc-entrada').value=e.entrada||'';
  document.getElementById('enc-obs').value=e.obs||'';
  modoFormEnc(true);
  // o formulario e recolhivel: se estiver fechado, os campos preenchidos
  // ficariam escondidos
  const card=document.getElementById('enc-form-card');
  if (card) { card.open=true; card.scrollIntoView({behavior:'smooth',block:'start'}); }
  document.getElementById('enc-cli').focus();
}

/* Chegou e cancelada sao so uma troca de situacao. A entrega nao: ela
   mexe em dinheiro e tem caminho proprio, em entregarEncomenda. */
function mudarStatusEnc(id, novoStatus) {
  const msgs={
    chegou:  { ic:'📦', ttl:'A encomenda chegou?', msg:'A peça chegou na loja e já pode ser avisada à cliente.', btn:'Marcar como chegou', cls:'btn-p' },
    cancelada:{ ic:'⚠️', ttl:'Cancelar a encomenda?', msg:'A encomenda sai da fila e fica guardada como cancelada.', btn:'Cancelar encomenda', cls:'btn-w' }
  };
  const m=msgs[novoStatus]||{ic:'📦',ttl:'Atualizar o status?',msg:'Confirmar?',btn:'Confirmar',cls:'btn-p'};
  abrirMo(m.ic,m.ttl,m.msg,m.btn,m.cls,()=>{
    const dd=dados(), e=(dd.encomendas||[]).find(x=>x.id===id);
    if (!e) return;
    e.status=novoStatus;
    salvar(dd); renderEncomendas();
    const txt={chegou:'Encomenda marcada como chegou',entregue:'Encomenda entregue',cancelada:'Encomenda cancelada'};
    toast(txt[novoStatus]||'Status atualizado', novoStatus==='cancelada'?'warning':'success', e.cli);
  });
}

/* ============================================================
   A ENTREGA: A ENCOMENDA VIRA VENDA

   Ate aqui a encomenda e so um pedido anotado: nao mexeu em
   dinheiro nenhum. Na entrega ela vira uma venda de verdade, e so
   entao o valor aparece no Historico, no Faturamento e no Lucro.

   Duas coisas nao sao obvias:

   - A peca da encomenda nao existe no estoque: a loja comprou
     ela para essa cliente. Entao a venda sai com prodId null e
     NAO baixa estoque nenhum (quem cancela a venda depois tambem
     nao devolve peca, porque nunca saiu).

   - O custo e perguntado aqui, e nao so no formulario, porque na
     hora do pedido a loja costuma nao saber ainda quanto a peca
     vai custar no fornecedor. Sem custo, o relatorio contaria o
     valor inteiro como lucro.
   ============================================================ */
let _encEntregaId = null;

function entregarEncomenda(id) {
  const e=(dados().encomendas||[]).find(x=>x.id===id);
  // encomenda ja encerrada nao se entrega de novo: a venda ja existe
  if (!e || e.status==='entregue' || e.status==='cancelada') return;
  _encEntregaId=id;

  const total=parseFloat(e.val)||0;
  const entrada=parseFloat(e.entrada)||0;
  const resta=Math.max(0,total-entrada);

  document.getElementById('enc-mo-sub').textContent=`${e.cli} · ${e.desc}`;
  document.getElementById('enc-mo-resumo').innerHTML=`
    <div class="mc-stack">
      <span class="mc-eyebrow">Combinado</span>
      <b>${brl(total)}</b>
    </div>
    <div class="mc-stack">
      <span class="mc-eyebrow">${entrada>0?'Falta receber':'A receber hoje'}</span>
      <b style="color:${resta>0?'var(--warning)':'var(--success)'}">${brl(resta)}</b>
    </div>`;
  document.getElementById('enc-pag-lbl').textContent=entrada>0
    ? 'Como ela paga o que falta'
    : 'Forma de pagamento';
  document.getElementById('enc-pag').value='';
  document.getElementById('enc-parcelas').value='1';
  document.getElementById('enc-parcelas-wrap').style.display='none';
  document.getElementById('enc-data-venda').value=hoje();
  document.getElementById('enc-mo-custo').value=e.custo||'';
  alertaEncMo('');
  avisarCustoEnc();

  const mo=document.getElementById('enc-mo');
  mo.classList.add('open');
  icones(mo);
}

function fecharEncMo() {
  document.getElementById('enc-mo').classList.remove('open');
  alertaEncMo('');
  _encEntregaId=null;
}

function alertaEncMo(html, tipo='danger') {
  const el=document.getElementById('enc-mo-alert');
  if (!el) return;
  if (!html) { el.innerHTML=''; return; }
  const ic=tipo==='success'?'check':(tipo==='info'?'info':'alerta');
  el.innerHTML=`<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

function aoMudarEncPag() {
  const pag=document.getElementById('enc-pag').value;
  document.getElementById('enc-parcelas-wrap').style.display=
    (pag==='Fiado'||pag==='Cartão de Crédito')?'flex':'none';
  alertaEncMo('');
  avisarCustoEnc();
}

/* Os avisos que nao travam a entrega, em ordem de importancia:
   primeiro a encomenda sem preco (a venda sairia zerada), depois o
   custo em branco (o relatorio contaria tudo como lucro). */
function avisarCustoEnc() {
  const el=document.getElementById('enc-mo-alert');
  if (!el) return;
  // nao atropela um aviso de erro de verdade
  if (el.innerHTML.includes('mc-callout--danger')) return;

  const e=(dados().encomendas||[]).find(x=>x.id===_encEntregaId);
  const total=e?(parseFloat(e.val)||0):0;
  if (total<=0.001) {
    alertaEncMo('<b>Esta encomenda está sem valor combinado.</b> Do jeito que está, a venda entra no histórico com R$ 0,00. Cancele e edite a encomenda se quiser anotar o preço.','warning');
    return;
  }

  const custo=parseFloat(document.getElementById('enc-mo-custo').value)||0;
  if (custo>0) { alertaEncMo(''); return; }
  alertaEncMo('<b>Sem o custo, o relatório vai contar o valor inteiro como lucro.</b> Dá para entregar assim e corrigir depois, na venda.','warning');
}

function confirmarEncEntregue() {
  const pag=document.getElementById('enc-pag').value;
  const data=document.getElementById('enc-data-venda').value;
  const parcelas=parseInt(document.getElementById('enc-parcelas').value)||1;
  const custoTotal=parseFloat(document.getElementById('enc-mo-custo').value)||0;

  if (!pag) { alertaEncMo('<b>Falta a forma de pagamento.</b> Escolha como a cliente pagou.'); return; }
  if (!data) { alertaEncMo('<b>Falta a data da entrega.</b>'); return; }

  const dd=dados();
  const e=(dd.encomendas||[]).find(x=>x.id===_encEntregaId);
  if (!e || e.status==='entregue' || e.status==='cancelada') { fecharEncMo(); return; }

  const total=parseFloat(e.val)||0;
  const entrada=parseFloat(e.entrada)||0;
  const resta=Math.max(0,total-entrada);
  const qtd=parseInt(e.qtd)||1;

  if (pag==='Fiado' && resta<=0.001) {
    // duas situacoes diferentes caem aqui, e dizer a errada confunde:
    // ou a encomenda nasceu sem preco, ou o sinal ja cobriu tudo
    alertaEncMo(total<=0.001
      ? '<b>Esta encomenda está sem valor combinado.</b> Não dá para ficar devendo R$ 0,00: cancele, edite a encomenda com o preço e volte aqui.'
      : `<b>Não sobrou nada para ficar fiado.</b> O sinal de ${brl(entrada)} já cobriu os ${brl(total)}. Escolha a forma em que ela pagou.`);
    return;
  }

  const vid=uid();
  dd.vendas.push({
    id:vid, cli:e.cli, pag, obs:e.obs||'', data, cancelada:false,
    parcelas: pag==='Cartão de Crédito' ? parcelas : 1,
    // Fiado: o sinal ja pago entra como a primeira entrada da caderneta,
    // entao a conta nasce devendo so o que falta
    pagamentos: pag==='Fiado'
      ? (entrada>0 ? [{id:uid(), data:e.data||data, valor:entrada, forma:'', obs:'Sinal da encomenda'}] : [])
      : undefined,
    encId:e.id,
    itens:[{ prodId:null, nomeProd:e.desc, tam:e.tam||'', cor:e.cor||'',
             qtd, val: qtd>0?total/qtd:total, desc:0, custo: qtd>0?custoTotal/qtd:custoTotal }],
    prodId:null, nomeProd:e.desc, tam:e.tam||'', cor:e.cor||'', qtd, val: qtd>0?total/qtd:total
  });

  e.status='entregue';
  e.dataEntrega=data;
  e.pag=pag;
  e.parcelas=pag==='Cartão de Crédito'?parcelas:1;
  e.custo=custoTotal;
  e.vendaId=vid;

  salvar(dd);
  fecharEncMo();
  renderEncomendas();
  toast('Encomenda entregue e venda registrada','success',
        pag==='Fiado' ? `${brl(resta)} em aberto no fiado de ${e.cli}` : `${brl(total)} · ${e.cli}`);
}

function excluirEncomenda(id) {
  const enc=(dados().encomendas||[]).find(x=>x.id===id);
  const aviso=enc&&enc.vendaId
    ? 'A encomenda sai da lista para sempre. A venda que ela gerou continua no histórico.'
    : 'A encomenda sai da lista para sempre. Não dá para desfazer.';
  abrirMo('🗑️','Excluir encomenda?',aviso,'Excluir','btn-d',()=>{
    const dd=dados();
    const e=(dd.encomendas||[]).find(x=>x.id===id);
    dd.encomendas=(dd.encomendas||[]).filter(x=>x.id!==id);
    salvar(dd); renderEncomendas();
    toast('Encomenda excluída','warning', e?e.cli:'');
  });
}

/* ============================================================
   NOVA VENDA — CARRINHO

   A regra de negocio e a mesma de sempre: busca -> cor -> tamanho ->
   quantidade, carrinho, descontos e baixa no estoque. O que mudou
   aqui foi so o desenho: etapas numeradas (mc-steps), botoes grandes
   de cor e tamanho (mc-choice), carrinho em tabela do design e o
   total em forma de cupom (mc-receipt).
   ============================================================ */
let carrinho = []; // [{prodId,nome,tam,cor,qtd,val,desc,custo}]
let vDescTipo = 'rs';       // modo do desconto por item: 'rs' | 'pct'
let vDescTotalTipo = 'rs';  // modo do desconto geral

/* ============================================================
   AVISOS DA TELA

   Dois lugares, cada um colado no botao que resolve o problema:
   'item'  fica acima de "Adicionar ao carrinho"
   'final' fica acima de "Finalizar venda"
   Nunca usar toast para erro de validacao. */
function alertaVenda(onde, tipo, html) {
  const el = document.getElementById(onde === 'final' ? 'venda-alert-final' : 'venda-alert');
  if (!el) return;
  if (!html) { el.innerHTML = ''; return; }
  const ic = tipo === 'success' ? 'check' : (tipo === 'info' ? 'info' : 'alerta');
  el.innerHTML = `<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

function limparAlertasVenda() {
  alertaVenda('item', 'danger', '');
  alertaVenda('final', 'danger', '');
}

/* ============================================================
   TOGGLE R$ / %

   No desenho antigo era um botao que alternava; agora e um par de
   botoes (mc-seg) com aria-pressed. toggleDescTipo continua existindo
   com a mesma assinatura: e por ele que o resto do app (e os testes)
   invertem o modo. */
function setDescTipo(qual, tipo) {
  if (qual === 'item') {
    vDescTipo = tipo;
    pintarSeg('v-desc-seg', tipo);
    calcDescItemInfo();
  } else {
    vDescTotalTipo = tipo;
    pintarSeg('v-desc-total-seg', tipo);
    calcTotal();
  }
}

function pintarSeg(id, tipo) {
  const seg = document.getElementById(id);
  if (!seg) return;
  const bts = seg.querySelectorAll('button');
  if (bts[0]) bts[0].setAttribute('aria-pressed', tipo === 'rs' ? 'true' : 'false');
  if (bts[1]) bts[1].setAttribute('aria-pressed', tipo === 'pct' ? 'true' : 'false');
}

function toggleDescTipo(qual) {
  if (qual === 'item') setDescTipo('item', vDescTipo === 'rs' ? 'pct' : 'rs');
  else                 setDescTipo('total', vDescTotalTipo === 'rs' ? 'pct' : 'rs');
}

// Mostra o efeito do desconto do item + estoque na linha de info
function calcDescItemInfo() {
  atualizarEstInfo();
  const el=document.getElementById('v-est-info');
  if (!el||!vSel.prodId) return;
  const qtd=parseInt(document.getElementById('v-qtd').value)||0;
  const val=parseFloat(document.getElementById('v-val').value)||0;
  const base=val*qtd;
  const desc=calcDesc(document.getElementById('v-desc').value, vDescTipo, base);
  if (desc>0 && base>0) {
    el.innerHTML=`${el.textContent}${el.textContent?' · ':''}<span style="color:var(--success)">−${brl(desc)}</span> → <strong>${brl(base-desc)}</strong>`;
  }
}

/* Seleção em etapas: busca por nome/número → cor → tamanho.
   Cor e tamanho costumam estar em registros de produto separados (ex: a mesma
   "Calça pantalona" tem um registro por cor+tamanho), então o nome é o que
   agrupa e a cor/tamanho é que definem qual registro será vendido. */
let vSel = { nome:null, cor:null, tam:null, prodId:null };

function initVenda() {
  const dt=document.getElementById('v-dt');
  if (dt) dt.textContent=new Date().toLocaleDateString('pt-BR',
    { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  document.getElementById('v-data').value=hoje();
  document.getElementById('v-busca').value='';
  trocarProdVenda();
  renderCarrinho();
}

/* ============================================================
   AS 4 ETAPAS NO TOPO DO CARD

   Marca feita, atual ou pulada. Pulada e quando o produto tem uma
   so cor (ou um so tamanho): o app escolhe sozinho, e a etapa
   aparece riscada para a vendedora entender que nao esqueceu nada. */
function renderStepsVenda() {
  const ol=document.getElementById('v-steps');
  if (!ol) return;
  const combos=vSel.nome?combosDoNome():[];
  const cores=[...new Set(combos.map(c=>c.cor))];
  const tams=vSel.cor!==null?combos.filter(c=>c.cor===vSel.cor):[];

  const et=[
    { t:'Produto',    s: vSel.nome?'is-done':'is-current' },
    { t:'Cor',        s: !vSel.nome ? ''
                       : (cores.length<=1 ? 'is-skipped'
                       : (vSel.cor!==null ? 'is-done' : 'is-current')) },
    { t:'Tamanho',    s: (!vSel.nome||vSel.cor===null) ? ''
                       : (tams.length===1 ? 'is-skipped'
                       : (vSel.tam ? 'is-done' : 'is-current')) },
    { t:'Quantidade', s: vSel.prodId?'is-current':'' }
  ];

  ol.innerHTML=et.map((e,i)=>`<li class="mc-step ${e.s}">
    <span class="mc-step__n">${e.s==='is-done'
      ? '<i data-i="check" style="width:15px;height:15px"></i>'
      : String(i+1).padStart(2,'0')}</span>${e.t}</li>`).join('');
  icones(ol);
}

// produtos com estoque, agrupados pelo nome
function gruposProduto() {
  const norm=s=>(s||'').toLowerCase().trim().replace(/\s+/g,' ');
  const g={};
  dados().produtos.filter(p=>prodQtdTotal(p)>0).forEach(p=>{
    (g[norm(p.nome)] = g[norm(p.nome)] || {nome:p.nome, itens:[]}).itens.push(p);
  });
  return Object.values(g).sort((a,b)=>
    Math.min(...a.itens.map(p=>p.num||9e9)) - Math.min(...b.itens.map(p=>p.num||9e9)));
}

function buscarProdVenda() {
  const q=(document.getElementById('v-busca').value||'').trim().toLowerCase();
  const el=document.getElementById('v-resultados');
  const grupos=gruposProduto();
  const qNum=q.replace(/^#/,'');
  let lista=grupos;
  if (q) lista=grupos.filter(g=>
    g.nome.toLowerCase().includes(q) ||
    g.itens.some(p=>String(p.num||'')===qNum || prodCores(p).some(c=>c.toLowerCase().includes(q))));

  // Número exato aparece como primeira opção da lista, mas NÃO seleciona sozinho:
  // seleção automática impediria digitar o segundo dígito de "12".
  let topo='';
  if (/^\d+$/.test(qNum)) {
    const exato=grupos.flatMap(g=>g.itens).find(p=>String(p.num)===qNum);
    if (exato) {
      topo=`<li class="mc-result is-exact" onclick="escolherProdVenda(${JSON.stringify(exato.nome).replace(/"/g,'&quot;')},'${exato.id}')">
        <span class="mc-tag">#${exato.num}</span>
        <span class="mc-result__name">${exato.nome}</span>
        <span class="mc-result__meta">${prodQtdTotal(exato)} un.</span>
        <span class="mc-kbd">Enter ↵</span>
      </li>`;
      lista=lista.filter(g=>!g.itens.some(p=>p.id===exato.id)||g.itens.length>1);
    }
  }

  // Produto que existe mas está zerado continua na lista, riscado e com o
  // selo "Sem estoque": a vendedora entende o porquê em vez de achar que
  // o cadastro sumiu.
  const zerados=!q ? [] : dados().produtos.filter(p=>prodQtdTotal(p)===0&&(
    p.nome.toLowerCase().includes(q)||String(p.num||'')===qNum||
    prodCores(p).some(c=>c.toLowerCase().includes(q))));

  const linhaZerado=p=>`<li class="mc-result is-empty">
    <span class="mc-tag">#${p.num||'?'}</span>
    <span class="mc-result__name">${p.nome}</span>
    <span class="mc-badge mc-badge--danger"><i data-i="alerta"></i>Sem estoque</span>
  </li>`;

  if (!topo && !lista.length && !zerados.length) {
    el.innerHTML=`<li class="mc-result is-empty"><span class="mc-result__name mc-muted">Nenhum produto encontrado</span></li>`;
    icones(el);
    return;
  }

  el.innerHTML=topo+lista.slice(0,40).map(g=>{
    const nums=g.itens.map(p=>p.num).filter(Boolean).sort((a,b)=>a-b);
    const cores=[...new Set(g.itens.flatMap(p=>prodCores(p)).filter(Boolean))];
    const tot=g.itens.reduce((s,p)=>s+prodQtdTotal(p),0);
    return `<li class="mc-result" onclick="escolherProdVenda(${JSON.stringify(g.nome).replace(/"/g,'&quot;')})">
      <span class="mc-tag">${nums.length>1?'#'+nums[0]+'+':'#'+(nums[0]||'?')}</span>
      <span class="mc-result__name">${g.nome}</span>
      <span class="mc-result__meta">${cores.length?cores.length+(cores.length>1?' cores · ':' cor · '):''}${tot} un.</span>
    </li>`;
  }).join('')+zerados.slice(0,3).map(linhaZerado).join('');
  icones(el);
}

// Enter escolhe o primeiro resultado da lista (o número exato, quando houver)
function selecionarPrimeiroVenda() {
  const primeiro=document.querySelector('#v-resultados .mc-result:not(.is-empty)');
  if (primeiro) primeiro.click();
}

/* Etiqueta e preço que aparecem na barra do produto escolhido, antes de
   saber qual registro (cor + tamanho) será vendido. */
function textoNumSel() {
  const nums=[...new Set(regsDoNome().map(p=>p.num).filter(Boolean))].sort((a,b)=>a-b);
  if (!nums.length) return '#?';
  return nums.length>1?`#${nums[0]}+`:`#${nums[0]}`;
}

function textoPrecoSel() {
  const pres=[...new Set(regsDoNome().map(p=>parseFloat(p.preco)||0))];
  if (!pres.length) return '';
  const min=Math.min(...pres), max=Math.max(...pres);
  return min===max?brl(min):`${brl(min)} a ${brl(max)}`;
}

function escolherProdVenda(nome, prodIdDireto) {
  vSel={nome, cor:null, tam:null, prodId:null};
  document.getElementById('v-resultados').innerHTML='';
  document.getElementById('v-etapa-busca').style.display='none';
  document.getElementById('v-etapas').style.display='';
  document.getElementById('v-sel-nome').textContent=nome;
  document.getElementById('v-sel-num').textContent=textoNumSel();
  document.getElementById('v-sel-preco').textContent=textoPrecoSel();
  if (prodIdDireto) {
    const p=dados().produtos.find(x=>x.id===prodIdDireto);
    // só pré-seleciona a cor se o produto tiver uma única
    if (p && prodCores(p).length===1) vSel.cor=prodCores(p)[0];
    document.getElementById('v-busca').value='';
  }
  renderCoresVenda();
}

function trocarProdVenda() {
  vSel={nome:null,cor:null,tam:null,prodId:null};
  document.getElementById('v-etapas').style.display='none';
  document.getElementById('v-step-final').style.display='none';
  document.getElementById('v-etapa-busca').style.display='';
  document.getElementById('v-resultados').innerHTML='';
  document.getElementById('v-est-info').textContent='';
  alertaVenda('item','danger','');
  renderStepsVenda();
  const b=document.getElementById('v-busca'); if(b){b.value='';b.focus();}
}

// registros do produto escolhido (mesmo nome)
function regsDoNome() {
  const norm=s=>(s||'').toLowerCase().trim().replace(/\s+/g,' ');
  return dados().produtos.filter(p=>norm(p.nome)===norm(vSel.nome)&&prodQtdTotal(p)>0);
}

/* Todas as combinações disponíveis do nome escolhido, achatando os dois
   formatos: [{prodId, cor, tam, qtd, preco}]. É o que alimenta as etapas 2 e 3. */
function combosDoNome() {
  const out=[];
  regsDoNome().forEach(p=>{
    prodVariacoes(p).forEach(v=>{
      v.tamanhos.filter(t=>t.qtd>0).forEach(t=>
        out.push({prodId:p.id, cor:v.cor||'', tam:t.tam, qtd:t.qtd, preco:p.preco, num:p.num}));
    });
  });
  return out;
}

function renderCoresVenda() {
  const combos=combosDoNome();
  const cores=[...new Set(combos.map(c=>c.cor))];
  const el=document.getElementById('v-cores');
  const step=document.getElementById('v-step-cor');
  // sem variação de cor: pula a etapa
  if (cores.length<=1) {
    step.style.display='none';
    vSel.cor=cores[0]!==undefined?cores[0]:'';
  } else {
    step.style.display='';
    el.innerHTML=cores.map(c=>{
      const un=combos.filter(x=>x.cor===c).reduce((s,x)=>s+x.qtd,0);
      const hex=typeof corHex==='function'?corHex(c):null;
      const sw=hex
        ? `<span class="mc-swatch" style="background:${hex}"></span>`
        : `<span class="mc-swatch" style="background:var(--surface-sand);border:1px solid var(--line-strong)"></span>`;
      return `<button class="mc-choice" aria-pressed="${vSel.cor===c?'true':'false'}" onclick="escolherCorVenda(${JSON.stringify(c).replace(/"/g,'&quot;')})">
        ${c?sw:''}<b>${c||'Sem cor'}</b><span>${un} un.</span>
      </button>`;
    }).join('');
  }
  renderTamsVenda();
  renderStepsVenda();
}

function escolherCorVenda(cor) { vSel.cor=cor; vSel.tam=null; renderCoresVenda(); }

function renderTamsVenda() {
  const el=document.getElementById('v-tams');
  const step=document.getElementById('v-step-tam');
  if (vSel.cor===null) { step.style.display='none'; document.getElementById('v-step-final').style.display='none'; return; }
  step.style.display='';
  const opcoes=combosDoNome().filter(c=>c.cor===vSel.cor);
  if (!opcoes.length) {
    el.innerHTML='<span class="mc-hint">Sem estoque nesta cor</span>';
    document.getElementById('v-step-final').style.display='none'; return;
  }
  if (opcoes.length===1 && !vSel.tam) { escolherTamVenda(opcoes[0].tam); return; }
  el.innerHTML=ordenarTamanhos(opcoes).map(o=>
    `<button class="mc-choice" aria-pressed="${vSel.tam===o.tam?'true':'false'}" onclick="escolherTamVenda(${JSON.stringify(o.tam).replace(/"/g,'&quot;')})"><b>${o.tam}</b><span>${o.qtd} un.</span></button>`
  ).join('');
  if (vSel.tam) mostrarFinalVenda(); else document.getElementById('v-step-final').style.display='none';
}

function escolherTamVenda(tam) {
  vSel.tam=tam;
  renderTamsVenda();
  mostrarFinalVenda();
}

function mostrarFinalVenda() {
  const combo=combosDoNome().find(c=>c.cor===vSel.cor&&c.tam===vSel.tam);
  if (!combo) { document.getElementById('v-step-final').style.display='none'; return; }
  vSel.prodId=combo.prodId;
  document.getElementById('v-sel-num').textContent='#'+(combo.num||'?');
  document.getElementById('v-sel-preco').textContent=brl(combo.preco||0);
  document.getElementById('v-step-final').style.display='';
  document.getElementById('v-val').value=combo.preco;
  document.getElementById('v-qtd').value=1;
  document.getElementById('v-desc').value='';   // desconto começa zerado a cada item
  atualizarEstInfo();
  renderStepsVenda();
}

function atualizarEstInfo() {
  const el=document.getElementById('v-est-info');
  if (!el) return;
  const p=dados().produtos.find(x=>x.id===vSel.prodId);
  if (!p||!vSel.tam) { el.textContent=''; return; }
  const disp=estoqueDe(p, vSel.cor, vSel.tam);
  const noCarrinho=carrinho.filter(c=>c.prodId===vSel.prodId&&c.cor===vSel.cor&&c.tam===vSel.tam).reduce((s,c)=>s+c.qtd,0);
  el.textContent=`Estoque: ${disp} un.${noCarrinho?` · ${noCarrinho} já no carrinho`:''}`;
}

function aoMudarPagamento() {
  const pag=document.getElementById('v-pag').value;
  const wrap=document.getElementById('v-parcelas-wrap');
  // Parcelas fixas apenas para Cartão de Crédito. Fiado tem gestão própria na aba Fiado.
  if (pag==='Cartão de Crédito') {
    wrap.style.display='flex';
  } else {
    wrap.style.display='none';
    document.getElementById('v-parcelas').value='1';
  }
  calcTotal();
}

function adicionarCarrinho() {
  const prodId=vSel.prodId;
  const tam=vSel.tam;
  const qtd=parseInt(document.getElementById('v-qtd').value)||0;
  const val=parseFloat(document.getElementById('v-val').value)||0;
  limparAlertasVenda();
  if (!prodId) { alertaVenda('item','danger','<b>Nenhum produto escolhido.</b> Busque pelo nome ou pelo número.'); return; }
  if (!tam) { alertaVenda('item','danger','<b>Falta o tamanho.</b> Escolha um dos tamanhos disponíveis.'); return; }
  if (qtd<=0) { alertaVenda('item','danger','<b>Quantidade inválida.</b> Precisa ser maior que zero.'); return; }
  if (val<=0) { alertaVenda('item','danger','<b>Falta o valor unitário.</b> Informe quanto a peça está sendo vendida.'); return; }

  const d=dados();
  const p=d.produtos.find(x=>x.id===prodId);
  if (!p) return;
  const cor=vSel.cor||'';
  const dispEst=estoqueDe(p, cor, tam);

  // considera o que já está no carrinho para a mesma cor + tamanho
  const jaNoCarrinho=carrinho.filter(c=>c.prodId===prodId&&c.cor===cor&&c.tam===tam).reduce((s,c)=>s+c.qtd,0);
  if (dispEst < jaNoCarrinho+qtd) {
    alertaVenda('item','danger',`<b>Estoque insuficiente.</b> Só há ${dispEst} un. de ${p.nome}${cor?' '+cor:''} ${tam}${jaNoCarrinho?` — ${jaNoCarrinho} já no carrinho`:''}.`);
    return;
  }

  const desc=calcDesc(document.getElementById('v-desc').value, vDescTipo, val*qtd);
  carrinho.push({prodId,nome:p.nome,tam,cor,qtd,val,desc,custo:parseFloat(p.custo)||0});
  toast(`${p.nome}${cor?' · '+cor:''} · ${tam} adicionado`,'info');
  trocarProdVenda();   // volta para a busca, pronta para o próximo item
  renderCarrinho();
}

function removerCarrinho(idx) {
  carrinho.splice(idx,1);
  renderCarrinho();
}

function renderCarrinho() {
  const el=document.getElementById('cart-body');
  const cnt=document.getElementById('cart-cnt');
  if (!el) return;

  const pecas=carrinho.reduce((s,it)=>s+it.qtd,0);
  if (cnt) cnt.textContent=pecas?`${pecas} ${pecas===1?'peça':'peças'}`:'Vazio';

  if (!carrinho.length) {
    el.innerHTML=`<div class="mc-empty">
      <div class="mc-empty__art"><i data-i="sacola"></i><i data-i="brilho" class="mc-i--spark"></i></div>
      <h4>Carrinho vazio</h4>
      <p>Busque a peça acima pelo nome ou pelo número para começar a venda.</p>
    </div>`;
    icones(el);
    calcTotal(); return;
  }

  /* O desconto do item vai embaixo do nome, em salvia, e nao numa
     coluna propria: o carrinho vive na coluna estreita da tela e uma
     sexta coluna de numero empurrava o Subtotal para fora. E o mesmo
     jeito que as tabelas de venda do design mostram desconto. */
  const prods=dados().produtos;
  el.innerHTML=`<div class="mc-table-wrap"><table class="mc-table mc-table--compact">
    <thead><tr>
      <th>Produto</th><th>Tam</th>
      <th class="r">Qtd</th><th class="r">Unit.</th><th class="r">Subtotal</th><th></th>
    </tr></thead>
    <tbody>${carrinho.map((it,i)=>{
      const p=prods.find(x=>x.id===it.prodId);
      const legenda=[
        it.cor?chipCor(it.cor):'',
        it.desc?`<span class="is-disc">− ${brl(it.desc)}</span>`:''
      ].filter(Boolean).join(' · ');
      return `<tr>
        <td><div class="mc-cell-product">
          <span class="mc-tag">#${(p&&p.num)||'?'}</span>
          <div class="cell-stack">
            <span class="strong">${it.nome}</span>
            ${legenda?`<small>${legenda}</small>`:''}
          </div>
        </div></td>
        <td>${chipTam(it.tam)}</td>
        <td class="num">${it.qtd}</td>
        <td class="num">${brl(it.val)}</td>
        <td class="num strong">${brl(it.val*it.qtd-(it.desc||0))}</td>
        <td><button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Remover" title="Remover" onclick="removerCarrinho(${i})"><i data-i="fechar"></i></button></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
  icones(el);
  calcTotal();
}

// Calcula subtotal, descontos e total do carrinho; devolve os valores usados
function calcCarrinho() {
  const bruto=carrinho.reduce((s,it)=>s+it.val*it.qtd,0);
  const descItens=carrinho.reduce((s,it)=>s+(it.desc||0),0);
  const aposItens=bruto-descItens;
  const descGeral=calcDesc(document.getElementById('v-desc-total')?.value, vDescTotalTipo, aposItens);
  const total=Math.max(0, aposItens-descGeral);
  return {bruto, descItens, aposItens, descGeral, total};
}

/* O cupom: subtotal, os descontos, o picote e o total. */
function calcTotal() {
  const c=calcCarrinho();
  const cup=document.getElementById('v-cupom');
  if (!cup) return;

  const parc=parseInt(document.getElementById('v-parcelas')?.value)||1;
  const pag=document.getElementById('v-pag')?.value||'';
  const usaParcelas=(pag==='Fiado'||pag==='Cartão de Crédito')&&parc>1;
  const pecas=carrinho.reduce((s,it)=>s+it.qtd,0);
  const pctGeral=vDescTotalTipo==='pct'
    ? (parseFloat(document.getElementById('v-desc-total')?.value)||0) : 0;

  cup.innerHTML=`<span class="mc-eyebrow">Resumo</span>
    <div style="margin-top:10px">
      <div class="mc-receipt__row">
        <span class="k">Subtotal${pecas?` · ${pecas} ${pecas===1?'peça':'peças'}`:''}</span>
        <span class="v">${brl(c.bruto)}</span>
      </div>
      ${c.descItens>0?`<div class="mc-receipt__row is-disc"><span class="k">Desconto nos itens</span><span class="v">− ${brl(c.descItens)}</span></div>`:''}
      ${c.descGeral>0?`<div class="mc-receipt__row is-disc"><span class="k">Desconto geral${pctGeral?` (${pctGeral}%)`:''}</span><span class="v">− ${brl(c.descGeral)}</span></div>`:''}
    </div>
    <div class="mc-receipt__cut"></div>
    <div class="mc-receipt__total">
      <span class="mc-eyebrow" style="color:var(--ink)">Total</span>
      <span class="mc-money mc-money--xl mc-money--brand" id="v-total"><span class="cur">R$</span>${brl(c.total).replace(/^R\$\s*/,'')}</span>
    </div>
    ${usaParcelas?`<div class="mc-receipt__inst">${parc}× de ${brl(c.total/parc)}${pag==='Cartão de Crédito'?' no crédito':''}</div>`:''}`;
  if (typeof ajustarValores==='function') ajustarValores(cup);
}

function registrarVenda() {
  const cli=document.getElementById('v-cli').value.trim();
  const pag=document.getElementById('v-pag').value;
  const obs=document.getElementById('v-obs').value.trim();
  const data=document.getElementById('v-data').value;
  const parcelas=parseInt(document.getElementById('v-parcelas').value)||1;
  limparAlertasVenda();

  if (!carrinho.length) {
    alertaVenda('final','danger','<b>Carrinho vazio.</b> Adicione ao menos uma peça antes de fechar a venda.'); return;
  }
  if (!pag||!data) {
    alertaVenda('final','danger','<b>Faltam dados da venda.</b> Informe a forma de pagamento e a data.'); return;
  }

  const d=dados();
  // verify stock for all items (per size)
  for (const it of carrinho) {
    const p=d.produtos.find(x=>x.id===it.prodId);
    if (!p) { alertaVenda('final','danger',`<b>Produto não encontrado.</b> "${it.nome}" saiu do cadastro.`); return; }
    const disp=estoqueDe(p, it.cor, it.tam);
    if (disp<it.qtd) {
      alertaVenda('final','danger',`<b>Estoque insuficiente.</b> Só há ${disp} un. de ${it.nome}${it.cor?' '+it.cor:''} ${it.tam}, e o carrinho pede ${it.qtd}.`); return;
    }
  }

  // dá baixa por cor + tamanho
  for (const it of carrinho) {
    const p=d.produtos.find(x=>x.id===it.prodId);
    moverEstoque(p, it.cor, it.tam, -it.qtd);
  }

  // build summary fields for backward-compat display (first item)
  const primeiro=carrinho[0];
  const nomeResumido=carrinho.length===1?primeiro.nome:`${primeiro.nome} +${carrinho.length-1}`;

  // desconto geral em R$, calculado sobre o subtotal já com descontos de item
  const c=calcCarrinho();

  d.vendas.push({
    id:uid(),
    cli:cli||'Não informado',
    pag,
    obs,
    data,
    cancelada:false,
    parcelas:pag==='Cartão de Crédito'?parcelas:1,
    descTotal: c.descGeral||0,   // desconto geral da venda (R$)
    // Fiado: pagamentos livres registrados na aba Fiado
    pagamentos: pag==='Fiado' ? [] : undefined,
    // multi-item (cada item guarda seu desconto próprio)
    itens:carrinho.map(it=>({prodId:it.prodId,nomeProd:it.nome,tam:it.tam,cor:it.cor,qtd:it.qtd,val:it.val,desc:it.desc||0,custo:it.custo||0})),
    // legacy compat fields (first item)
    prodId:primeiro.prodId,
    nomeProd:nomeResumido,
    tam:primeiro.tam,
    cor:primeiro.cor,
    qtd:primeiro.qtd,
    val:primeiro.val
  });

  salvar(d);
  toast('Venda registrada com sucesso');
  limparVenda(); initVenda();
  alertaVenda('final','success','<b>Venda registrada.</b> O estoque já foi atualizado.');
  setTimeout(()=>alertaVenda('final','success',''),4000);
}

function limparVenda() {
  carrinho=[];
  ['v-cli','v-val','v-obs','v-desc','v-desc-total'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('v-qtd').value='1';
  document.getElementById('v-pag').value='';
  document.getElementById('v-parcelas').value='1';
  document.getElementById('v-parcelas-wrap').style.display='none';
  document.getElementById('v-data').value=hoje();
  // volta ambos os toggles para R$
  vDescTipo='rs'; vDescTotalTipo='rs';
  pintarSeg('v-desc-seg','rs');
  pintarSeg('v-desc-total-seg','rs');
  limparAlertasVenda();
  trocarProdVenda();
  renderCarrinho();
}

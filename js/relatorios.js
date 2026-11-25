/* ============================================================
   RELATÓRIOS

   O desenho: periodo em cima, o aviso do criterio, a faixa
   financeira (livro-caixa de 4 celulas, lucro liquido em
   destaque), os dois paineis de proporcao e o ranking.

   A conta nao mudou nesta conversao: o que mudou foi so como ela
   aparece. Receita e custo saem das PARCELAS que vencem no
   periodo, entao uma venda feita em setembro e paga em novembro
   conta em novembro.
   ============================================================ */

/* Texto do periodo para a sobrancelha do titulo. */
function periodoRel(ini, fim) {
  if (!ini && !fim) return 'Todo o período';
  const f = iso => {
    const [a,m,d] = String(iso).split('-');
    return d && m && a ? `${d}/${m}/${a}` : '';
  };
  if (ini && fim) return `De ${f(ini)} até ${f(fim)}`;
  if (ini) return `A partir de ${f(ini)}`;
  return `Até ${f(fim)}`;
}

/* Porcentagem em portugues: virgula no decimal e o sinal de menos
   de verdade. O toFixed devolve "72.7" e "-502.2". */
function pctBr(n) {
  const x = isFinite(n) ? n : 0;
  return (x < 0 ? '−' : '') + Math.abs(x).toFixed(1).replace('.', ',');
}

/* Uma linha da Proporcao: badge, barra no tom do badge, valor e
   a porcentagem embaixo. Os dois <span> vazios empurram a
   porcentagem para a segunda linha da grade. */
function linhaProporcao(badge, valor, larguraPct, fatiaPct, tomBarra) {
  return `<div class="mc-share">
    ${badge}
    <div class="mc-meter ${tomBarra||''}"><span style="width:${larguraPct}%"></span></div>
    <span class="mc-share__val">${brl(valor)}</span>
    <span></span><span></span>
    <span class="mc-share__pct">${fatiaPct}% do total</span>
  </div>`;
}

function renderRel() {
  const d=dados();
  const ini=document.getElementById('r-ini').value;
  const fim=document.getElementById('r-fim').value;
  const mesIni=ini?ini.slice(0,7):null;
  const mesFim=fim?fim.slice(0,7):null;

  const todas=d.vendas.filter(v=>!v.cancelada);

  // Receita e custo: baseados em parcelas que vencem no período selecionado
  // (inclui parcelas de vendas feitas em meses anteriores)
  let rec=0, cst=0;
  const porPag={};
  const vendasNoPeriodo=new Set();

  todas.forEach(v=>{
    gerarParcelas(v, d.produtos).forEach(p=>{
      if (mesIni&&p.mes<mesIni) return;
      if (mesFim&&p.mes>mesFim) return;
      rec+=p.val; cst+=p.cst;
      porPag[p.pag]=(porPag[p.pag]||0)+p.val;
      vendasNoPeriodo.add(v.id);
    });
  });

  // Gastos do período — usa a MESMA granularidade de mês da receita, senão o
  // lucro compara receita do mês inteiro com gastos de um pedaço do mês.
  const noPeriodo = dt => {
    if (!dt) return false;
    const m = dt.slice(0,7);
    if (mesIni && m < mesIni) return false;
    if (mesFim && m > mesFim) return false;
    return true;
  };
  const gastosPer=(d.gastos||[]).filter(g=>noPeriodo(g.data));
  const totGastos=gastosPer.reduce((s,g)=>s+(parseFloat(g.val)||0),0);
  const porCatGasto={};
  gastosPer.forEach(g=>{ porCatGasto[g.cat]=(porCatGasto[g.cat]||0)+(parseFloat(g.val)||0); });

  const lucroBruto=rec-cst;
  const lucroLiq=rec-cst-totGastos;    // lucro líquido = receita - custo produtos - despesas
  const margem=rec>0?(lucroLiq/rec*100):0;
  const maxCat=Math.max(...Object.values(porCatGasto),1);

  // Produtos mais vendidos: baseado na DATA DA VENDA (quando o produto saiu)
  const vsData=todas.filter(v=>noPeriodo(v.data));
  const porProd={};
  vsData.forEach(v=>{
    if (v.itens&&v.itens.length) {
      v.itens.forEach(it=>{ if(!porProd[it.nomeProd]) porProd[it.nomeProd]={qtd:0,tot:0}; porProd[it.nomeProd].qtd+=it.qtd; porProd[it.nomeProd].tot+=it.val*it.qtd-(it.desc||0); });
    } else {
      if(!porProd[v.nomeProd]) porProd[v.nomeProd]={qtd:0,tot:0}; porProd[v.nomeProd].qtd+=v.qtd||1; porProd[v.nomeProd].tot+=vTotal(v);
    }
  });
  const rank=Object.entries(porProd).sort((a,b)=>b[1].qtd-a[1].qtd).slice(0,8);
  const maxPag=Math.max(...Object.values(porPag),1);

  const eyebrow=document.getElementById('rel-periodo');
  if (eyebrow) eyebrow.textContent=periodoRel(ini,fim);

  const el=document.getElementById('rel-content');
  el.innerHTML=`
    <div class="mc-stack" style="gap:var(--space-6)">

      <div class="mc-callout mc-callout--info">
        <i data-i="info"></i>
        <span><b>O período conta por mês inteiro.</b> Receita, custo e gastos consideram os meses completos que o intervalo abrange. A receita inclui entradas de fiado recebidas no período, mesmo de vendas feitas antes, e cada entrada conta na forma em que o dinheiro entrou. <b>Lucro líquido = receita − custo dos produtos − gastos.</b></span>
      </div>

      <div class="mc-card mc-ledger">
        <div class="mc-ledger__cell">
          <span class="mc-ledger__label"><i data-i="sacola"></i><span class="mc-eyebrow">Receita no período</span></span>
          ${valorMc(rec,'xl')}
          <span class="mc-ledger__sub">${vendasNoPeriodo.size} venda(s) contribuindo</span>
        </div>
        <div class="mc-ledger__cell">
          <span class="mc-ledger__label"><i data-i="cabide"></i><span class="mc-eyebrow">Custo dos produtos</span></span>
          ${valorMc(cst,'xl')}
          <span class="mc-ledger__sub">Lucro bruto: ${brl(lucroBruto)}</span>
        </div>
        <div class="mc-ledger__cell">
          <span class="mc-ledger__label"><i data-i="recibo"></i><span class="mc-eyebrow">Gastos do período</span></span>
          ${valorMc(totGastos,'xl')}
          <span class="mc-ledger__sub">${gastosPer.length} lançamento(s)</span>
        </div>
        <div class="mc-ledger__cell is-hero">
          <span class="mc-ledger__label"><i data-i="relatorio"></i><span class="mc-eyebrow">Lucro líquido</span></span>
          ${valorMc(lucroLiq,'xl')}
          <span class="mc-ledger__sub">Margem: ${pctBr(margem)}%</span>
        </div>
      </div>

      <div class="mc-grid-2" style="gap:var(--space-6);align-items:start">

        <div class="mc-card">
          <div class="mc-card__head"><h3>Receita por forma de pagamento</h3></div>
          ${!Object.keys(porPag).length
            ? `<div class="mc-empty" style="padding:var(--space-7) var(--space-6)">
                 <div class="mc-empty__art"><i data-i="carteira"></i><i data-i="brilho" class="mc-i--spark"></i></div>
                 <h4>Sem dados no período</h4>
                 <p>Nenhum dinheiro entrou nesses meses.</p>
               </div>`
            : Object.entries(porPag).sort((a,b)=>b[1]-a[1]).map(([k,v])=>
                linhaProporcao(badgePag(k), v,
                  (v/maxPag*100).toFixed(0),
                  pctBr(rec>0?(v/rec*100):0),
                  meterPag(k))).join('')}
        </div>

        <div class="mc-card">
          <div class="mc-card__head"><h3>Gastos por categoria</h3></div>
          ${!Object.keys(porCatGasto).length
            ? `<div class="mc-empty" style="padding:var(--space-7) var(--space-6)">
                 <div class="mc-empty__art"><i data-i="recibo"></i><i data-i="brilho" class="mc-i--spark"></i></div>
                 <h4>Nenhum gasto no período</h4>
                 <p>Esses meses fecharam sem despesa lançada.</p>
               </div>`
            : Object.entries(porCatGasto).sort((a,b)=>b[1]-a[1]).map(([k,v])=>
                linhaProporcao(`<span class="mc-badge mc-badge--outline">${k||'—'}</span>`, v,
                  (v/maxCat*100).toFixed(0),
                  pctBr(totGastos>0?(v/totGastos*100):0),
                  '')).join('')}
        </div>

      </div>

      <div class="mc-card">
        <div class="mc-card__head">
          <h3>Mais vendidos</h3>
          <span class="mc-badge mc-badge--outline">Top 8 · vendas feitas no período</span>
        </div>
        ${!rank.length
          ? `<div class="mc-empty" style="padding:var(--space-7) var(--space-6)">
               <div class="mc-empty__art"><i data-i="trofeu"></i><i data-i="brilho" class="mc-i--spark"></i></div>
               <h4>Sem vendas no período</h4>
               <p>O ranking aparece assim que sair a primeira peça nesses meses.</p>
             </div>`
          : `<ol class="mc-rank">${rank.map(([nome,s],i)=>`
              <li>
                <span class="mc-rank__pos">${String(i+1).padStart(2,'0')}</span>
                <span class="mc-rank__name">${nome}</span>
                <span class="mc-rank__units">${s.qtd} un.</span>
                <span class="mc-rank__val">${brl(s.tot)}</span>
              </li>`).join('')}</ol>`}
      </div>

    </div>`;

  icones(el);
  ajustarValores(el);
}

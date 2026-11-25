/* ============================================================
   HELPERS DE VALOR (backward-compatible)
   ============================================================ */
// Valor BRUTO da venda (sem descontos) — soma dos itens pelo preço cheio
function vBruto(v) {
  if (v.itens && v.itens.length) return v.itens.reduce((s,it)=>s+it.val*it.qtd,0);
  return (v.val||0)*(v.qtd||1);
}

// Valor TOTAL líquido: preço cheio − desconto por item − desconto geral da venda.
// É o único ponto que conhece descontos — dashboard, relatórios, fiado e
// histórico chamam esta função, então o desconto propaga sozinho.
function vTotal(v) {
  let liq;
  if (v.itens && v.itens.length) liq = v.itens.reduce((s,it)=>s + (it.val*it.qtd - (it.desc||0)), 0);
  else liq = (v.val||0)*(v.qtd||1);
  return Math.max(0, liq - (v.descTotal||0));
}

// Desconto total concedido na venda (item + geral), para exibição
function vDescontoTotal(v) { return Math.max(0, vBruto(v) - vTotal(v)); }

// Converte um valor de desconto (R$ ou %) em reais, limitado à base
function calcDesc(valor, tipo, base) {
  valor = parseFloat(valor) || 0;
  if (valor <= 0 || base <= 0) return 0;
  const rs = tipo === 'pct' ? base * valor / 100 : valor;
  return Math.max(0, Math.min(rs, base));
}

// Custo total da venda (requer array de produtos)
/* Resolve o custo unitário de um item.
   O código é identificador único e tem prioridade sobre o nome, que pode ter
   homônimos com custos diferentes. O catálogo de resgate cobre produtos que já
   foram excluídos do estoque. Retorna null se não houver como descobrir. */
function resolverCusto(prodId, nomeProd, prods) {
  const norm = s => (s||'').toLowerCase().trim().replace(/\s+/g,' ');
  const n = norm(nomeProd);
  let p = (prods||[]).find(x=>x.id===prodId);                       // 1. estoque, por código
  if (!p) p = CATALOGO_RESGATE.find(x=>x.id===prodId);              // 2. resgate, por código
  if (!p) p = (prods||[]).find(x=>norm(x.nome)===n);                // 3. estoque, por nome
  if (!p) p = CATALOGO_RESGATE.find(x=>norm(x.nome)===n);           // 4. resgate, por nome
  return p ? (parseFloat(p.custo)||0) : null;
}

/* Numera os produtos sequencialmente (#1 = mais antigo).
   É só um número de exibição — o `id` continua sendo o vínculo com as vendas e
   nunca muda. Números não são reaproveitados ao excluir, para que o #7 de hoje
   seja sempre o mesmo #7 de amanhã. */
/* Reserva os próximos `qtd` números e avança o contador. O contador (seqProduto)
   nunca retrocede, nem quando o produto de maior número é excluído — assim um
   número nunca aponta para duas peças diferentes ao longo do tempo. */
function reservarNums(d, qtd) {
  const maiorEmUso = d.produtos.reduce((m,p)=>Math.max(m, parseInt(p.num)||0), 0);
  const inicio = Math.max(maiorEmUso, parseInt(d.seqProduto)||0) + 1;
  d.seqProduto = inicio + qtd - 1;
  return inicio;
}

function numerarProdutos() {
  const d = dados();
  const semNum = d.produtos.filter(p=>!p.num);
  if (!semNum.length) return 0;
  // ordem do id = ordem de cadastro (uid() começa com o timestamp em base36)
  semNum.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  let n = reservarNums(d, semNum.length);
  semNum.forEach(p=>{ p.num = n++; });
  salvar(d);
  return semNum.length;
}

/* Roda as migrações automáticas ao abrir o sistema / trocar de conta / importar. */
function migrar() { migrarCustos(); numerarProdutos(); }

/* Congela o custo dentro de vendas e condicionais que ainda não o têm.
   Roda uma vez ao abrir o sistema. Sem isso, um registro antigo (ou uma
   condicional criada antes desta correção) voltaria a depender do produto
   continuar existindo no estoque — que é o que quebrava o relatório. */
function migrarCustos() {
  const d = dados();
  let mudou = 0;
  const congelar = it => {
    if (!it || it.custo != null) return;
    const c = resolverCusto(it.prodId, it.nomeProd || it.nome, d.produtos);
    if (c != null) { it.custo = c; mudou++; }
  };
  const percorrer = r => (r.itens && r.itens.length) ? r.itens.forEach(congelar) : congelar(r);
  d.vendas.forEach(percorrer);
  (d.condicionais||[]).forEach(percorrer);
  if (mudou) salvar(d);
  return mudou;
}

function vCusto(v, prods) {
  if (!prods) return 0;
  // Custo unitário: usa o valor gravado na venda (snapshot no momento da venda).
  // Só cai no produto atual para vendas antigas que não têm o custo gravado.
  const custoUnit = (it, id) => {
    if (it && it.custo != null) return parseFloat(it.custo) || 0;
    const p = prods.find(p => p.id === id);
    return p ? (parseFloat(p.custo) || 0) : 0;
  };
  if (v.itens && v.itens.length)
    return v.itens.reduce((s,it)=>s + custoUnit(it, it.prodId) * it.qtd, 0);
  return custoUnit(v, v.prodId) * (v.qtd||1);
}

// Gera entradas de receita reconhecida por mês:
// [{mes:'YYYY-MM', val:number, cst:number, pag:string}]
// Fiado: baseado nos pagamentos reais registrados.
// Demais (inclui Cartão de Crédito parcelado): valor cheio no mês da venda.
function gerarParcelas(v, prods) {
  const tot = vTotal(v);
  const cstTot = vCusto(v, prods);
  const mesVenda = v.data ? v.data.slice(0,7) : '';

  if (v.pag==='Fiado') {
    // Vendas antigas (anteriores à aba Fiado) não têm o array `pagamentos`.
    // Nesses casos mantém o comportamento antigo de parcelas fixas, para não
    // sumir com o histórico já registrado.
    if (!Array.isArray(v.pagamentos)) {
      const parc = parseInt(v.parcelas)||1;
      if (parc>1 && v.data) {
        const [yr,mo] = mesVenda.split('-').map(Number);
        return Array.from({length:parc}, (_,i)=>{
          const tm=mo-1+i, y=yr+Math.floor(tm/12), m=tm%12+1;
          return {mes:`${y}-${String(m).padStart(2,'0')}`, val:tot/parc, cst:cstTot/parc, pag:'Fiado'};
        });
      }
      return [{mes:mesVenda, val:tot, cst:cstTot, pag:'Fiado'}];
    }
    // Fiado novo: reconhece somente o que já foi efetivamente pago.
    // A forma classifica a receita pelo jeito que o dinheiro ENTROU: um fiado
    // quitado em PIX conta como PIX no relatório. Entrada sem forma informada
    // (ou de antes deste campo existir) continua contando como Fiado.
    return v.pagamentos.map(pg=>({
      mes: pg.data.slice(0,7),
      val: pg.valor,
      cst: tot>0 ? cstTot*(pg.valor/tot) : 0,
      pag: pg.forma || 'Fiado'
    }));
  }

  // Cartão de Crédito, Débito, PIX, Dinheiro: recebido à vista no mês da venda
  // (mesmo parcelado no cartão, a loja recebe o valor cheio de uma vez)
  return [{mes:mesVenda, val:tot, cst:cstTot, pag:v.pag}];
}

// Compat: valor reconhecido de uma venda (1ª parcela apenas — usado no hist)
function vRecon(v) {
  return gerarParcelas(v,null)[0]?.val || 0;
}


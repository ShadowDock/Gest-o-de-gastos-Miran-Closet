/* ============================================================
   DATA
   ============================================================ */
function dados() {
  try {
    const d = lerConta(getChave());
    if (!d) return { produtos:[], vendas:[], gastos:[], condicionais:[], encomendas:[], meta:0, seqProduto:0 };
    return { produtos:d.produtos||[], vendas:d.vendas||[], gastos:d.gastos||[], condicionais:d.condicionais||[], encomendas:d.encomendas||[], meta:d.meta||0, seqProduto:d.seqProduto||0 };
  } catch { return { produtos:[], vendas:[], gastos:[], condicionais:[], encomendas:[], meta:0 }; }
}

function salvar(d) { gravarConta(getChave(), d); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }


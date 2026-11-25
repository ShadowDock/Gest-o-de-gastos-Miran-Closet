# BuscaProduto

Etapa 01 da Nova Venda: busca por nome ou número + lista de resultados.

- Linha: `EtiquetaProduto` · nome · "N cor(es) · N un." muted.
- Número exato digitado: linha `is-exact` (fundo `brand-soft`, borda `brand`) com a dica `mc-kbd` "Enter ↵" — Enter adiciona direto.
- Produto que existe mas está zerado: `is-empty` + badge vinho "Sem estoque" (não some da lista: a vendedora entende o porquê).
- Depois de escolher, vira a barra `mc-picked`: etiqueta grande + nome + "Trocar".

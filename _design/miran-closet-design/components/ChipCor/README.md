# ChipCor

Cor da peça = bolinha com a cor real + nome. Junto com os ChipTamanho forma a linha "Cor → tamanhos" usada no Estoque.

- `<span class="mc-color"><span class="mc-swatch" style="background:#1d1a19"></span>Preto</span>`. A cor da bolinha é dado do produto (mapa nome→hex no app), não token.
- Linha de estoque: `mc-colorline` = ChipCor + `mc-sizes`; uma linha por cor.
- No formulário de produto, os itens adicionados viram `mc-chip` removíveis ("M · 3 un." + ✕), agrupados por cor.
- Cor sem hex conhecido: bolinha `surface-sand` com borda.

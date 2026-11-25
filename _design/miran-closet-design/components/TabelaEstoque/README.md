# TabelaEstoque

Tabela de produtos do Estoque, com busca no cabeçalho do card.

- Colunas: # (`EtiquetaProduto`) · Produto · Categoria (`Badge --outline`) · Cores e tamanhos (uma `mc-colorline` por cor, com `ChipTamanho` coloridos por estoque) · Total · Custo (muted) · Preço · Margem (sálvia; vinho se negativa) · Ações (Editar, Excluir).
- A coluna Cores e tamanhos é a estrela: a dona da loja vê de relance o que está acabando (ocre) e o que esgotou (vinho riscado).
- Vazios: "Estoque vazio" (com botão Adicionar produto) e "Nenhum resultado para “x”" (com Limpar busca).

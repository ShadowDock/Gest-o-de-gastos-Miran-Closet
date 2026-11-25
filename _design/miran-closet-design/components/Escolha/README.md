# Escolha

Botões grandes (72px) das etapas Cor e Tamanho da Nova Venda: rótulo em serif, quantidade embaixo. Pensados para clique rápido no balcão.

- `<button class="mc-choice" aria-pressed="true"><b>M</b><span>3 un.</span></button>`; para cor, comece com `mc-swatch`.
- Selecionado: borda `brand` 2px, fundo `brand-soft` e um brilho ✦ no canto.
- Tamanho sem estoque: `disabled` (aparece riscado, não some — a vendedora vê que acabou).
- Se o produto tem uma só cor/tamanho, a etapa é pulada (ver Etapas).

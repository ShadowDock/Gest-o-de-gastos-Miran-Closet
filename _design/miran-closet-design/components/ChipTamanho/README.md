# ChipTamanho

Cada tamanho é uma etiqueta tecida (borda + pesponto tracejado), com a quantidade ao lado. A cor diz o estado do estoque — a regra que já existia, agora legível.

- Markup: `<span class="mc-size"><b>M</b><small>3</small></span>`; envolva vários em `mc-sizes`.
- Estado: nada (> 3 un.) · `is-low` ocre (1–3 un.) · `is-out` vinho com o tamanho riscado (0 un.).
- Ordem fixa das letras: PP, P, M, G, GG, XG; numeração em ordem crescente.
- Use na coluna "Cores e tamanhos" do Estoque, uma linha por cor (ver ChipCor).

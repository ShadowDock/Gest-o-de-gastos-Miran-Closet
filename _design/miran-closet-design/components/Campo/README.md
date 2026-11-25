# Campo

Label em cima (`label`, 13px semibold), controle de 44px com borda `line-strong`, foco em `brand` com halo `brand-soft`.

- Estrutura: `<label class="mc-field"><span class="mc-label">…</span><input class="mc-input"></label>`. Opcional: `<span class="opt">(opcional)</span>` no label; dica embaixo com `mc-hint`.
- Dinheiro: `mc-input-group` com `mc-affix` "R$" + `mc-input mc-num`. Nunca peça para digitar "R$".
- Toggle R$/% (desconto no item e desconto geral): `mc-seg` dentro do grupo, botões com `aria-pressed`.
- Busca: `mc-search` com ícone `busca`.
- Layout: `mc-form-grid` (4 colunas) + `mc-span-2` / `mc-span-4`. Erro: `is-error` no input + `Alerta inline` acima do botão.

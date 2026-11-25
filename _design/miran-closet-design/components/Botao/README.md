# Botao

Botões em pílula, verbo primeiro, frase curta: "Finalizar venda", "Registrar entrada".

- `mc-btn--brand` (vermelho Miran): a ação que fecha a tela — Finalizar venda, Salvar produto, Entrar, Gerar relatório. **Uma por tela.**
- `mc-btn--ink`: ação forte secundária — Adicionar ao carrinho, Registrar entrada, Marcar como chegou.
- `mc-btn--ghost`: Cancelar, Voltar, Limpar, Exportar. `mc-btn--quiet`: ações de linha (Editar, Trocar).
- `mc-btn--danger` só dentro do modal de confirmação (Excluir, Apagar todos os dados); fora dele use `mc-btn--danger-ghost`. `mc-btn--warn` = Estornar.
- Tamanhos: padrão 44px, `--sm` 32px (dentro de cards e tabelas), `--icon` quadrado redondo — sempre com `aria-label`.
- Ícone de 16px à esquerda opcional; nunca emoji.

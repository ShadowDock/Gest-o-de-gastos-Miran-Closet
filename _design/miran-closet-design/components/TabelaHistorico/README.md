# TabelaHistorico

Histórico de Vendas: faixa de estatísticas (`mc-statline`) + tabela (Data · Cliente com a observação em itálico embaixo · Produto(s) · Qtd · Total · Pagamento · Status · Ação).

- `mc-statline` substitui "📋 42 venda(s) · ✅ 40 ativa(s)…": pílula linho com ícones de linha e números em negrito; total em dinheiro alinhado à direita.
- Célula de Total empilha até 3 linhas (`cell-stack`): valor · desconto em sálvia ("−R$ 20,00 desc. (de R$ 220,00)") · parcelas.
- Produto(s): um item por linha.
- Venda cancelada: `tr.is-cancelled` (50% de opacidade, total riscado, badge Cancelada); a ação troca de "Estornar" (ghost) para "Excluir" (danger-ghost). Ambas abrem o ModalConfirmacao.

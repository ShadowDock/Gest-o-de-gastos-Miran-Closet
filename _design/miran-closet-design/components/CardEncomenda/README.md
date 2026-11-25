# CardEncomenda

Cada encomenda é um **ticket** (picote com meia-lua dos lados) — a via do pedido que a loja guarda.

- Topo: cliente em serif + badge de status + contador de prazo `mc-due`: `--ok` "3d p/ prazo" · `--soon` ocre "vence hoje" · `--late` vinho cheio "5d de atraso".
- Metadados: data do pedido e prazo, com ícones.
- Corpo: descrição, ChipCor + ChipTamanho + quantidade, observação em itálico; à direita o valor combinado em `money-l` e "Sinal R$ X · Restante R$ Y".
- Ações mudam com o status: Aguardando → `ink` "Marcar como chegou"; Chegou → `brand` "Marcar como entregue"; sempre Editar / Cancelar (quiet) e Excluir no menu.
- Entregue: `is-done` (fundo creme). Cancelada: `is-cancelled` (opaca, item riscado).

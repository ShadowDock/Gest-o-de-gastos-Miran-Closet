# CardFiado

Cada conta de fiado é uma **caderneta**: o caderninho da loja, com margem vermelha e linhas pautadas nas entradas.

- Cabeça: nome do cliente em serif, data + itens, observação em itálico, badge de status à direita.
- Status (4): `success` ✓ Liquidado · `danger` "Sem pagamento · 12d" · `warning` "45d sem entrada" · neutro "Em dia · última há 3d".
- Total em `money-l`, barra fina sálvia (recebido/total), "Recebido R$ X · Saldo R$ Y".
- Entradas: uma por linha pautada (data · obs · + valor sálvia · remover).
- Rodapé: "Faltam R$ X" em ocre + `mc-btn--ink` "Registrar entrada" (abre o ModalEntrada).
- Liquidado: `is-settled` — fundo creme, sem sombra, carimbo "LIQUIDADO" inclinado no rodapé.

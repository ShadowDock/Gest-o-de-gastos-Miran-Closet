# ModalConfirmacao

O modal genérico usado em ~12 lugares. Ícone grande em círculo de tom, título serif em pergunta, mensagem que diz **o que acontece** (com nome e valor), Cancelar + ação.

- Ação muda cor e texto: Excluir → `mc-btn--danger` + `tone-danger` · Estornar → `mc-btn--warn` + `tone-warning` · Importar / Confirmar → `mc-btn--ink` + `tone-info` · Apagar todos os dados → `danger`, pedindo para digitar "APAGAR".
- Véu `scrim`, cartão `radius-lg`, `shadow-pop`. Esc e clique fora = Cancelar; foco inicial em Cancelar nas ações destrutivas.

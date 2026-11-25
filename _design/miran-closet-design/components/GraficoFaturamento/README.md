# GraficoFaturamento

Barras dos últimos 6 meses. Barras em `surface-sand`, **mês atual em `brand`** com o valor sempre visível; os outros mostram o valor no hover (tooltip `contrast`).

- Consumidor fornece: 6 meses `{mes, valor}`; altura = valor / maior valor.
- Rótulos em `eyebrow` minúsculo abreviado (jun, jul…); mês atual em `brand`.
- 3 linhas-guia `line`, sem eixo Y com números (o tooltip resolve). Sem gradientes, sem 3D.

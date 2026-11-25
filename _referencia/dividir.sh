#!/bin/bash
# Divide o index.ORIGINAL.html em arquivos separados SEM alterar uma linha de codigo.
# Cada faixa de linhas vai para exatamente um arquivo; juntas elas cobrem
# 1045..3357 (todo o conteudo do <script>) uma unica vez.
# Rodar de dentro de _referencia/
set -e

SRC=index.ORIGINAL.html
DEST=..

mkdir -p "$DEST/js" "$DEST/css" "$DEST/icons"

# ---- CSS: linhas 8..402 (entre <style> e </style>) ----
sed -n '8,402p' "$SRC" > "$DEST/css/app.css"

# ---- JS: faixas que cobrem 1045..3357 ----
corta() { sed -n "$1,$2p" "$SRC" > "$DEST/js/$3"; }

corta 1045 1111 auth.js
corta 1112 1221 contas.js
corta 1222 1236 dados.js
corta 1237 1259 nav.js
corta 1260 1334 util.js
corta 1335 1491 dashboard.js
corta 1492 1709 estoque.js
corta 1710 1859 valores.js
corta 1860 2267 venda.js
corta 2268 2316 gastos.js
corta 2317 2457 fiado.js
corta 2458 2651 encomendas.js
corta 2652 2970 condicionais.js
corta 2971 3080 historico.js
corta 3081 3194 relatorios.js
corta 3195 3263 config.js
corta 3264 3334 catalogo-resgate.js
corta 3335 3357 init.js

echo "divisao concluida"

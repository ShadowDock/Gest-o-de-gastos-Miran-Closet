/* ============================================================
   CORES DAS PECAS

   O componente ChipCor mostra a cor real da peca numa bolinha.
   A cor continua sendo TEXTO LIVRE no cadastro do produto, como
   sempre foi: nada muda no dado. Este arquivo so traduz o nome
   para um hex na hora de desenhar.

   Nome desconhecido devolve null, e o ChipCor usa a bolinha
   neutra de borda, como manda o README do componente.
   ============================================================ */

const CORES_HEX = {
  // neutros
  'preto': '#1d1a19', 'branco': '#fdfdfb', 'off white': '#f3ede4', 'offwhite': '#f3ede4',
  'cru': '#efe6d6', 'creme': '#f5ecdc', 'gelo': '#eef1f2', 'nude': '#e3c3ab',
  'bege': '#d9c3a5', 'areia': '#ded0b6', 'cinza': '#9a9a99', 'chumbo': '#5a5f63',
  'grafite': '#3d4043', 'prata': '#c7c9ca', 'dourado': '#c9a227',
  // marrons
  'marrom': '#6b4a35', 'caramelo': '#b07a4a', 'camel': '#c19a6b', 'chocolate': '#4a2f23',
  'terracota': '#b5563a', 'telha': '#a8503a', 'ferrugem': '#9c4a24', 'tabaco': '#8a5a2b',
  // azuis
  'azul': '#2d5fa6', 'azul claro': '#8fb6e0', 'azul royal': '#1f4fad', 'marinho': '#23324d',
  'azul marinho': '#23324d', 'jeans': '#5a7ba6', 'celeste': '#a8cde8', 'turquesa': '#3bada5',
  'petroleo': '#1f5f5c', 'petróleo': '#1f5f5c',
  // verdes
  'verde': '#3f7d4f', 'verde claro': '#8fc79a', 'verde militar': '#55603c',
  'verde oliva': '#6b6b3a', 'oliva': '#6b6b3a', 'musgo': '#4a5a3a', 'menta': '#a8d9c3',
  // vermelhos e rosas
  'vermelho': '#c3252b', 'vinho': '#6e1f2a', 'bordo': '#6e1f2a', 'bordô': '#6e1f2a',
  'rosa': '#e39aae', 'rosa cha': '#e3b7a8', 'rosa chá': '#e3b7a8', 'rosa bebe': '#f2cdd6',
  'rosa bebê': '#f2cdd6', 'pink': '#d8386f', 'coral': '#ed675e', 'salmao': '#ec9382',
  'salmão': '#ec9382', 'pessego': '#f2bda0', 'pêssego': '#f2bda0',
  // amarelos e laranjas
  'amarelo': '#e8c23c', 'mostarda': '#c79a24', 'laranja': '#e07628',
  // roxos
  'roxo': '#6b3f8e', 'lilas': '#b89ed1', 'lilás': '#b89ed1', 'lavanda': '#c9b8e0',
  'uva': '#5b3f6b', 'ameixa': '#5b3f6b',
  // estampas e multicores nao tem cor unica
  'estampado': null, 'estampada': null, 'floral': null, 'listrado': null, 'xadrez': null,
  'colorido': null, 'multicolor': null
};

/* Normaliza para comparar: minusculas, sem acento, hifen vira espaco
   ("off-white" = "off white") e espacos colapsados. */
function normCor(s) {
  return String(s || '')
    .toLowerCase().trim()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ');
}

/* Devolve o hex da cor ou null quando nao da para saber.
   Alem do nome exato, aceita nome composto ("Verde militar escuro")
   casando pela chave mais especifica que couber. */
function corHex(nome) {
  const n = normCor(nome);
  if (!n) return null;

  // mapa normalizado, construido uma vez
  if (!corHex._mapa) {
    corHex._mapa = {};
    for (const k of Object.keys(CORES_HEX)) corHex._mapa[normCor(k)] = CORES_HEX[k];
  }
  const m = corHex._mapa;
  if (n in m) return m[n];

  // tenta a chave mais longa que aparece dentro do nome
  let achou = null, tam = 0;
  for (const k of Object.keys(m)) {
    if (k.length > tam && (n === k || n.startsWith(k + ' ') || n.includes(' ' + k))) {
      achou = m[k]; tam = k.length;
    }
  }
  return achou;
}

/* Markup do ChipCor. Sem cor conhecida, bolinha neutra com borda. */
function chipCor(nome) {
  if (!nome) return '';
  const hex = corHex(nome);
  const estilo = hex
    ? `background:${hex}`
    : 'background:var(--surface-sand);border:1px solid var(--line-strong)';
  return `<span class="mc-color"><span class="mc-swatch" style="${estilo}"></span>${nome}</span>`;
}

/* ============================================================
   HELPERS DE RENDER DO DESIGN SYSTEM

   Pedacos de markup que mais de uma tela usa, montados sempre do
   mesmo jeito. Substituem os bdg* antigos conforme as telas vao
   sendo convertidas; os dois convivem ate a ultima tela.
   ============================================================ */

/* Data curta para dentro de tabela: 24/11 */
function fdtCurto(iso) {
  if (!iso) return '—';
  const [, m, d] = String(iso).split('-');
  return d && m ? `${d}/${m}` : '—';
}

/* Etiqueta da forma de pagamento, com icone e a cor que o design
   reservou para cada uma. `parcelas` so aparece no credito. */
function badgePag(pag, parcelas) {
  const n = parseInt(parcelas) || 1;
  const mapa = {
    'PIX':               { cls: 'mc-badge--pix',     ic: '',          txt: 'Pix' },
    'Dinheiro':          { cls: 'mc-badge--success', ic: 'dinheiro',  txt: 'Dinheiro' },
    'Cartão de Débito':  { cls: 'mc-badge--debit',   ic: 'cartao',    txt: 'Débito' },
    'Cartão de Crédito': { cls: 'mc-badge--info',    ic: 'cartao',    txt: n > 1 ? `Crédito ${n}×` : 'Crédito' },
    'Fiado':             { cls: 'mc-badge--warning', ic: 'caderneta', txt: 'Fiado' }
  };
  const b = mapa[pag] || { cls: 'mc-badge--outline', ic: '', txt: pag || '—' };
  return `<span class="mc-badge ${b.cls}">${b.ic ? `<i data-i="${b.ic}"></i>` : ''}${b.txt}</span>`;
}

/* A barra da Proporcao usa o mesmo tom do badge da forma. Vive aqui,
   colado no badgePag, para as duas cores nunca saírem de sincronia. */
function meterPag(pag) {
  const mapa = {
    'PIX':               'is-pix',
    'Dinheiro':          'is-success',
    'Cartão de Débito':  'is-debit',
    'Cartão de Crédito': 'is-info',
    'Fiado':             'is-warning'
  };
  return mapa[pag] || '';
}

/* Etiqueta tecida do tamanho. A cor diz o estado do estoque.
   Sem `qtd`, e so a etiqueta (uso em venda/historico). */
function chipTam(tam, qtd) {
  if (!tam) return '';
  let cls = '';
  if (qtd != null) cls = qtd <= 0 ? ' is-out' : (qtd <= 3 ? ' is-low' : '');
  return `<span class="mc-size${cls}"><b>${tam}</b>${qtd != null ? `<small>${qtd}</small>` : ''}</span>`;
}

/* Celula "peca": nome + tamanho + cor, sempre nessa ordem. */
function celulaProduto(nome, tam, cor) {
  return `<div class="mc-cell-product">${nome || '—'}${chipTam(tam)}${chipCor(cor)}</div>`;
}

/* Ordem fixa dos tamanhos, como manda o ChipTamanho. Numericos
   depois das letras, em ordem crescente. */
const ORDEM_TAM = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'Único'];
function ordenarTamanhos(lista) {
  return [...lista].sort((a, b) => {
    const ia = ORDEM_TAM.indexOf(a.tam), ib = ORDEM_TAM.indexOf(b.tam);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    const na = parseFloat(a.tam), nb = parseFloat(b.tam);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return String(a.tam).localeCompare(String(b.tam));
  });
}

/* Valor em dinheiro no estilo do design: "R$" pequeno e elevado +
   numero em Jost. Fora de tabela.

   Negativo tem um porem: o brl() devolve "-R$ 2.209,17", com o sinal
   ANTES do R$. Tirar so o "R$ " do comeco nao casa, e o resultado
   saia "R$ -R$ 2.209,17". Entao o sinal e separado na mao e volta na
   frente do cifrao, que e onde ele se le. */
function valorMc(v, tamanho, brand) {
  const n = parseFloat(v) || 0;
  const neg = n < 0;
  const num = brl(Math.abs(n)).replace(/^R\$\s*/, '');
  return `<span class="mc-money mc-money--${tamanho || 'l'}${brand ? ' mc-money--brand' : ''}">` +
         `${neg ? '−' : ''}<span class="cur">R$</span>${num}</span>`;
}

/* Desenha os icones Solar dentro de um trecho recem-inserido. */
function icones(el) {
  if (window.Miran && el) Miran.hydrate(el);
}

/* ============================================================
   NUMEROS QUE NAO CABEM

   Um valor grande (R$ 100.000.000,01) nao cabe no tamanho de fonte
   do design e vazava por cima da celula vizinha. Em vez de diminuir
   a fonte para todo mundo, aqui o numero so encolhe QUANDO precisa,
   ate um piso legivel. Valor normal continua no tamanho original.
   ============================================================ */
function ajustarValores(raiz) {
  const alvos = (raiz || document).querySelectorAll('.mc-money, .mc-kpi__value');
  alvos.forEach(el => {
    el.style.fontSize = '';               // volta ao tamanho do design
    const caixa = el.parentElement;
    if (!caixa) return;
    // espaco util = largura interna MENOS o padding do container,
    // senao o calculo sobra e o numero continua vazando
    const cs = getComputedStyle(caixa);
    const disponivel = caixa.clientWidth
      - (parseFloat(cs.paddingLeft) || 0)
      - (parseFloat(cs.paddingRight) || 0);
    if (disponivel <= 0) return;

    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    const piso = Math.max(14, Math.round(base * 0.5));
    /* Em elemento inline o scrollWidth nao reporta o excesso de forma
       confiavel, entao olha os dois sinais: a largura da caixa contra o
       espaco util, e o proprio elemento rolando dentro de si. */
    const naoCabe = () =>
      el.getBoundingClientRect().width > disponivel + 0.5 ||
      el.scrollWidth > el.clientWidth + 1;

    let tam = base, i = 0;
    while (naoCabe() && tam > piso && i < 40) {
      tam -= 1;
      el.style.fontSize = tam + 'px';
      i++;
    }
    if (tam === base) el.style.fontSize = '';   // coube sem mexer
  });
}

/* ============================================================
   SIDEBAR: cheia ou so com icones

   O design system traz a classe .mc-side--mini mas nenhuma media
   query. Quem decide o momento e a aplicacao, aqui.
   ============================================================ */
const MQ_SIDEBAR_MINI = window.matchMedia('(max-width: 900px)');

function aplicarSidebarMini() {
  const el = document.getElementById('sidebar');
  if (el) el.classList.toggle('mc-side--mini', MQ_SIDEBAR_MINI.matches);
}

function iniciarLayout() {
  aplicarSidebarMini();
  MQ_SIDEBAR_MINI.addEventListener('change', aplicarSidebarMini);

  // As fontes carregam depois do primeiro desenho. Medir antes disso da
  // a largura da fonte de reserva, e o numero volta a nao caber quando a
  // Jost entra. Entao mede de novo assim que as fontes estiverem prontas.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ajustarValores()).catch(() => {});
  }
  // ao mudar a largura, os numeros podem precisar de outro tamanho
  let t = null;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => ajustarValores(), 120);
  });
}

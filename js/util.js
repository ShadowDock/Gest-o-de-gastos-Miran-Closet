/* ============================================================
   UTILS
   ============================================================ */
function brl(v) { return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0); }

function fdt(iso) {
  if (!iso) return '—';
  const [y,m,d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function hoje() { return new Date().toISOString().split('T')[0]; }
function mesAtual() { return hoje().slice(0,7); }

function u6m() {
  const arr = [];
  const n = new Date();
  for (let i=5;i>=0;i--) {
    const d = new Date(n.getFullYear(), n.getMonth()-i, 1);
    arr.push(d.toISOString().slice(0,7));
  }
  return arr;
}

function lblMes(ym) {
  const ms = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const [y,m] = ym.split('-');
  return ms[parseInt(m)-1]+' '+y.slice(2);
}

function bdgPag(p) {
  const m = {Dinheiro:'bg',PIX:'bv','Cartão de Crédito':'bb','Cartão de Débito':'by',Fiado:'br'};
  return `<span class="bdg ${m[p]||'bgr'}">${p}</span>`;
}

function bdgCat(c) {
  const m = {Camiseta:'bv',Calça:'bb',Vestido:'by',Shorts:'bg',Jaqueta:'bgr',Saia:'by',Blusa:'bv',Moletom:'bgr',Outro:'bgr'};
  return `<span class="bdg ${m[c]||'bgr'}">${c}</span>`;
}

function bdgGasto(c) {
  const m = {'Compra de estoque':'bv',Frete:'by',Embalagem:'bb',Marketing:'bg',Outros:'bgr'};
  return `<span class="bdg ${m[c]||'bgr'}">${c}</span>`;
}

/* ============================================================
   TOAST
   ============================================================ */
/* Aviso no canto, some sozinho em 3s. A linha fina embaixo mostra o
   tempo correndo. `detalhe` e opcional: a segunda linha, com o dado
   concreto (valor, nome, arquivo). */
function toast(msg, tipo='success', detalhe='') {
  const mapa = {
    success: { tone:'tone-success', ic:'check'  },
    error:   { tone:'tone-danger',  ic:'fechar' },
    warning: { tone:'tone-warning', ic:'alerta' },
    info:    { tone:'tone-info',    ic:'info'   }
  };
  const m = mapa[tipo] || mapa.success;
  const t = document.createElement('div');
  t.className = 'mc-toast';
  t.innerHTML =
    `<span class="mc-toast__icon ${m.tone}"><i data-i="${m.ic}"></i></span>` +
    `<span class="mc-toast__text"><b>${msg}</b>${detalhe?`<small>${detalhe}</small>`:''}</span>` +
    `<button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Fechar"><i data-i="fechar"></i></button>` +
    `<span class="mc-toast__timer"></span>`;
  const fechar = () => { t.classList.add('is-out'); setTimeout(()=>t.remove(), 250); };
  t.querySelector('button').onclick = fechar;
  document.getElementById('toastWrap').appendChild(t);
  if (window.Miran) Miran.hydrate(t);
  setTimeout(fechar, 3000);
}

/* ============================================================
   MODAL
   ============================================================ */
let _moCb = null;

/* O modal de confirmacao e o mesmo em uns doze lugares. A assinatura
   nao mudou: quem chama continua passando o emoji e a classe antiga do
   botao, e aqui dentro isso vira o icone Solar, o tom do circulo e a
   cor do botao que o design pede. Assim nenhuma tela precisou mudar. */
const MO_ICONE = {
  '🗑️': 'lixeira',    // excluir
  '↩️': 'estornar',       // estornar, devolver
  '⬆️': 'enviar',         // importar
  '⚠️': 'alerta',         // atencao
  '📦': 'pacote'            // encomenda
};
const MO_TOM = {
  'btn-d': { tom:'tone-danger',  btn:'mc-btn--danger' },
  'btn-w': { tom:'tone-warning', btn:'mc-btn--warn'   },
  'btn-p': { tom:'tone-info',    btn:'mc-btn--ink'    },
  'btn-s': { tom:'tone-success', btn:'mc-btn--ink'    }
};

function abrirMo(ic,ttl,msg,txtBtn,cls,cb) {
  const icone = MO_ICONE[ic] || 'info';
  const t = MO_TOM[cls] || MO_TOM['btn-p'];

  const elIc = document.getElementById('mo-ic');
  elIc.className = `mc-modal__icon ${t.tom}`;
  elIc.innerHTML = `<i data-i="${icone}"></i>`;

  document.getElementById('mo-ttl').textContent = ttl;
  document.getElementById('mo-msg').textContent = msg;

  const b = document.getElementById('mo-btn');
  b.innerHTML = `<i data-i="${icone}"></i>${txtBtn}`;
  b.className = `mc-btn ${t.btn}`;

  _moCb = cb;
  const mo = document.getElementById('mo');
  mo.classList.add('open');
  if (window.Miran) Miran.hydrate(mo);
  // em acao destrutiva o foco comeca no Cancelar, para o Enter nao apagar nada
  document.getElementById('mo-cancelar')?.focus();
}

function fecharMo() { document.getElementById('mo').classList.remove('open'); _moCb=null; }
function confirmarMo() { if(_moCb) _moCb(); fecharMo(); }

/* Esc fecha o modal, como qualquer caixa de dialogo. */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const mo = document.getElementById('mo');
  if (mo && mo.classList.contains('open')) fecharMo();
});


/* Escapa texto para dentro de um atributo HTML (value="..."), usado pelos
   formularios que editam um registro existente na propria linha/modal.
   Sem isso, uma descricao com aspas quebraria o markup. */
function escAttr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

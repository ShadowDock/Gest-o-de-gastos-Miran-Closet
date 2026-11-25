const CONTAS_KEY = 'loja_contas';
const ATIVA_KEY  = 'loja_conta_ativa';
const AV_CORES   = ['#d4607f','#c9a0b4','#b07eb8','#e8859f','#9b6ea0','#d49bc8','#c87090','#a06080'];

function getContas() {
  try { return JSON.parse(localStorage.getItem(CONTAS_KEY) || '[]'); } catch { return []; }
}
function salvarContas(c) { localStorage.setItem(CONTAS_KEY, JSON.stringify(c)); }
function getIdAtivo()    { return localStorage.getItem(ATIVA_KEY); }
function getChave()      { return 'loja_roupas_data_' + getIdAtivo(); }

function avCor(nome)   { return AV_CORES[(nome||'?').toUpperCase().charCodeAt(0) % AV_CORES.length]; }
function avLetra(nome) { return (nome||'?').charAt(0).toUpperCase(); }

/* Avatar no design system: em vez de um hex qualquer, uma das variacoes
   previstas do mc-avatar. A escolha e sempre a mesma para o mesmo nome,
   entao cada conta continua tendo a sua cor. */
const AV_VARIACOES = ['', 'mc-avatar--ink', 'mc-avatar--sage', 'mc-avatar--plum', 'mc-avatar--sand'];
function avVariacao(nome) {
  return AV_VARIACOES[(nome||'?').toUpperCase().charCodeAt(0) % AV_VARIACOES.length];
}

function mostrarOverlayConta() {
  document.getElementById('conta-overlay').classList.remove('hidden');
  voltarListaContas();
  renderContaCards();
}
function esconderOverlayConta() { document.getElementById('conta-overlay').classList.add('hidden'); }

function renderContaCards() {
  const contas = getContas();
  const grid = document.getElementById('conta-cards');

  const cards = contas.map(c => {
    let stats = 'Conta vazia';
    try {
      const cd = lerConta('loja_roupas_data_' + c.id) || {};
      const np = (cd.produtos||[]).length;
      const nv = (cd.vendas||[]).filter(v=>!v.cancelada).length;
      if (np || nv) stats = `${np} produto(s) · ${nv} venda(s)`;
    } catch {}
    return `<div class="mc-acc" onclick="entrarConta('${c.id}')">
      <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Excluir conta"
        onclick="event.stopPropagation();excluirConta('${c.id}')"><i data-i="fechar"></i></button>
      <span class="mc-avatar mc-avatar--lg ${avVariacao(c.nome)}">${avLetra(c.nome)}</span>
      <b>${c.nome}</b>
      <small>${stats}</small>
    </div>`;
  }).join('');

  // o card de criar vem sempre por ultimo, inclusive quando nao ha conta nenhuma
  grid.innerHTML = cards +
    `<div class="mc-acc mc-acc--new" onclick="mostrarFormConta()"><i data-i="novaconta"></i>Criar nova conta</div>`;

  if (window.Miran) Miran.hydrate(grid);
}

function mostrarFormConta() {
  document.getElementById('cs-lista').style.display = 'none';
  document.getElementById('cs-form').style.display  = '';
  setTimeout(() => document.getElementById('nc-nome').focus(), 50);
}
function voltarListaContas() {
  document.getElementById('cs-lista').style.display = '';
  document.getElementById('cs-form').style.display  = 'none';
  const el = document.getElementById('nc-nome');
  if (el) el.value = '';
}

function criarConta() {
  const nome = (document.getElementById('nc-nome').value || '').trim();
  if (!nome) { document.getElementById('nc-nome').focus(); return; }
  const contas = getContas();
  const nova = { id: uid(), nome, criadaEm: new Date().toISOString() };
  contas.push(nova);
  salvarContas(contas);
  entrarConta(nova.id);
}

function entrarConta(id) {
  localStorage.setItem(ATIVA_KEY, id);
  esconderOverlayConta();
  atualizarSbConta();
  migrar();
  navTo('dashboard');
  const nome = getContas().find(c => c.id === id)?.nome || '';
  toast(`Bem-vinda, ${nome}! 💕`, 'info');
}

function logout() {
  localStorage.removeItem(ATIVA_KEY);
  mostrarOverlayConta();
}

function excluirConta(id) {
  const c = getContas().find(x => x.id === id);
  abrirMo('🗑️', 'Excluir conta?',
    `Deseja excluir a conta "${c?.nome}"? Todos os dados serão permanentemente apagados.`,
    'Excluir', 'btn-d', () => {
      const cs = getContas().filter(x => x.id !== id);
      salvarContas(cs);
      apagarConta('loja_roupas_data_' + id);
      if (getIdAtivo() === id) localStorage.removeItem(ATIVA_KEY);
      renderContaCards();
      toast('Conta excluída', 'warning');
      if (!getIdAtivo()) mostrarOverlayConta();
    });
}

function atualizarSbConta() {
  const id = getIdAtivo();
  if (!id) return;
  const c = getContas().find(x => x.id === id);
  if (!c) return;
  const av = document.getElementById('sb-conta-av');
  const nm = document.getElementById('sb-conta-nome');
  if (av) { av.className = ('mc-avatar ' + avVariacao(c.nome)).trim(); av.textContent = avLetra(c.nome); }
  if (nm) nm.textContent = c.nome;
}


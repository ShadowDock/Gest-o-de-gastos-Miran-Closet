/* ============================================================
   CONFIGURAÇÕES

   Seis cards: conta, aparencia, backup, atualizacoes, resumo e a
   zona de perigo. O backup e o unico lugar que tira os dados deste
   navegador, entao o texto dele insiste nisso.
   ============================================================ */

/* ============================================================
   TEMA DIA / NOITE

   A escolha e do APARELHO, nao da conta: quem abre o app no
   celular a noite quer escuro ali, e claro no computador da loja.
   Por isso vive no localStorage e nao entra no backup.

   Quem aplica o tema na abertura e o script no <head>, antes do
   CSS pintar; aqui so ficam a troca e o estado dos botoes.
   ============================================================ */
const TEMA_KEY = 'mirancloset_tema';

function temaAtual() {
  try {
    const t = localStorage.getItem(TEMA_KEY);
    if (t === 'noite' || t === 'dia') return t;
  } catch (e) { /* sem localStorage */ }
  return document.documentElement.getAttribute('data-theme') || 'dia';
}

function setTema(t) {
  if (t !== 'dia' && t !== 'noite') return;
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(TEMA_KEY, t); } catch (e) { /* sem localStorage */ }
  pintarSegTema();
  // a barra do navegador no celular acompanha o fundo da tela. A cor sai
  // do token, nunca de um hex escrito aqui; sem token, deixa como estava.
  const meta = document.querySelector('meta[name="theme-color"]');
  const fundo = getComputedStyle(document.documentElement)
    .getPropertyValue('--surface-ground').trim();
  if (meta && fundo) meta.setAttribute('content', fundo);
  toast(t === 'noite' ? 'Tema noite' : 'Tema dia', 'info',
        'Vale só neste aparelho');
}

function pintarSegTema() {
  const t = temaAtual();
  const dia = document.getElementById('tema-dia');
  const noite = document.getElementById('tema-noite');
  if (dia)   dia.setAttribute('aria-pressed',   t === 'dia'   ? 'true' : 'false');
  if (noite) noite.setAttribute('aria-pressed', t === 'noite' ? 'true' : 'false');
}

/* ============================================================
   BACKUP
   ============================================================ */
function exportar() {
  const d=dados();
  const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=`mirancloset_backup_${hoje()}.json`; a.click();
  URL.revokeObjectURL(url);
  toast('Backup exportado', 'success', `mirancloset_backup_${hoje()}.json`);
}

function importar(e) {
  const file=e.target.files[0]; if(!file) return;
  const r=new FileReader();
  r.onload=ev=>{
    try {
      const imp=JSON.parse(ev.target.result);
      if (!imp.produtos||!imp.vendas||!imp.gastos) { toast('Arquivo JSON inválido','error','Faltam produtos, vendas ou gastos'); return; }
      abrirMo('⬆️','Importar os dados?','Tudo que está nesta conta agora é substituído pelo conteúdo do arquivo. Não dá para desfazer.','Importar','btn-w',()=>{
        salvar(imp);
        migrar();   // backup antigo pode vir sem custos nem numeração
        toast('Dados importados', 'success', file.name); renderConfig();
      });
    } catch { toast('Erro ao ler o arquivo','error','O arquivo não é um JSON válido'); }
  };
  r.readAsText(file); e.target.value='';
}

function limparTudo() {
  abrirMo('⚠️','Apagar todos os dados?','Produtos, vendas, gastos, condicionais, fiados e encomendas desta conta somem para sempre. Exporte um backup antes.','Apagar tudo','btn-d',()=>{
    salvar({produtos:[],vendas:[],gastos:[]});
    toast('Dados apagados','warning','Esta conta ficou vazia'); renderConfig();
  });
}

/* ============================================================
   A TELA
   ============================================================ */
function renderConfig() {
  const d=dados();
  const kb=(JSON.stringify(d).length/1024).toFixed(1);
  const totV=d.vendas.filter(v=>!v.cancelada).reduce((s,v)=>s+vRecon(v),0);

  pintarSegTema();

  const id = getIdAtivo();
  const c  = getContas().find(x=>x.id===id);
  const todas = getContas();
  const elConta=document.getElementById('config-conta-info');
  if (c && elConta) {
    elConta.innerHTML=`
      <div class="mc-row" style="gap:var(--space-5);flex-wrap:nowrap">
        <span class="mc-avatar mc-avatar--xl ${avVariacao(c.nome)}">${avLetra(c.nome)}</span>
        <div class="mc-stack" style="gap:2px;min-width:0">
          <b class="mc-serif" style="font-size:22px;line-height:28px">${c.nome}</b>
          <span class="mc-muted" style="font-size:13px">ID <span class="mc-code">${c.id}</span> · ${todas.length} conta(s) neste aparelho</span>
        </div>
      </div>`;
  }

  const sel=document.getElementById('cfg-vendido');
  if (sel) sel.textContent=`${brl(totV)} vendidos`;

  const el=document.getElementById('sys-info');
  el.innerHTML=`
    <div class="mc-stack" style="gap:var(--space-4)">
      <div class="mc-tiles">
        <div class="mc-tile"><b>${d.produtos.length}</b><span>Produtos</span></div>
        <div class="mc-tile"><b>${d.vendas.length}</b><span>Vendas</span></div>
        <div class="mc-tile"><b>${d.gastos.length}</b><span>Gastos</span></div>
        <div class="mc-tile"><b>${kb}</b><span>KB usados</span></div>
      </div>
      <span class="mc-muted" style="font-size:13px">Chave de armazenamento <span class="mc-code">loja_roupas_data_${id||'?'}</span></span>
    </div>`;

  icones(document.getElementById('sec-config'));
  renderInfoUpd();
}

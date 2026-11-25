/* ============================================================
   GASTOS

   Formulario numa linha so, tabela embaixo com o total no cabecalho,
   e a edicao acontece na propria linha: o lapis troca a linha por
   campos, com fundo rosa claro para marcar que aquilo esta aberto.
   ============================================================ */
const GASTO_CATS = ['Compra de estoque','Frete','Embalagem','Marketing','Outros'];

/* id do gasto que esta sendo editado na propria linha (null = nenhum) */
let _editGastoId = null;

/* Faixa de aviso do formulario de lancamento, logo acima do botao.
   `onde` 'novo' e o card de cima; 'edicao' e a faixa dentro da linha
   aberta, que nao pode ser redesenhada (perderia o que foi digitado). */
function alertaGasto(onde, tipo, html) {
  const el = document.getElementById(onde === 'edicao' ? 'ge-alert' : 'gasto-alert');
  if (!el) return;
  if (!html) { el.innerHTML = ''; return; }
  const ic = tipo === 'success' ? 'check' : (tipo === 'info' ? 'info' : 'alerta');
  el.innerHTML = `<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

function registrarGasto() {
  const desc=document.getElementById('g-desc').value.trim();
  const cat=document.getElementById('g-cat').value;
  const val=parseFloat(document.getElementById('g-val').value);
  const data=document.getElementById('g-data').value;

  if (!desc||!cat||isNaN(val)||val<=0||!data) {
    alertaGasto('novo','danger','<b>Faltam dados do gasto.</b> Descrição, categoria, valor e data são obrigatórios.');
    return;
  }
  alertaGasto('novo','danger','');

  const d=dados();
  d.gastos.push({id:uid(),desc,cat,val,data});
  salvar(d); toast('Gasto registrado');
  document.getElementById('g-desc').value='';
  document.getElementById('g-cat').value='';
  document.getElementById('g-val').value='';
  document.getElementById('g-data').value=hoje();
  renderGastos();
}

function excluirGasto(id) {
  const d=dados(), g=d.gastos.find(x=>x.id===id);
  abrirMo('🗑️','Excluir gasto?',`Deseja excluir "${g?.desc}"?`,'Excluir','btn-d',()=>{
    const dd=dados(); dd.gastos=dd.gastos.filter(x=>x.id!==id); salvar(dd);
    if (_editGastoId===id) _editGastoId=null;
    toast('Gasto excluído','warning'); renderGastos();
  });
}

/* ---- edicao na propria linha -------------------------------------------
   O lapis troca a linha por campos editaveis. Nada e gravado ate clicar em
   Salvar; Cancelar devolve a linha como estava. */
function editarGasto(id) {
  if (!dados().gastos.find(g=>g.id===id)) return;
  _editGastoId = id;
  renderGastos();
  document.getElementById('ge-desc')?.focus();
}

function cancelarEdicaoGasto() {
  _editGastoId = null;
  renderGastos();
}

function salvarEdicaoGasto() {
  const id = _editGastoId;
  if (!id) return;
  const desc = (document.getElementById('ge-desc')?.value || '').trim();
  const cat  = document.getElementById('ge-cat')?.value || '';
  const val  = parseFloat(document.getElementById('ge-val')?.value);
  const data = document.getElementById('ge-data')?.value || '';

  if (!desc||!cat||isNaN(val)||val<=0||!data) {
    // nao redesenha a linha: o que ja foi digitado continua la
    alertaGasto('edicao','danger','<b>Faltam dados do gasto.</b> Descrição, categoria, valor e data são obrigatórios.');
    return;
  }

  const dd = dados();
  const i = dd.gastos.findIndex(g=>g.id===id);
  if (i===-1) { _editGastoId=null; renderGastos(); return; }
  dd.gastos[i] = {...dd.gastos[i], desc, cat, val, data};
  salvar(dd);
  _editGastoId = null;
  toast('Gasto atualizado');
  renderGastos();
}

/* opcoes do select de categoria, preservando uma categoria antiga que nao
   esteja mais na lista (backup de outra epoca, por exemplo) */
function optsCatGasto(atual) {
  const lista = GASTO_CATS.includes(atual) || !atual ? GASTO_CATS : [atual, ...GASTO_CATS];
  return lista.map(c=>`<option${c===atual?' selected':''}>${c}</option>`).join('');
}

function linhaGasto(g) {
  return `<tr>
    <td class="mc-num mc-muted" title="${escAttr(fdt(g.data))}">${fdtCurto(g.data)}</td>
    <td class="strong">${g.desc}</td>
    <td><span class="mc-badge mc-badge--outline">${g.cat||'—'}</span></td>
    <td class="num strong">${brl(g.val)}</td>
    <td><div class="actions">
      <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Editar" title="Editar" onclick="editarGasto('${g.id}')"><i data-i="editar"></i></button>
      <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Excluir" title="Excluir" onclick="excluirGasto('${g.id}')"><i data-i="lixeira"></i></button>
    </div></td>
  </tr>`;
}

/* A linha aberta ocupa a largura toda da tabela, com fundo rosa claro:
   fica obvio que aquela linha esta sendo mexida. */
function linhaGastoEdicao(g) {
  const tecla = `onkeydown="if(event.key==='Enter')salvarEdicaoGasto();if(event.key==='Escape')cancelarEdicaoGasto()"`;
  return `<tr class="gasto-edit">
    <td colspan="5" style="padding:14px var(--space-6);background:var(--brand-soft)">
      <div class="mc-form-grid" style="grid-template-columns:150px 1.6fr 1fr 150px auto;align-items:center">
        <input class="mc-input mc-num" type="date" id="ge-data" value="${escAttr(g.data)}">
        <input class="mc-input" type="text" id="ge-desc" value="${escAttr(g.desc)}" placeholder="Descrição" ${tecla}>
        <select class="mc-select" id="ge-cat">${optsCatGasto(g.cat)}</select>
        <span class="mc-input-group">
          <span class="mc-affix">R$</span>
          <input class="mc-input mc-num" type="number" id="ge-val" min="0" step="0.01" value="${escAttr(g.val)}" ${tecla}>
        </span>
        <div class="mc-row" style="gap:6px;flex-wrap:nowrap">
          <button class="mc-btn mc-btn--ink mc-btn--sm" onclick="salvarEdicaoGasto()">Salvar</button>
          <button class="mc-btn mc-btn--quiet mc-btn--sm" onclick="cancelarEdicaoGasto()">Cancelar</button>
        </div>
      </div>
      <div id="ge-alert" style="margin-top:12px"></div>
    </td>
  </tr>`;
}

function renderGastos() {
  const d=dados();
  const lista=[...d.gastos].sort((a,b)=>b.data>a.data?1:-1);
  const tot=lista.reduce((s,g)=>s+g.val,0);

  const dt=document.getElementById('g-dt');
  if (dt) dt.textContent=new Date().toLocaleDateString('pt-BR',
    { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  const lbl=document.getElementById('gastos-tot');
  if (lbl) lbl.textContent=`Total: ${brl(tot)}`;
  if (!document.getElementById('g-data').value) document.getElementById('g-data').value=hoje();

  // se o gasto em edicao sumiu (excluido em outra aba), sai do modo edicao
  if (_editGastoId && !lista.some(g=>g.id===_editGastoId)) _editGastoId=null;

  const el=document.getElementById('gastos-table');
  el.innerHTML = !lista.length
    ? `<div class="mc-empty">
         <div class="mc-empty__art"><i data-i="recibo"></i><i data-i="brilho" class="mc-i--spark"></i></div>
         <h4>Sem gastos registrados</h4>
         <p>Lance acima a primeira despesa do mês para acompanhar o que sai do caixa.</p>
         <button class="mc-btn mc-btn--ghost" onclick="document.getElementById('g-desc').focus()"><i data-i="mais"></i>Lançar gasto</button>
       </div>`
    : `<div class="mc-table-wrap"><table class="mc-table">
         <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th><th></th></tr></thead>
         <tbody>${lista.map(g=> g.id===_editGastoId ? linhaGastoEdicao(g) : linhaGasto(g)).join('')}</tbody>
       </table></div>`;
  icones(el);
}

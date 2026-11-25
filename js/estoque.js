/* ============================================================
   ESTOQUE
   ============================================================ */
let editPId = null;
let varLista = []; // [{cor, tamanhos:[{tam,qtd}]}] em edição no formulário de produto

/* ---- Formatos de produto ------------------------------------------------
   Antigo  (até 07/2026): 1 registro = 1 cor.  { cor, tamanhos:[{tam,qtd}] }
   Novo    (a partir de agora):               { variacoes:[{cor, tamanhos:[…]}] }
   Os produtos antigos continuam como estão — tudo abaixo lê os dois. */

// Normaliza qualquer produto para [{cor, tamanhos:[{tam,qtd}]}].
// Mantém a MESMA referência dos objetos internos, para que dar baixa funcione.
function prodVariacoes(p) {
  if (p.variacoes && p.variacoes.length) return p.variacoes;
  const tams = (p.tamanhos && p.tamanhos.length) ? p.tamanhos
             : (p.tam ? [{tam:p.tam, qtd:p.qtd||0}] : []);
  return [{ cor: p.cor||'', tamanhos: tams }];
}

function prodCores(p) { return prodVariacoes(p).map(v=>v.cor||''); }

// Sem `cor`: todos os tamanhos somados (para totais e listagens).
// Com `cor`: só os daquela cor.
function prodTamanhos(p, cor) {
  const vars = prodVariacoes(p);
  if (cor != null) {
    const v = vars.find(v=>(v.cor||'')===(cor||''));
    return v ? v.tamanhos : [];
  }
  if (vars.length === 1) return vars[0].tamanhos;
  const m = {};
  vars.forEach(v=>v.tamanhos.forEach(t=>{ m[t.tam] = (m[t.tam]||0) + t.qtd; }));
  return Object.entries(m).map(([tam,qtd])=>({tam,qtd}));
}

function prodQtdTotal(p) {
  return prodVariacoes(p).reduce((s,v)=>s+v.tamanhos.reduce((a,t)=>a+t.qtd,0), 0);
}

/* Único lugar que altera estoque. `delta` negativo dá baixa, positivo devolve.
   Centralizado para que os dois formatos sejam gravados corretamente. */
function moverEstoque(p, cor, tam, delta) {
  const vars = prodVariacoes(p);
  let v = vars.find(v=>(v.cor||'')===(cor||''));
  if (!v && vars.length === 1) v = vars[0];   // produto antigo: a cor da venda pode divergir
  if (!v) return false;
  let t = v.tamanhos.find(t=>t.tam===tam);
  if (!t) {
    if (delta <= 0) return false;             // não cria tamanho para dar baixa
    t = {tam, qtd:0}; v.tamanhos.push(t);
  }
  t.qtd = Math.max(0, t.qtd + delta);
  // grava de volta no formato do próprio produto
  if (p.variacoes) p.variacoes = vars;
  else if (p.tamanhos) p.tamanhos = v.tamanhos;
  else { p.qtd = v.tamanhos[0] ? v.tamanhos[0].qtd : 0; }
  return true;
}

// Estoque disponível de (produto, cor, tamanho)
function estoqueDe(p, cor, tam) {
  const t = prodTamanhos(p, cor).find(x=>x.tam===tam);
  return t ? t.qtd : 0;
}

/* ============================================================
   AVISOS DO FORMULARIO

   Validacao nunca vai para toast: fica numa faixa dentro do card,
   logo acima do botao que resolve. */
function alertaProd(tipo, html) {
  const el = document.getElementById('prod-alert');
  if (!el) return;
  if (!html) { el.innerHTML = ''; return; }
  const ic = tipo === 'success' ? 'check' : (tipo === 'info' ? 'info' : 'alerta');
  el.innerHTML = `<div class="mc-callout mc-callout--${tipo}"><i data-i="${ic}"></i><span>${html}</span></div>`;
  icones(el);
}

/* A margem aparece embaixo do preco enquanto a pessoa digita. */
function atualizarMargemProd() {
  const el = document.getElementById('p-margem');
  if (!el) return;
  const custo = parseFloat(document.getElementById('p-custo').value);
  const preco = parseFloat(document.getElementById('p-preco').value);
  if (isNaN(custo) || isNaN(preco) || preco <= 0) { el.textContent = ''; return; }
  const m = (preco - custo) / preco * 100;
  el.textContent = `Margem de ${m.toFixed(1).replace('.', ',')}%`;
  el.style.color = m < 0 ? 'var(--danger)' : '';
}

/* Titulo do card e texto do botao mudam entre cadastrar e editar. */
function modoFormProd(p) {
  const ttl = document.getElementById('prod-form-ttl');
  const bt  = document.getElementById('btn-salvar-prod');
  const cc  = document.getElementById('btn-cancel-prod');
  const dica= document.getElementById('prod-form-dica');
  if (p) {
    if (ttl) ttl.textContent = `Editar #${p.num || '?'}`;
    if (bt)  bt.innerHTML = '<i data-i="check"></i>Salvar alterações';
    if (cc)  cc.style.display = 'inline-flex';
    if (dica) dica.textContent = 'O número do produto não muda ao editar';
  } else {
    if (ttl) ttl.textContent = 'Novo produto';
    if (bt)  bt.innerHTML = '<i data-i="check"></i>Salvar produto';
    if (cc)  cc.style.display = 'none';
    if (dica) dica.textContent = 'Cada cor pode ter vários tamanhos';
  }
  if (bt) icones(bt.parentElement);
}

/* As cores ja adicionadas no formulario: uma linha por cor, com um
   chip removivel por tamanho. */
function renderTamLista() {
  const el=document.getElementById('tam-lista');
  if (!el) return;
  if (!varLista.length) {
    el.innerHTML='<span class="mc-hint">Nenhuma cor ou tamanho adicionado ainda</span>';
    return;
  }
  el.innerHTML=varLista.map((v,vi)=>`
    <div class="mc-row" style="gap:8px">
      ${v.cor?chipCor(v.cor):'<span class="mc-color mc-muted">Sem cor</span>'}
      ${ordenarTamanhos(v.tamanhos).map(t=>{
        const ti=v.tamanhos.indexOf(t);
        return `<span class="mc-chip">${t.tam} <span class="q">· ${t.qtd} un.</span><button type="button" aria-label="Remover ${t.tam}" onclick="removerTam(${vi},${ti})"><i data-i="fechar"></i></button></span>`;
      }).join('')}
    </div>`).join('');
  icones(el);
}

function adicionarTam() {
  const cor=document.getElementById('p-cor').value.trim();
  const tam=document.getElementById('p-tam-sel').value;
  const qtd=parseInt(document.getElementById('p-tam-qtd').value)||0;
  if (!tam) { alertaProd('danger','<b>Falta o tamanho.</b> Escolha um antes de adicionar.'); return; }
  if (qtd<=0) { alertaProd('danger','<b>Quantidade inválida.</b> Precisa ser maior que zero.'); return; }
  alertaProd('danger','');
  const norm=s=>(s||'').toLowerCase().trim();
  let v=varLista.find(x=>norm(x.cor)===norm(cor));
  if (!v) { v={cor, tamanhos:[]}; varLista.push(v); }
  const t=v.tamanhos.find(x=>x.tam===tam);
  if (t) t.qtd+=qtd; else v.tamanhos.push({tam,qtd});
  document.getElementById('p-tam-sel').value='';
  document.getElementById('p-tam-qtd').value='1';
  renderTamLista();
}

function removerTam(vi, ti) {
  if (!varLista[vi]) return;
  varLista[vi].tamanhos.splice(ti,1);
  if (!varLista[vi].tamanhos.length) varLista.splice(vi,1);  // cor sem tamanho some
  renderTamLista();
}

function salvarProd() {
  const nome = document.getElementById('p-nome').value.trim();
  const cat  = document.getElementById('p-cat').value;
  const custo= parseFloat(document.getElementById('p-custo').value);
  const preco= parseFloat(document.getElementById('p-preco').value);

  if (!nome||!cat||isNaN(custo)||custo<0||isNaN(preco)||preco<0) {
    alertaProd('danger','<b>Faltam dados do produto.</b> Nome, categoria, custo e preço são obrigatórios.'); return;
  }
  if (!varLista.length) {
    alertaProd('danger','<b>Nenhuma cor adicionada.</b> Informe ao menos uma cor com tamanho e quantidade.'); return;
  }
  alertaProd('danger','');

  // Uma cor só continua no formato simples (igual aos produtos já cadastrados).
  // Só passa a usar `variacoes` quando houver de fato mais de uma cor.
  const copia = varLista.map(v=>({cor:v.cor, tamanhos:v.tamanhos.map(t=>({...t}))}));
  const estrutura = copia.length===1
    ? { cor: copia[0].cor, tamanhos: copia[0].tamanhos }
    : { variacoes: copia };

  const d = dados();
  if (editPId) {
    const i = d.produtos.findIndex(p=>p.id===editPId);
    // mantém o número original do produto — ele não muda ao editar
    if (i!==-1) { d.produtos[i] = {id:editPId,num:d.produtos[i].num,nome,cat,custo,preco,...estrutura}; }
    toast('Produto atualizado'); editPId=null;
    modoFormProd(null);
  } else {
    d.produtos.push({id:uid(),num:reservarNums(d,1),nome,cat,custo,preco,...estrutura});
    toast(copia.length>1?`Produto adicionado com ${copia.length} cores`:'Produto adicionado');
  }
  salvar(d); limparProd(); renderEstoque();
}

function limparProd() {
  ['p-nome','p-cor','p-custo','p-preco'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('p-cat').value='';
  document.getElementById('p-tam-sel').value='';
  document.getElementById('p-tam-qtd').value='1';
  varLista=[];
  atualizarMargemProd();
  alertaProd('danger','');
  renderTamLista();
}

function cancelarProd() {
  editPId=null;
  modoFormProd(null);
  limparProd();
}

function editarProd(id) {
  const d=dados(), p=d.produtos.find(x=>x.id===id); if(!p) return;
  editPId=id;
  document.getElementById('p-nome').value=p.nome;
  document.getElementById('p-cat').value=p.cat;
  document.getElementById('p-cor').value='';
  document.getElementById('p-custo').value=p.custo;
  document.getElementById('p-preco').value=p.preco;
  varLista=prodVariacoes(p).map(v=>({cor:v.cor, tamanhos:v.tamanhos.map(t=>({...t}))}));
  renderTamLista();
  atualizarMargemProd();
  alertaProd('danger','');
  modoFormProd(p);
  document.getElementById('prod-form-card').scrollIntoView({behavior:'smooth'});
  document.getElementById('p-nome').focus();
}

function excluirProd(id) {
  const d=dados(), p=d.produtos.find(x=>x.id===id);
  abrirMo('🗑️','Excluir produto?',`Deseja excluir "${p?.nome}"? Ação irreversível.`,'Excluir','btn-d',()=>{
    const dd=dados(); dd.produtos=dd.produtos.filter(x=>x.id!==id); salvar(dd);
    toast('Produto excluído','warning'); renderEstoque();
  });
}

function limparBuscaEstoque() {
  const b=document.getElementById('est-busca');
  if (b) { b.value=''; b.focus(); }
  renderEstoque();
}

function renderEstoque() {
  // o formulario comeca vazio: a dica de "nenhuma cor" e desenhada aqui
  renderTamLista();
  const d=dados();
  const busca=(document.getElementById('est-busca')?.value||'').toLowerCase();
  // ordena por número (mais antigo primeiro), sem alterar os dados
  let lista=[...d.produtos].sort((a,b)=>(a.num||9e9)-(b.num||9e9));
  if (busca) lista=lista.filter(p=>p.nome.toLowerCase().includes(busca)||p.cat.toLowerCase().includes(busca)
    ||prodCores(p).some(c=>c.toLowerCase().includes(busca))||String(p.num||'')===busca.replace(/^#/,''));

  // linha de cima da pagina: quantos produtos e quantas pecas ha no total
  const res=document.getElementById('est-resumo');
  if (res) {
    const pecas=d.produtos.reduce((s,p)=>s+prodQtdTotal(p),0);
    res.textContent=`${d.produtos.length} ${d.produtos.length===1?'produto':'produtos'} · ${pecas} ${pecas===1?'peça':'peças'}`;
  }

  const el=document.getElementById('est-table');
  if (!lista.length) {
    el.innerHTML=busca
      ? `<div class="mc-empty">
           <div class="mc-empty__art"><i data-i="busca"></i><i data-i="brilho" class="mc-i--spark"></i></div>
           <h4>Nenhum resultado</h4>
           <p>Nada encontrado para “${busca}”. Tente o número do produto.</p>
           <button class="mc-btn mc-btn--ghost" onclick="limparBuscaEstoque()">Limpar busca</button>
         </div>`
      : `<div class="mc-empty">
           <div class="mc-empty__art"><i data-i="cabide"></i><i data-i="brilho" class="mc-i--spark"></i></div>
           <h4>Estoque vazio</h4>
           <p>Cadastre a primeira peça da coleção no formulário acima para começar a vender.</p>
           <button class="mc-btn mc-btn--ghost" onclick="document.getElementById('p-nome').focus()"><i data-i="mais"></i>Adicionar produto</button>
         </div>`;
    icones(el);
    return;
  }

  /* Margem em salvia; vinho quando o preco esta abaixo do custo. */
  const margem=p=>{
    if (!(p.preco>0)) return '<span class="mc-muted">—</span>';
    const m=(p.preco-p.custo)/p.preco*100;
    const cor=m<0?'var(--danger)':'var(--success)';
    return `<span style="color:${cor};font-weight:600">${m.toFixed(1).replace('.',',')}%</span>`;
  };

  /* A coluna que a dona da loja mais olha: uma linha por cor, com os
     tamanhos coloridos pelo estoque (ocre acabando, vinho esgotado). */
  const corTams=p=>prodVariacoes(p).map(v=>
    `<div class="mc-colorline">
       ${v.cor?chipCor(v.cor):''}
       <span class="mc-sizes">${ordenarTamanhos(v.tamanhos).map(t=>chipTam(t.tam,t.qtd)).join('')}</span>
     </div>`).join('');

  el.innerHTML=`<div class="mc-table-wrap"><table class="mc-table">
    <thead><tr>
      <th>#</th><th>Produto</th><th>Categoria</th><th>Cores e tamanhos</th>
      <th class="r">Total</th><th class="r">Custo</th><th class="r">Preço</th><th class="r">Margem</th><th></th>
    </tr></thead>
    <tbody>${lista.map(p=>`<tr>
      <td><span class="mc-tag">#${p.num||'?'}</span></td>
      <td class="strong">${p.nome}</td>
      <td><span class="mc-badge mc-badge--outline">${p.cat||'—'}</span></td>
      <td>${corTams(p)}</td>
      <td class="num strong">${prodQtdTotal(p)}</td>
      <td class="num mc-muted">${brl(p.custo)}</td>
      <td class="num strong">${brl(p.preco)}</td>
      <td class="num">${margem(p)}</td>
      <td><div class="actions">
        <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Editar" title="Editar" onclick="editarProd('${p.id}')"><i data-i="editar"></i></button>
        <button class="mc-btn mc-btn--quiet mc-btn--icon mc-btn--sm" aria-label="Excluir" title="Excluir" onclick="excluirProd('${p.id}')"><i data-i="lixeira"></i></button>
      </div></td>
    </tr>`).join('')}</tbody>
  </table></div>`;
  icones(el);
}

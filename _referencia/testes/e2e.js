/* ============================================================
   TESTES PONTA A PONTA — MiranCloset
   Nao faz parte do site publicado (a pasta _referencia e excluida
   no deploy). Roda dentro da propria pagina do app e usa as mesmas
   funcoes que os botoes chamam.

   Como rodar:
     1. node _referencia/servidor-local.js
     2. abrir http://localhost:4178/
     3. no console:  await carregarTestes()   (ou injetar este arquivo)
                     await rodarTestes()
   ============================================================ */

(function () {
  'use strict';

  /* ---------- mini framework ---------- */
  let R = [];
  let suiteAtual = '';
  const suite = n => { suiteAtual = n; };
  const reg = (nome, ok, detalhe) => R.push({ suite: suiteAtual, nome, ok: !!ok, detalhe: ok ? '' : String(detalhe || '') });

  const ok  = (nome, cond, detalhe) => reg(nome, cond, detalhe);
  const eq  = (nome, veio, esperado) => reg(nome, JSON.stringify(veio) === JSON.stringify(esperado),
                                            `esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(veio)}`);
  const num = (nome, veio, esperado, tol) => reg(nome, Math.abs((veio || 0) - esperado) <= (tol == null ? 0.005 : tol),
                                            `esperado ${esperado}, veio ${veio}`);

  /* ---------- helpers de UI ---------- */
  const $    = id => document.getElementById(id);
  const set  = (id, v) => { const e = $(id); if (e) e.value = v; return e; };
  const val  = id => ($(id) || {}).value;
  const txt  = id => (($(id) || {}).textContent || '');
  const htm  = id => (($(id) || {}).innerHTML || '');
  /* Para conferir VALORES na tela: innerHTML serializa o espaço do "R$ "
     (U+00A0) como &nbsp;, então comparar com brl() no innerHTML nunca casa.
     textContent devolve o caractere real. */
  const contem = (id, s) => (($(id) || {}).textContent || '').includes(String(s));
  /* Dinheiro na tela: o componente Valor separa o "R$" do número em spans
     diferentes, então o textContent vira "R$470,00", sem o espaço que o
     brl() produz. Aceita as duas formas. */
  const contemDinheiro = (id, v) => {
    /* Tira o "R$", todo espaco (inclusive o NBSP que o Intl usa) e unifica
       o sinal de menos. Assim casa tanto "R$ 439,90" quanto o valor
       partido em spans pelo componente Valor, e tambem os negativos, que
       o brl() escreve como "-R$ 2.209,17" e a tela mostra como
       "−R$2.209,17". */
    const limpa = x => String(x)
      .replace(/−/g, '-')
      .replace(/R\$/g, '')
      .replace(/[\s ]/g, '');
    return limpa((($(id) || {}).textContent || '')).includes(limpa(brl(v)));
  };
  const pausa = (ms) => new Promise(r => setTimeout(r, ms == null ? 60 : ms));
  const confirmarModal = () => { if ($('mo').classList.contains('open')) confirmarMo(); };

  /* Cria uma conta limpa e entra nela. */
  function contaLimpa(nome) {
    set('nc-nome', nome);
    criarConta();
    esconderOverlayConta();
    return getIdAtivo();
  }

  /* Cadastra um produto pelo formulario real de Estoque. */
  function cadastrarProduto(nome, cat, custo, preco, variacoes) {
    cancelarProd();
    set('p-nome', nome); set('p-cat', cat); set('p-custo', custo); set('p-preco', preco);
    variacoes.forEach(v => v.tamanhos.forEach(t => {
      set('p-cor', v.cor); set('p-tam-sel', t.tam); set('p-tam-qtd', t.qtd);
      adicionarTam();
    }));
    salvarProd();
    return dados().produtos.find(p => p.nome === nome);
  }

  /* Adiciona um item ao carrinho pelo fluxo real de 4 etapas. */
  function addCarrinho(nomeProd, cor, tam, qtd, valor, desconto, tipoDesc) {
    set('v-busca', nomeProd);
    buscarProdVenda();
    escolherProdVenda(nomeProd);
    if (cor != null) escolherCorVenda(cor);
    if (tam != null) escolherTamVenda(tam);
    set('v-qtd', qtd);
    if (valor != null) set('v-val', valor);
    if (tipoDesc === 'pct' && vDescTipo !== 'pct') toggleDescTipo('item');
    if (tipoDesc === 'rs'  && vDescTipo !== 'rs')  toggleDescTipo('item');
    set('v-desc', desconto == null ? '' : desconto);
    adicionarCarrinho();
  }

  function fecharVenda(cliente, pagamento, data, descGeral, tipoDescGeral, parcelas) {
    set('v-cli', cliente); set('v-pag', pagamento); aoMudarPagamento(); set('v-data', data);
    if (parcelas) set('v-parcelas', parcelas);
    if (tipoDescGeral === 'pct' && vDescTotalTipo !== 'pct') toggleDescTipo('total');
    set('v-desc-total', descGeral == null ? '' : descGeral);
    calcTotal();
    registrarVenda();
  }

  const hojeISO  = () => new Date().toISOString().slice(0, 10);
  const diasISO  = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  /* ============================================================
     SUITES
     ============================================================ */

  async function sAutenticacao() {
    suite('Autenticação');
    localStorage.removeItem('miran_auth');

    set('l-user', _AU); set('l-pass', 'senha errada');
    await fazerLogin();
    ok('senha errada não autentica', !localStorage.getItem('miran_auth'), 'autenticou com senha errada');
    ok('mostra mensagem de erro', $('lg-err').classList.contains('show'), 'erro não apareceu');
    ok('limpa o campo de senha', val('l-pass') === '', 'senha continuou no campo');

    set('l-user', 'outra pessoa'); set('l-pass', _AP);
    await fazerLogin();
    ok('usuário errado não autentica', !localStorage.getItem('miran_auth'), 'autenticou com usuário errado');

    set('l-user', _AU); set('l-pass', _AP);
    await fazerLogin();
    ok('credencial correta autentica', localStorage.getItem('miran_auth') === '1', 'não autenticou');
    $('login-ov').classList.add('hidden');
    esconderOverlayConta();
  }

  async function sContas() {
    suite('Contas');
    const idA = contaLimpa('Teste Conta A');
    ok('cria conta e deixa ativa', !!idA && getIdAtivo() === idA, 'conta não ficou ativa');
    ok('chave de dados é por conta', getChave() === 'loja_roupas_data_' + idA, getChave());

    cadastrarProduto('Produto da conta A', 'Blusa', 10, 30, [{ cor: 'Preto', tamanhos: [{ tam: 'M', qtd: 1 }] }]);
    eq('produto gravado na conta A', dados().produtos.length, 1);

    const idB = contaLimpa('Teste Conta B');
    esconderOverlayConta();
    eq('conta B começa vazia (dados isolados)', dados().produtos.length, 0);

    entrarConta(idA); esconderOverlayConta();
    eq('voltando para A os dados continuam lá', dados().produtos.length, 1);

    excluirConta(idB); confirmarModal();
    ok('conta excluída some da lista', !getContas().find(c => c.id === idB), 'conta B continuou na lista');
    ok('dados da conta excluída somem', !lerConta('loja_roupas_data_' + idB), 'dados da B sobraram');

    entrarConta(idA); esconderOverlayConta();
    salvar({ produtos: [], vendas: [], gastos: [], condicionais: [], encomendas: [], meta: 0, seqProduto: 0 });
  }

  async function sEstoqueEntrada() {
    suite('Estoque — entrada');

    // validações
    cancelarProd();
    set('p-nome', ''); set('p-cat', ''); set('p-custo', ''); set('p-preco', '');
    salvarProd();
    eq('não salva produto sem dados', dados().produtos.length, 0);

    set('p-nome', 'Sem tamanho'); set('p-cat', 'Saia'); set('p-custo', 10); set('p-preco', 20);
    salvarProd();
    eq('não salva produto sem cor/tamanho', dados().produtos.length, 0);
    cancelarProd();

    // produto de uma cor (formato simples)
    const p1 = cadastrarProduto('Blusa modal', 'Blusa', 45, 120,
      [{ cor: 'Preto', tamanhos: [{ tam: 'P', qtd: 3 }, { tam: 'M', qtd: 2 }] }]);
    ok('produto 1 cor usa formato simples', !p1.variacoes && Array.isArray(p1.tamanhos), JSON.stringify(p1));
    num('estoque total do produto 1', prodQtdTotal(p1), 5);
    num('estoque por cor+tamanho', estoqueDe(p1, 'Preto', 'P'), 3);
    eq('número sequencial do 1º produto', p1.num, 1);

    // produto multi-cor (formato variacoes)
    const p2 = cadastrarProduto('Calça alfaiataria', 'Calça', 65, 180,
      [{ cor: 'Bege', tamanhos: [{ tam: 'M', qtd: 4 }] }, { cor: 'Preto', tamanhos: [{ tam: 'G', qtd: 2 }] }]);
    ok('produto multi-cor usa variacoes', Array.isArray(p2.variacoes) && p2.variacoes.length === 2, JSON.stringify(p2));
    num('estoque total multi-cor', prodQtdTotal(p2), 6);
    eq('cores do produto', prodCores(p2), ['Bege', 'Preto']);
    eq('número sequencial do 2º produto', p2.num, 2);

    // somar quantidade na mesma cor+tamanho
    cancelarProd();
    set('p-cor', 'Preto'); set('p-tam-sel', 'P'); set('p-tam-qtd', 2); adicionarTam();
    set('p-cor', 'preto'); set('p-tam-sel', 'P'); set('p-tam-qtd', 3); adicionarTam();
    eq('mesma cor (maiúscula/minúscula) agrupa', varLista.length, 1);
    num('quantidades somam no mesmo tamanho', varLista[0].tamanhos[0].qtd, 5);
    cancelarProd();

    // edição mantém o número
    editarProd(p1.id);
    set('p-preco', 130);
    salvarProd();
    const p1b = dados().produtos.find(p => p.id === p1.id);
    num('edição altera o preço', p1b.preco, 130);
    eq('edição mantém o número do produto', p1b.num, 1);
    num('edição mantém o estoque', prodQtdTotal(p1b), 5);

    // margem
    num('margem calculada', (p1b.preco - p1b.custo) / p1b.preco * 100, 65.38, 0.01);

    // busca
    set('est-busca', 'calça'); renderEstoque();
    ok('busca por nome encontra', htm('est-table').includes('Calça alfaiataria'), 'não achou por nome');
    set('est-busca', '1'); renderEstoque();
    ok('busca por número encontra', htm('est-table').includes('Blusa modal'), 'não achou por número');
    set('est-busca', 'bege'); renderEstoque();
    ok('busca por cor encontra', htm('est-table').includes('Calça alfaiataria'), 'não achou por cor');
    set('est-busca', 'zzzz'); renderEstoque();
    ok('busca sem resultado mostra aviso', htm('est-table').includes('Nenhum resultado'), 'não mostrou vazio');
    set('est-busca', ''); renderEstoque();

    // exclusão
    const px = cadastrarProduto('Produto descartável', 'Outro', 1, 2, [{ cor: '', tamanhos: [{ tam: 'Único', qtd: 1 }] }]);
    excluirProd(px.id); confirmarModal();
    ok('produto excluído some', !dados().produtos.find(p => p.id === px.id), 'produto continuou');
    const p3 = cadastrarProduto('Depois da exclusão', 'Outro', 1, 2, [{ cor: '', tamanhos: [{ tam: 'Único', qtd: 1 }] }]);
    ok('número não é reaproveitado após exclusão', p3.num > 3, `num=${p3.num}`);
    excluirProd(p3.id); confirmarModal();
  }

  async function sVenda() {
    suite('Venda — saída de estoque');
    initVenda();
    const antes = dados();
    const p1 = antes.produtos.find(p => p.nome === 'Blusa modal');
    const p2 = antes.produtos.find(p => p.nome === 'Calça alfaiataria');

    // busca do fluxo de venda
    set('v-busca', 'blusa'); buscarProdVenda();
    ok('busca de venda lista o produto', htm('v-resultados').includes('Blusa modal'), 'não listou');

    // venda simples com desconto em R$ no item
    addCarrinho('Blusa modal', 'Preto', 'P', 1, 130, 10, 'rs');
    eq('item entrou no carrinho', carrinho.length, 1);
    num('desconto R$ aplicado no item', carrinho[0].desc, 10);

    // desconto em % no segundo item
    addCarrinho('Calça alfaiataria', 'Bege', 'M', 2, 180, 10, 'pct');
    eq('segundo item no carrinho', carrinho.length, 2);
    num('desconto % vira reais (10% de 360)', carrinho[1].desc, 36);

    // totais antes de fechar
    const c = calcCarrinho();
    num('subtotal bruto', c.bruto, 130 + 360);
    num('soma dos descontos de item', c.descItens, 46);
    fecharVenda('Cliente Um', 'PIX', hojeISO(), 20, 'rs');

    const d1 = dados();
    eq('venda registrada', d1.vendas.length, 1);
    const v1 = d1.vendas[0];
    num('total da venda = bruto - desc itens - desc geral', vTotal(v1), 490 - 46 - 20);
    num('valor bruto preservado', vBruto(v1), 490);
    num('desconto total registrado', vDescontoTotal(v1), 66);
    num('custo congelado na venda', vCusto(v1, d1.produtos), 45 + 65 * 2);
    eq('itens gravados', v1.itens.length, 2);
    ok('campos legados preenchidos', v1.nomeProd === 'Blusa modal +1' && v1.prodId === p1.id, v1.nomeProd);

    // baixa de estoque por cor + tamanho
    const p1d = d1.produtos.find(p => p.id === p1.id);
    const p2d = d1.produtos.find(p => p.id === p2.id);
    num('baixa no tamanho vendido (P: 3→2)', estoqueDe(p1d, 'Preto', 'P'), 2);
    num('tamanho não vendido intacto (M: 2)', estoqueDe(p1d, 'Preto', 'M'), 2);
    num('baixa na cor vendida (Bege M: 4→2)', estoqueDe(p2d, 'Bege', 'M'), 2);
    num('outra cor intacta (Preto G: 2)', estoqueDe(p2d, 'Preto', 'G'), 2);

    // estoque insuficiente
    limparVenda(); initVenda();
    addCarrinho('Blusa modal', 'Preto', 'P', 99, 130, null, 'rs');
    eq('bloqueia quantidade acima do estoque', carrinho.length, 0);
    ok('mostra alerta de estoque', htm('venda-alert').includes('Estoque insuficiente'), htm('venda-alert'));

    // soma do que já está no carrinho
    addCarrinho('Blusa modal', 'Preto', 'P', 2, 130, null, 'rs');
    eq('aceita até o limite', carrinho.length, 1);
    addCarrinho('Blusa modal', 'Preto', 'P', 1, 130, null, 'rs');
    eq('bloqueia considerando o que já está no carrinho', carrinho.length, 1);
    limparVenda();

    // validações de fechamento
    initVenda();
    fecharVenda('Sem itens', 'PIX', hojeISO());
    eq('não registra venda com carrinho vazio', dados().vendas.length, 1);
    addCarrinho('Blusa modal', 'Preto', 'M', 1, 130, null, 'rs');
    fecharVenda('Sem pagamento', '', hojeISO());
    eq('não registra venda sem forma de pagamento', dados().vendas.length, 1);
    limparVenda();

    // cartão de crédito parcelado
    initVenda();
    addCarrinho('Blusa modal', 'Preto', 'M', 1, 130, null, 'rs');
    fecharVenda('Cliente Cartão', 'Cartão de Crédito', hojeISO(), null, 'rs', '3');
    const v2 = dados().vendas.find(v => v.cli === 'Cliente Cartão');
    eq('parcelas gravadas no cartão', v2.parcelas, 3);
    const parc = gerarParcelas(v2, dados().produtos);
    eq('cartão reconhece tudo no mês da venda', parc.length, 1);
    num('valor cheio no mês da venda', parc[0].val, 130);
    limparVenda();
  }

  async function sGastos() {
    suite('Gastos');
    set('g-desc', ''); set('g-cat', ''); set('g-val', ''); set('g-data', '');
    registrarGasto();
    eq('não registra gasto vazio', dados().gastos.length, 0);

    set('g-desc', 'Compra atacado'); set('g-cat', 'Compra de estoque'); set('g-val', '800'); set('g-data', hojeISO());
    registrarGasto();
    set('g-desc', 'Sacolas'); set('g-cat', 'Embalagem'); set('g-val', '75.5'); set('g-data', hojeISO());
    registrarGasto();
    eq('dois gastos registrados', dados().gastos.length, 2);
    num('soma dos gastos', dados().gastos.reduce((s, g) => s + g.val, 0), 875.5);

    renderGastos();
    ok('total aparece no cabeçalho', txt('gastos-tot').includes('875,50'), txt('gastos-tot'));
    ok('tabela lista a descrição', htm('gastos-table').includes('Compra atacado'), 'não listou');

    // ---- edição na própria linha ----
    const gAlvo = dados().gastos.find(x => x.desc === 'Sacolas');
    editarGasto(gAlvo.id);
    ok('lápis abre a linha em edição', !!$('ge-desc'), 'campos de edição não apareceram');
    eq('edição carrega a descrição', val('ge-desc'), 'Sacolas');
    eq('edição carrega a categoria', val('ge-cat'), 'Embalagem');
    num('edição carrega o valor', parseFloat(val('ge-val')), 75.5);
    eq('edição carrega a data', val('ge-data'), hojeISO());

    // cancelar não altera nada
    cancelarEdicaoGasto();
    ok('cancelar fecha a edição', !$('ge-desc'), 'continuou em edição');
    num('cancelar não altera o valor', dados().gastos.find(x => x.id === gAlvo.id).val, 75.5);

    // validação dentro da edição
    editarGasto(gAlvo.id);
    set('ge-val', '0'); salvarEdicaoGasto();
    num('edição recusa valor zero', dados().gastos.find(x => x.id === gAlvo.id).val, 75.5);
    ok('continua em edição após erro', !!$('ge-desc'), 'saiu da edição');
    set('ge-desc', ''); set('ge-val', '10'); salvarEdicaoGasto();
    num('edição recusa descrição vazia', dados().gastos.find(x => x.id === gAlvo.id).val, 75.5);

    // salvar de verdade: muda os quatro campos
    set('ge-desc', 'Sacolas kraft com logo');
    set('ge-cat', 'Marketing');
    set('ge-val', '92.40');
    set('ge-data', diasISO(-3));
    const qtdAntes = dados().gastos.length;
    salvarEdicaoGasto();
    const gEditado = dados().gastos.find(x => x.id === gAlvo.id);
    eq('descrição atualizada', gEditado.desc, 'Sacolas kraft com logo');
    eq('categoria atualizada', gEditado.cat, 'Marketing');
    num('valor atualizado', gEditado.val, 92.4);
    eq('data atualizada', gEditado.data, diasISO(-3));
    eq('edição não duplica o gasto', dados().gastos.length, qtdAntes);
    eq('o id do gasto não muda', gEditado.id, gAlvo.id);
    ok('sai do modo edição depois de salvar', !$('ge-desc'), 'continuou em edição');
    ok('total do cabeçalho recalcula', txt('gastos-tot').includes('892,40'), txt('gastos-tot'));

    // edição sobrevive ao reload da aba
    renderGastos();
    ok('linha volta ao normal com o valor novo', htm('gastos-table').includes('Sacolas kraft com logo'), 'não listou');

    excluirGasto(gAlvo.id); confirmarModal();
    eq('gasto excluído some', dados().gastos.length, 1);
    ok('editarGasto existe', typeof window.editarGasto === 'function', 'função não existe');
  }

  async function sFiado() {
    suite('Fiado');
    initVenda();
    addCarrinho('Calça alfaiataria', 'Preto', 'G', 1, 200, null, 'rs');
    fecharVenda('Dona Fiado', 'Fiado', diasISO(-40));
    const vf = dados().vendas.find(v => v.cli === 'Dona Fiado');
    ok('venda fiado criada com array de pagamentos', Array.isArray(vf.pagamentos) && vf.pagamentos.length === 0, JSON.stringify(vf.pagamentos));
    num('saldo inicial = total da venda', saldoFiado(vf), 200);
    ok('não está liquidada', !liquidado(vf), 'nasceu liquidada');

    set('fiado-busca', ''); set('fiado-filt', ''); renderFiado();
    ok('aparece na aba Fiado', htm('fiado-lista').includes('Dona Fiado'), 'não apareceu');
    ok('status sem pagamento mostra alerta', htm('fiado-lista').includes('Sem pagamento'), 'status errado');

    // entrada parcial
    abrirPagFiado(vf.id);
    set('fp-data', diasISO(-10)); set('fp-val', '80'); set('fp-obs', 'primeira parcela');
    salvarPagFiado();
    let v = dados().vendas.find(x => x.id === vf.id);
    num('entrada registrada', totalPagoFiado(v), 80);
    num('saldo cai após entrada', saldoFiado(v), 120);

    // entrada maior que o saldo é bloqueada
    abrirPagFiado(vf.id);
    set('fp-data', hojeISO()); set('fp-val', '999');
    salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    eq('bloqueia entrada maior que o saldo', (v.pagamentos || []).length, 1);
    fecharFiadoMo();

    // entrada sem valor
    abrirPagFiado(vf.id);
    set('fp-data', hojeISO()); set('fp-val', '');
    salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    eq('bloqueia entrada sem valor', (v.pagamentos || []).length, 1);
    fecharFiadoMo();

    // receita reconhecida pela data do pagamento, não da venda
    const ps = gerarParcelas(v, dados().produtos);
    eq('fiado reconhece só o que foi pago', ps.length, 1);
    eq('mês do reconhecimento = mês do pagamento', ps[0].mes, diasISO(-10).slice(0, 7));
    num('valor reconhecido = valor pago', ps[0].val, 80);

    // liquidação
    abrirPagFiado(vf.id);
    set('fp-data', hojeISO()); set('fp-val', '120'); set('fp-obs', 'quitação');
    salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    num('saldo zerado', saldoFiado(v), 0);
    ok('conta liquidada', liquidado(v), 'não liquidou');
    set('fiado-filt', 'liquidado'); renderFiado();
    ok('filtro de liquidados encontra', htm('fiado-lista').includes('Dona Fiado'), 'não achou no filtro');
    set('fiado-filt', 'pendente'); renderFiado();
    ok('filtro de pendentes não traz liquidada', !htm('fiado-lista').includes('Dona Fiado'), 'trouxe liquidada');
    set('fiado-filt', ''); renderFiado();

    // remover entrada devolve o saldo
    excluirPagFiado(vf.id, 1); confirmarModal();
    v = dados().vendas.find(x => x.id === vf.id);
    num('saldo volta ao remover entrada', saldoFiado(v), 120);
    ok('volta a ficar pendente', !liquidado(v), 'continuou liquidada');

    // busca por cliente
    set('fiado-busca', 'dona'); renderFiado();
    ok('busca por cliente funciona', htm('fiado-lista').includes('Dona Fiado'), 'não achou');
    set('fiado-busca', 'xyz'); renderFiado();
    ok('busca sem resultado', !htm('fiado-lista').includes('Dona Fiado'), 'trouxe de qualquer jeito');
    set('fiado-busca', ''); renderFiado();

    /* ---- forma de pagamento da entrada ---- */
    v = dados().vendas.find(x => x.id === vf.id);
    eq('entrada antiga sem forma continua válida', v.pagamentos[0].forma, '');
    renderFiado();
    const linha1 = document.querySelector('#fiado-lista .mc-tab__entry .o');
    ok('entrada sem forma não mostra etiqueta',
       !!linha1 && !linha1.innerHTML.includes('mc-badge'),
       linha1 ? linha1.innerHTML : 'linha da entrada não encontrada');

    // nova entrada informando a forma
    abrirPagFiado(vf.id);
    set('fp-data', hojeISO()); set('fp-val', '20'); set('fp-forma', 'PIX'); set('fp-obs', 'pix do dia');
    salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    eq('duas entradas agora', v.pagamentos.length, 2);
    eq('forma gravada na entrada', v.pagamentos[1].forma, 'PIX');
    num('saldo considera a nova entrada', saldoFiado(v), 100);
    renderFiado();
    ok('etiqueta da forma aparece no card', htm('fiado-lista').includes('>Pix<'), 'não mostrou a forma');

    /* ---- editar uma entrada registrada ---- */
    editarPagFiado(vf.id, 1);
    ok('modal abre em modo edição', txt('fiado-mo-ttl') === 'Editar entrada', txt('fiado-mo-ttl'));
    eq('edição carrega o valor', parseFloat(val('fp-val')), 20);
    eq('edição carrega a forma', val('fp-forma'), 'PIX');
    eq('edição carrega a observação', val('fp-obs'), 'pix do dia');

    // muda valor e forma
    set('fp-val', '50'); set('fp-forma', 'Dinheiro'); set('fp-obs', 'recebi em espécie');
    salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    eq('edição não cria entrada nova', v.pagamentos.length, 2);
    num('valor da entrada atualizado', v.pagamentos[1].valor, 50);
    eq('forma da entrada atualizada', v.pagamentos[1].forma, 'Dinheiro');
    eq('observação atualizada', v.pagamentos[1].obs, 'recebi em espécie');
    num('saldo recalculado após a edição', saldoFiado(v), 70);
    ok('o id da entrada não muda', !!v.pagamentos[1].id, 'perdeu o id');

    // a receita reconhecida acompanha a edição
    const psEdit = gerarParcelas(v, dados().produtos);
    num('receita reconhecida soma as entradas editadas',
        psEdit.reduce((s, p) => s + p.val, 0), 130);

    // não pode passar do total da venda
    editarPagFiado(vf.id, 1);
    set('fp-val', '999'); salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    num('edição acima do total é bloqueada', v.pagamentos[1].valor, 50);
    fecharFiadoMo();

    // mas PODE crescer até o limite: o valor antigo da própria entrada
    // não pode contar como já pago (senão nunca daria para aumentar)
    editarPagFiado(vf.id, 1);
    set('fp-val', '120'); salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    num('edição pode crescer até o saldo disponível', v.pagamentos[1].valor, 120);
    num('venda fica liquidada', saldoFiado(v), 0);
    ok('status vira liquidado', liquidado(v), 'não liquidou');

    // volta ao valor anterior para não atrapalhar as suítes seguintes
    editarPagFiado(vf.id, 1);
    set('fp-val', '20'); set('fp-forma', 'PIX'); salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    num('saldo restaurado', saldoFiado(v), 100);

    /* ---- a forma da entrada classifica a receita no relatório ---- */
    v = dados().vendas.find(x => x.id === vf.id);
    // neste ponto: entrada 0 = R$ 80 sem forma · entrada 1 = R$ 20 em PIX
    const psForma = gerarParcelas(v, dados().produtos);
    eq('entrada sem forma continua classificada como Fiado',
       psForma.find(p => Math.abs(p.val - 80) < 0.01).pag, 'Fiado');
    eq('entrada em PIX classifica a receita como PIX',
       psForma.find(p => Math.abs(p.val - 20) < 0.01).pag, 'PIX');
    num('a receita total não muda com a classificação',
        psForma.reduce((s, p) => s + p.val, 0), 100);

    // trocar a forma da entrada muda a classificação
    editarPagFiado(vf.id, 1);
    set('fp-forma', 'Cartão de Débito'); salvarPagFiado();
    v = dados().vendas.find(x => x.id === vf.id);
    eq('trocar a forma reclassifica a receita',
       gerarParcelas(v, dados().produtos).find(p => Math.abs(p.val - 20) < 0.01).pag, 'Cartão de Débito');
    editarPagFiado(vf.id, 1);
    set('fp-forma', 'PIX'); salvarPagFiado();

    // venda fiado ANTIGA, sem o array de pagamentos, não é afetada
    const antiga = { id: 'fiado-legado', cli: 'Legado', pag: 'Fiado', data: diasISO(-60),
                     cancelada: false, parcelas: 1, descTotal: 0, qtd: 1, val: 100,
                     prodId: 'x', nomeProd: 'Peça legada', tam: 'M', cor: '' };
    eq('venda fiado sem array de pagamentos continua como Fiado',
       gerarParcelas(antiga, []).map(p => p.pag), ['Fiado']);

    // editar uma entrada que não existe não quebra
    editarPagFiado(vf.id, 99);
    ok('índice inexistente não abre o modal', txt('fiado-mo-ttl') !== 'Editar Entrada' || !$('fiado-mo').classList.contains('open'), 'abriu modal inválido');
    fecharFiadoMo();
  }

  async function sCondicionais() {
    suite('Condicionais');
    initCondicionais();
    const p1 = dados().produtos.find(p => p.nome === 'Blusa modal');
    const estAntes = estoqueDe(dados().produtos.find(p => p.id === p1.id), 'Preto', 'M');

    // monta uma condicional
    set('cd-prod', p1.id + '||Preto'); aoSelecionarCondProd();
    set('cd-tam', 'M'); set('cd-qtd', 1); set('cd-val', 130);
    adicionarCondItem();
    eq('item entrou na condicional', condCarrinho.length, 1);
    set('cd-cli', 'Cliente Condicional'); set('cd-data', hojeISO()); set('cd-prazo', diasISO(7));
    salvarCondicional();

    let d = dados();
    eq('condicional salva', d.condicionais.length, 1);
    num('estoque reservado (baixa na saída)', estoqueDe(d.produtos.find(p => p.id === p1.id), 'Preto', 'M'), estAntes - 1);
    const c1 = d.condicionais[0];
    eq('nasce em aberto', c1.status, 'aberto');

    renderCondicionais();
    ok('aparece na lista', htm('cond-table').includes('Cliente Condicional'), 'não apareceu');

    // devolução restaura o estoque
    devolverCond(c1.id); confirmarModal();
    d = dados();
    eq('status vira devolvido', d.condicionais[0].status, 'devolvido');
    num('estoque restaurado na devolução', estoqueDe(d.produtos.find(p => p.id === p1.id), 'Preto', 'M'), estAntes);

    // condicional que vira venda
    initCondicionais();
    set('cd-prod', p1.id + '||Preto'); aoSelecionarCondProd();
    set('cd-tam', 'M'); set('cd-qtd', 1); set('cd-val', 140);
    adicionarCondItem();
    set('cd-cli', 'Cliente Vendeu'); set('cd-data', hojeISO()); set('cd-prazo', diasISO(7));
    salvarCondicional();
    d = dados();
    const c2 = d.condicionais.find(c => c.cli === 'Cliente Vendeu');
    const estComReserva = estoqueDe(d.produtos.find(p => p.id === p1.id), 'Preto', 'M');
    const vendasAntes = d.vendas.length;

    resolverVendido(c2.id);
    set('cond-pag', 'Dinheiro'); aoMudarCondPag(); set('cond-data-venda', hojeISO());
    confirmarCondVendido();
    d = dados();
    eq('condicional vendida vira venda', d.vendas.length, vendasAntes + 1);
    eq('status vira vendido', d.condicionais.find(c => c.id === c2.id).status, 'vendido');
    num('estoque NÃO baixa de novo ao vender', estoqueDe(d.produtos.find(p => p.id === p1.id), 'Preto', 'M'), estComReserva);
    const vc = d.vendas[d.vendas.length - 1];
    num('valor da venda vem da condicional', vTotal(vc), 140);
    num('custo preservado na conversão', vCusto(vc, d.produtos), 45);

    // validações
    initCondicionais();
    set('cd-cli', ''); salvarCondicional();
    eq('não salva condicional sem cliente', dados().condicionais.length, 2);
    set('cd-cli', 'Sem itens'); salvarCondicional();
    eq('não salva condicional sem itens', dados().condicionais.length, 2);

    // atraso — produto proprio, para nao depender do estoque que as
    // suites anteriores consumiram
    const pAtr = cadastrarProduto('Peça para atraso', 'Saia', 20, 60,
      [{ cor: 'Lilás', tamanhos: [{ tam: 'Único', qtd: 3 }] }]);
    initCondicionais();
    set('cd-prod', pAtr.id + '||Lilás'); aoSelecionarCondProd();
    set('cd-tam', 'Único'); set('cd-qtd', 1); set('cd-val', 60); adicionarCondItem();
    eq('item da condicional atrasada entrou', condCarrinho.length, 1);
    set('cd-cli', 'Cliente Atrasado'); set('cd-data', diasISO(-20)); set('cd-prazo', diasISO(-5));
    salvarCondicional();
    ok('condicional atrasada foi salva', !!dados().condicionais.find(c => c.cli === 'Cliente Atrasado'), 'não salvou');
    setFiltCond('atrasado');
    ok('filtro de atrasados encontra', htm('cond-table').includes('Cliente Atrasado'), 'não achou atrasado');
    ok('mostra dias de atraso', htm('cond-table').includes('de atraso'), 'sem contador de atraso');
    setFiltCond('');

    // exclusão de condicional aberta devolve estoque
    const ca = dados().condicionais.find(c => c.cli === 'Cliente Atrasado');
    const estAntesExcl = estoqueDe(dados().produtos.find(p => p.id === pAtr.id), 'Lilás', 'Único');
    excluirCond(ca.id); confirmarModal();
    num('excluir condicional aberta devolve estoque',
        estoqueDe(dados().produtos.find(p => p.id === pAtr.id), 'Lilás', 'Único'), estAntesExcl + 1);
  }

  async function sEncomendas() {
    suite('Encomendas');
    _editEncId = null;
    initEncomendas();

    set('enc-cli', ''); set('enc-desc', ''); salvarEncomenda();
    eq('não salva encomenda sem dados', (dados().encomendas || []).length, 0);

    set('enc-cli', 'Cliente Enc'); set('enc-desc', 'Vestido floral');
    set('enc-data', hojeISO()); set('enc-prazo', diasISO(14));
    set('enc-cor', 'Azul'); set('enc-tam', 'M'); set('enc-qtd', 1);
    set('enc-val', 250); set('enc-entrada', 300);
    salvarEncomenda();
    eq('bloqueia sinal maior que o valor', (dados().encomendas || []).length, 0);
    ok('mostra o alerta do sinal', htm('enc-alert').includes('Entrada não pode ser maior'), htm('enc-alert'));

    set('enc-entrada', 100);
    salvarEncomenda();
    let encs = dados().encomendas;
    eq('encomenda registrada', encs.length, 1);
    eq('nasce aguardando', encs[0].status, 'aguardando');
    const e1 = encs[0];

    renderEncomendas();
    ok('aparece na lista', htm('enc-lista').includes('Cliente Enc'), 'não apareceu');
    ok('mostra sinal e restante', htm('enc-lista').includes('Sinal') && htm('enc-lista').includes('Restante'), 'sem sinal');

    // edição
    editarEncomenda(e1.id);
    eq('edição carrega o cliente', val('enc-cli'), 'Cliente Enc');
    eq('edição carrega a data do pedido', val('enc-data'), e1.data);
    eq('edição carrega o prazo', val('enc-prazo'), e1.prazo);
    set('enc-val', 280);
    salvarEncomenda();
    num('edição salva o novo valor', dados().encomendas[0].val, 280);
    eq('edição não duplica', dados().encomendas.length, 1);

    // fluxo de status
    mudarStatusEnc(e1.id, 'chegou'); confirmarModal();
    eq('status vira chegou', dados().encomendas[0].status, 'chegou');
    setFiltEnc('chegou');
    ok('filtro chegou encontra', htm('enc-lista').includes('Cliente Enc'), 'não achou');
    // a entrega abre o modal de pagamento em vez de so trocar a situacao
    entregarEncomenda(e1.id);
    ok('entrega abre o modal', document.getElementById('enc-mo').classList.contains('open'), 'modal não abriu');
    eq('status ainda não mudou', dados().encomendas[0].status, 'chegou');

    set('enc-pag', ''); confirmarEncEntregue();
    ok('exige a forma de pagamento', htm('enc-mo-alert').includes('Falta a forma'), htm('enc-mo-alert'));
    eq('sem forma, não entrega', dados().encomendas[0].status, 'chegou');

    // o sinal de 100 ja cobre parte dos 280: sobra 180
    set('enc-pag', 'Fiado'); aoMudarEncPag();
    set('enc-data-venda', hojeISO()); set('enc-mo-custo', 120);
    confirmarEncEntregue();
    eq('status vira entregue', dados().encomendas[0].status, 'entregue');
    ok('modal fecha depois de entregar', !document.getElementById('enc-mo').classList.contains('open'), 'modal ficou aberto');

    const vEnc = dados().vendas.find(v => v.encId === e1.id);
    ok('entrega gera a venda', !!vEnc, 'não criou venda');
    num('venda sai com o valor combinado', vTotal(vEnc), 280);
    eq('venda guarda a forma de pagamento', vEnc.pag, 'Fiado');
    eq('venda não sai do estoque', vEnc.itens[0].prodId, null);
    num('o custo informado vai para a venda', vEnc.itens[0].custo, 120);
    num('custo total da venda', vCusto(vEnc, dados().produtos), 120);

    // o sinal ja pago entra como primeira entrada da caderneta
    eq('sinal vira entrada no fiado', vEnc.pagamentos.length, 1);
    num('entrada do sinal tem o valor certo', vEnc.pagamentos[0].valor, 100);
    num('fiado nasce devendo só o que falta', saldoFiado(vEnc), 180);

    // a encomenda guarda o caminho de volta
    eq('encomenda aponta para a venda', dados().encomendas[0].vendaId, vEnc.id);
    eq('encomenda guarda a forma', dados().encomendas[0].pag, 'Fiado');

    setFiltEnc('entregue');
    ok('filtro entregue encontra', htm('enc-lista').includes('Cliente Enc'), 'não achou');
    ok('ticket entregue mostra a forma de pagamento', htm('enc-lista').includes('Fiado'), 'não mostrou a forma');
    setFiltEnc('');

    // entregar de novo nao abre nem duplica a venda
    entregarEncomenda(e1.id);
    ok('encomenda já entregue não reabre o modal',
       !document.getElementById('enc-mo').classList.contains('open'), 'reabriu');
    eq('não duplica a venda', dados().vendas.filter(v => v.encId === e1.id).length, 1);

    // atrasada é calculada pelo prazo
    _editEncId = null; initEncomendas();
    set('enc-cli', 'Cliente Atrasado'); set('enc-desc', 'Saia longa');
    set('enc-data', diasISO(-30)); set('enc-prazo', diasISO(-3));
    set('enc-val', 100); set('enc-entrada', 0);
    salvarEncomenda();
    setFiltEnc('atrasada');
    ok('filtro de atrasadas encontra', htm('enc-lista').includes('Cliente Atrasado'), 'não achou atrasada');
    setFiltEnc('aguardando');
    ok('aguardando NÃO repete a atrasada', !htm('enc-lista').includes('Cliente Atrasado'), 'duplicou entre abas');
    setFiltEnc('');

    // cancelar e excluir
    const ea = dados().encomendas.find(e => e.cli === 'Cliente Atrasado');
    mudarStatusEnc(ea.id, 'cancelada'); confirmarModal();
    eq('cancelamento grava', dados().encomendas.find(e => e.id === ea.id).status, 'cancelada');
    excluirEncomenda(ea.id); confirmarModal();
    eq('encomenda excluída some', dados().encomendas.length, 1);

    // so a entrega gera receita: pedido e chegada nao movem dinheiro
    _editEncId = null; initEncomendas();
    set('enc-cli', 'Cliente Sem Venda'); set('enc-desc', 'Casaco');
    set('enc-data', hojeISO()); set('enc-prazo', diasISO(7));
    set('enc-val', 90); set('enc-entrada', 0);
    salvarEncomenda();
    const eSV = dados().encomendas.find(e => e.cli === 'Cliente Sem Venda');
    mudarStatusEnc(eSV.id, 'chegou'); confirmarModal();
    ok('encomenda só vira receita quando entregue',
       !dados().vendas.some(v => (v.cli || '') === 'Cliente Sem Venda'), 'virou venda antes da entrega');

    // sem sinal, o fiado nao faz sentido se a conta ja esta quitada
    entregarEncomenda(eSV.id);
    set('enc-pag', 'Dinheiro'); aoMudarEncPag();
    set('enc-data-venda', hojeISO()); set('enc-mo-custo', 40);
    confirmarEncEntregue();
    const vSV = dados().vendas.find(v => v.encId === eSV.id);
    ok('entrega à vista também gera venda', !!vSV, 'não criou venda');
    eq('venda à vista não abre caderneta', vSV.pagamentos, undefined);
    num('venda à vista entra pelo valor cheio', vTotal(vSV), 90);
  }

  async function sHistorico() {
    suite('Histórico');
    limparFiltHist();
    const d = dados();
    const total = d.vendas.length;
    ok('lista todas as vendas', htm('hist-table').split('<tr').length - 1 >= total, 'listou menos linhas que vendas');
    ok('stats mostram o total', txt('hist-stats').includes(String(total)), txt('hist-stats'));

    // filtro por forma de pagamento
    set('h-pag', 'PIX'); renderHist();
    ok('filtro PIX traz a venda certa', htm('hist-table').includes('Cliente Um'), 'não achou');
    ok('filtro PIX esconde as outras', !htm('hist-table').includes('Dona Fiado'), 'trouxe fiado no filtro PIX');
    set('h-pag', ''); renderHist();

    // filtro por data
    set('h-ini', diasISO(-1)); set('h-fim', hojeISO()); renderHist();
    ok('filtro de data esconde a venda antiga', !htm('hist-table').includes('Dona Fiado'), 'trouxe venda fora do período');
    limparFiltHist();

    // estorno devolve o estoque
    const p1 = d.produtos.find(p => p.nome === 'Blusa modal');
    const vPix = d.vendas.find(v => v.cli === 'Cliente Um');
    const estAntes = estoqueDe(d.produtos.find(p => p.id === p1.id), 'Preto', 'P');
    cancelarVenda(vPix.id); confirmarModal();
    const d2 = dados();
    ok('venda marcada como cancelada', d2.vendas.find(v => v.id === vPix.id).cancelada === true, 'não cancelou');
    num('estorno devolve o estoque', estoqueDe(d2.produtos.find(p => p.id === p1.id), 'Preto', 'P'), estAntes + 1);

    set('h-status', 'cancelada'); renderHist();
    ok('filtro de canceladas encontra', htm('hist-table').includes('Cliente Um'), 'não achou cancelada');
    set('h-status', 'ativa'); renderHist();
    ok('filtro de ativas esconde cancelada', !htm('hist-table').includes('Cliente Um'), 'trouxe cancelada');
    limparFiltHist();

    ok('venda cancelada sai dos totais', !dados().vendas.filter(v => !v.cancelada).some(v => v.id === vPix.id), 'continuou ativa');

    // exclusão definitiva só de cancelada
    const vAtiva = dados().vendas.find(v => !v.cancelada);
    const antesExcl = dados().vendas.length;
    excluirVenda(vAtiva.id); confirmarModal();
    eq('não exclui venda ativa', dados().vendas.length, antesExcl);
    excluirVenda(vPix.id); confirmarModal();
    eq('exclui venda cancelada', dados().vendas.length, antesExcl - 1);
  }

  async function sRelatorios() {
    suite('Relatórios');
    const d = dados();
    const mes = hojeISO().slice(0, 7);
    set('r-ini', mes + '-01'); set('r-fim', hojeISO());
    renderRel();

    // cálculo esperado, pelas mesmas regras do app
    let rec = 0, cst = 0;
    d.vendas.filter(v => !v.cancelada).forEach(v => gerarParcelas(v, d.produtos).forEach(p => {
      if (p.mes === mes) { rec += p.val; cst += p.cst; }
    }));
    const gastosMes = d.gastos.filter(g => (g.data || '').slice(0, 7) === mes);
    const totG = gastosMes.reduce((s, g) => s + g.val, 0);

    ok('receita do período aparece', contemDinheiro('rel-content', rec), `esperava ${brl(rec)}`);
    ok('gastos do período aparecem', contemDinheiro('rel-content', totG), `esperava ${brl(totG)}`);
    ok('lucro líquido aparece', contemDinheiro('rel-content', rec - cst - totG), `esperava ${brl(rec - cst - totG)}`);
    ok('ranking de produtos existe', htm('rel-content').includes('Mais vendidos'), 'sem ranking');
    ok('receita por pagamento existe', htm('rel-content').includes('Receita por forma de pagamento'), 'sem painel');

    // painel de pagamentos: cada forma com o valor certo, já contando as
    // entradas de fiado pela forma em que o dinheiro entrou
    const porPag = {};
    d.vendas.filter(v => !v.cancelada).forEach(v => gerarParcelas(v, d.produtos).forEach(p => {
      if (p.mes === mes) porPag[p.pag] = (porPag[p.pag] || 0) + p.val;
    }));
    /* O painel desenha a forma pelo badge do design, que escreve "Pix" e
       "Credito 3x" no lugar das chaves cruas gravadas na venda. Entao o
       esperado sai do proprio badge, e nao de um texto repetido aqui. */
    const rotuloPag = f => badgePag(f).replace(/<[^>]*>/g, '');
    Object.entries(porPag).forEach(([forma, valor]) => {
      ok(`painel mostra ${forma} com ${brl(valor)}`, contemDinheiro('rel-content', valor), `não achou ${brl(valor)}`);
      ok(`painel nomeia a forma ${forma}`, contem('rel-content', rotuloPag(forma)), `não achou ${rotuloPag(forma)}`);
    });
    ok('fiado pago em PIX aparece como Pix no painel',
       !('PIX' in porPag) || contem('rel-content', rotuloPag('PIX')), 'Pix não apareceu');
    num('soma do painel bate com a receita do período',
        Object.values(porPag).reduce((s, x) => s + x, 0), rec);

    // DOCUMENTA O BUG JÁ RELATADO: compra de estoque entra duas vezes no lucro
    const compraEstoque = gastosMes.filter(g => g.cat === 'Compra de estoque').reduce((s, g) => s + g.val, 0);
    ok('[bug conhecido] custo da mercadoria é contado 2x no lucro líquido',
       compraEstoque > 0 && cst > 0, 'cenário não cobriu o caso');

    // período sem movimento
    set('r-ini', '2020-01-01'); set('r-fim', '2020-01-31'); renderRel();
    ok('período vazio avisa', htm('rel-content').includes('Sem dados no período'), 'não avisou');
    set('r-ini', mes + '-01'); set('r-fim', hojeISO()); renderRel();
  }

  async function sDashboard() {
    suite('Dashboard');
    renderDash();
    const d = dados();
    const va = d.vendas.filter(v => !v.cancelada);
    const totVend = va.reduce((s, v) => s + vTotal(v), 0);
    const totInv = d.produtos.reduce((s, p) => s + p.custo * prodQtdTotal(p), 0);
    const totG = d.gastos.reduce((s, g) => s + g.val, 0);

    ok('total vendido aparece', contemDinheiro('dash-fin', totVend), `esperava ${brl(totVend)}`);
    ok('investido em estoque aparece', contemDinheiro('dash-fin', totInv), `esperava ${brl(totInv)}`);
    ok('total em gastos aparece', contemDinheiro('dash-fin', totG), `esperava ${brl(totG)}`);
    ok('peças em estoque aparecem', contem('dash-kpi', 'Peças em estoque'), 'sem KPI');
    ok('gráfico tem 6 meses', (htm('bar-chart').match(/class="mc-bar[" ]/g) || []).length === 6, 'número de barras errado');
    ok('mês atual destacado no gráfico', htm('bar-chart').includes('is-current'), 'sem destaque do mês');
    ok('vendas recentes listadas', htm('dash-recent').length > 0, 'sem tabela');
    ok('saudação usa o nome da conta',
       contem('dash-saudacao', getContas().find(c => c.id === getIdAtivo()).nome), txt('dash-saudacao'));
    ok('saudação é do período certo',
       /^(Bom dia|Boa tarde|Boa noite),/.test(txt('dash-saudacao')), txt('dash-saudacao'));

    // meta
    _editandoMeta = true; renderDash();
    set('meta-input', '5000'); salvarMeta();
    num('meta gravada', dados().meta, 5000);
    renderDash();
    ok('barra de meta aparece', htm('dash-meta').includes('mc-progress--goal'), 'sem barra');
    ok('mostra percentual', htm('dash-meta').includes('%'), 'sem percentual');
    ok('mostra dias restantes do mês', contem('dash-meta', 'restante') || contem('dash-meta', 'último dia'), txt('dash-meta'));
    ok('não mostra quanto vender por dia', !contem('dash-meta', '/dia'), 'apareceu o R$/dia que foi tirado');

    // meta batida vira o card comemorativo
    _editandoMeta = true; renderDash();
    set('meta-input', '0.01'); salvarMeta();
    ok('meta atingida vira card is-done', $('dash-meta').className.includes('is-done'), $('dash-meta').className);

    _editandoMeta = true; renderDash();
    set('meta-input', '0'); salvarMeta();
    num('meta removida', dados().meta, 0);
    ok('sem meta mostra o card vazio', $('dash-meta').className.includes('is-empty'), $('dash-meta').className);

    // alertas
    renderDash();
    ok('alerta de fiado pendente aparece', contem('dash-cond-alert', 'fiado'), txt('dash-cond-alert').slice(0, 120));
    ok('painel de pendências tem contador', htm('dash-cond-alert').includes('mc-badge--danger'), 'sem contador');
    ok('contador de condicionais atrasadas no menu',
       $('nav-cond-atraso').hidden === (dados().condicionais.filter(c=>c.status==='aberto'&&c.prazo&&c.prazo<hoje()).length === 0),
       'contador do menu fora de sincronia');
  }

  async function sConfiguracoes() {
    suite('Configurações');
    renderConfig();
    const d = dados();
    ok('mostra a conta ativa', htm('config-conta-info').includes(getContas().find(c => c.id === getIdAtivo()).nome), 'sem conta');
    ok('mostra contagem de produtos', htm('sys-info').includes('>' + d.produtos.length + '<'), 'sem contagem');
    ok('mostra a chave de dados', htm('sys-info').includes('loja_roupas_data_'), 'sem chave');
    ok('bloco de atualizações existe', htm('config-upd-info').includes('Versão'), 'sem bloco de versão');
  }

  /* ============================================================
     CICLO DE BACKUP: assinatura, exportação, limpeza, restauração
     ============================================================ */

  /* Assinatura completa do estado: se um byte mudar, muda aqui. */
  function assinatura() {
    const d = dados();
    const va = d.vendas.filter(v => !v.cancelada);
    return {
      produtos: d.produtos, vendas: d.vendas, gastos: d.gastos,
      condicionais: d.condicionais, encomendas: d.encomendas,
      meta: d.meta, seqProduto: d.seqProduto,
      calculado: {
        totalVendido: va.reduce((s, v) => s + vTotal(v), 0),
        totalCusto: va.reduce((s, v) => s + vCusto(v, d.produtos), 0),
        totalGastos: d.gastos.reduce((s, g) => s + g.val, 0),
        investido: d.produtos.reduce((s, p) => s + p.custo * prodQtdTotal(p), 0),
        pecas: d.produtos.reduce((s, p) => s + prodQtdTotal(p), 0),
        fiadoSaldo: d.vendas.filter(v => v.pag === 'Fiado' && !v.cancelada).reduce((s, v) => s + saldoFiado(v), 0),
        estoquePorCombinacao: d.produtos.flatMap(p => prodVariacoes(p).flatMap(
          vr => vr.tamanhos.map(t => `${p.num}|${vr.cor}|${t.tam}=${t.qtd}`))).sort()
      }
    };
  }

  /* Captura o que exportar() gera, sem baixar arquivo. */
  async function capturarBackup() {
    let blob = null, nome = null;
    const oc = URL.createObjectURL, ok2 = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = b => { blob = b; return 'blob:teste'; };
    HTMLAnchorElement.prototype.click = function () { nome = this.download; };
    try { exportar(); } finally { URL.createObjectURL = oc; HTMLAnchorElement.prototype.click = ok2; }
    return { texto: await blob.text(), nome };
  }

  async function sBackup() {
    suite('Backup → apagar tudo → restaurar');

    const antes = assinatura();
    const bkp = await capturarBackup();

    ok('nome do arquivo com a data', /^mirancloset_backup_\d{4}-\d{2}-\d{2}\.json$/.test(bkp.nome), bkp.nome);
    let json;
    try { json = JSON.parse(bkp.texto); ok('backup é JSON válido', true); }
    catch (e) { ok('backup é JSON válido', false, e.message); return { antes, bkp }; }

    eq('backup tem os mesmos campos de sempre', Object.keys(json).sort(),
       ['condicionais', 'encomendas', 'gastos', 'meta', 'produtos', 'seqProduto', 'vendas']);
    eq('produtos no backup', json.produtos, antes.produtos);
    eq('vendas no backup', json.vendas, antes.vendas);
    eq('gastos no backup', json.gastos, antes.gastos);
    eq('condicionais no backup', json.condicionais, antes.condicionais);
    eq('encomendas no backup', json.encomendas, antes.encomendas);

    // ---- apagar tudo ----
    limparTudo(); confirmarModal();
    await pausa(150);
    const vazio = dados();
    eq('produtos apagados', vazio.produtos.length, 0);
    eq('vendas apagadas', vazio.vendas.length, 0);
    eq('gastos apagados', vazio.gastos.length, 0);
    eq('condicionais apagadas', vazio.condicionais.length, 0);
    eq('encomendas apagadas', vazio.encomendas.length, 0);

    // ---- restaurar ----
    const arq = new File([bkp.texto], bkp.nome, { type: 'application/json' });
    importar({ target: { files: [arq], value: '' } });
    await pausa(250);
    ok('importação pede confirmação', $('mo').classList.contains('open'), 'não abriu o modal');
    confirmarModal();
    await pausa(250);

    const depois = assinatura();
    eq('produtos restaurados', depois.produtos, antes.produtos);
    eq('vendas restauradas', depois.vendas, antes.vendas);
    eq('gastos restaurados', depois.gastos, antes.gastos);
    eq('condicionais restauradas', depois.condicionais, antes.condicionais);
    eq('encomendas restauradas', depois.encomendas, antes.encomendas);
    eq('meta restaurada', depois.meta, antes.meta);
    eq('seqProduto restaurado', depois.seqProduto, antes.seqProduto);
    eq('TOTAIS CALCULADOS IDÊNTICOS', depois.calculado, antes.calculado);
    eq('ESTADO COMPLETO IDÊNTICO', depois, antes);

    // arquivo corrompido não destrói nada
    const ruim = new File(['{isso não é json'], 'ruim.json', { type: 'application/json' });
    importar({ target: { files: [ruim], value: '' } });
    await pausa(200);
    ok('JSON inválido não abre confirmação', !$('mo').classList.contains('open'), 'abriu modal com lixo');
    eq('dados intactos após arquivo inválido', assinatura(), antes);

    const incompleto = new File([JSON.stringify({ produtos: [] })], 'incompleto.json', { type: 'application/json' });
    importar({ target: { files: [incompleto], value: '' } });
    await pausa(200);
    ok('JSON sem os campos obrigatórios é recusado', !$('mo').classList.contains('open'), 'aceitou incompleto');
    eq('dados intactos após arquivo incompleto', assinatura(), antes);

    return { antes, bkp };
  }

  /* ============================================================
     EXECUÇÃO
     ============================================================ */
  async function rodarTestes(opcoes) {
    R = [];
    const conf = opcoes || {};
    const suites = [
      ['Autenticação',   sAutenticacao],
      ['Contas',         sContas],
      ['Estoque',        sEstoqueEntrada],
      ['Venda',          sVenda],
      ['Gastos',         sGastos],
      ['Fiado',          sFiado],
      ['Condicionais',   sCondicionais],
      ['Encomendas',     sEncomendas],
      ['Histórico',      sHistorico],
      ['Relatórios',     sRelatorios],
      ['Dashboard',      sDashboard],
      ['Configurações',  sConfiguracoes],
      ['Backup',         sBackup]
    ];

    const erros = [];
    for (const [nome, fn] of suites) {
      try { await fn(); } catch (e) { erros.push(`${nome}: ${e.message}`); reg(`${nome} — suite interrompida`, false, e.message); }
      await pausa(30);
    }

    const falhas = R.filter(r => !r.ok);
    const porSuite = {};
    R.forEach(r => {
      porSuite[r.suite] = porSuite[r.suite] || { total: 0, ok: 0 };
      porSuite[r.suite].total++;
      if (r.ok) porSuite[r.suite].ok++;
    });

    const resumo = {
      total: R.length,
      passaram: R.length - falhas.length,
      falharam: falhas.length,
      porSuite,
      falhas: falhas.map(f => `[${f.suite}] ${f.nome} — ${f.detalhe}`),
      excecoes: erros
    };
    if (conf.limpar !== false) {
      // deixa o ambiente limpo depois dos testes
      getContas().filter(c => /^Teste Conta /.test(c.nome)).forEach(c => {
        apagarConta('loja_roupas_data_' + c.id);
        salvarContas(getContas().filter(x => x.id !== c.id));
      });
    }
    return resumo;
  }

  window.rodarTestes = rodarTestes;
  window.assinaturaEstado = assinatura;
  window.capturarBackup = capturarBackup;
})();

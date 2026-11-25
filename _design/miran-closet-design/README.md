A Miran Closet é uma boutique de roupas femininas. Este sistema de gestão precisa ter a mesma cara da loja: **creme, vermelho Miran e o brilho ✦** dos posts — calmo como uma vitrine bem arrumada, não como uma planilha. Quem usa é a dona e a vendedora, no balcão, entre um atendimento e outro: tudo precisa ser lido de relance e clicado sem erro.

## Princípios

- **Vitrine, não planilha.** Menos caixas, mais respiro. Agrupe números num só card com hairlines (`CardsFinanceiros`) em vez de quatro caixas coloridas.
- **A peça é a unidade.** Produto, cor e tamanho aparecem sempre do mesmo jeito: `EtiquetaProduto` (#12), `ChipCor` (bolinha com a cor real) e `ChipTamanho` (etiqueta tecida que muda de cor com o estoque).
- **Vermelho é ouro.** O `brand` aparece pouco: uma ação principal por tela, o item ativo do menu, o total da venda, o mês atual do gráfico, a meta atingida. Se tudo é vermelho, nada é.
- **Objetos da loja viram interface.** Fiado é uma caderneta pautada; encomenda é um ticket picotado; o total é um cupom; o número do produto é a etiqueta de papel. Use essas metáforas, não invente outras.
- **Status sempre com palavra.** Cor nunca fala sozinha: "Atrasado" vem com ícone `alerta` e texto.

## Conteúdo e voz

- Português do Brasil, tratamento por "você" implícito, frases curtas. Botões começam com verbo: "Finalizar venda", "Registrar entrada", "Marcar como chegou".
- Caixa de frase (sentence case) em títulos e botões. CAIXA ALTA só no estilo `eyebrow` (grupos do menu, cabeçalho de tabela, labels de card).
- Mensagens dizem o que acontece com o dado concreto: "A venda de R$ 239,90 para Ana Paula fica cancelada e as peças voltam para o estoque." Nada de "Tem certeza?" sozinho.
- Dinheiro: `R$ 1.240,00` (ponto no milhar, vírgula nos centavos). Datas: `24/11` em tabelas, "segunda-feira, 24 de novembro de 2026" no cabeçalho. Plurais do sistema antigo ("12 produto(s)") podem ficar onde o número é dinâmico.
- **Sem emojis.** Os 👗 ✅ ❌ ⚠️ 💜 🎉 📋 💵 do sistema antigo viram ícones do Solar (`Icones`). O brilho ✦ nunca substitui um emoji: é só detalhe.
- Saudação no Dashboard: "Bom dia / Boa tarde / Boa noite, *Miran*".

## Cor

Dois temas: **Dia** (padrão) e **Noite**. Sempre use tokens, nunca hex.

- Fundo da página `surface-ground` (o creme do logo); cards, tabelas e inputs em `surface-card`; sidebar, cabeçalho de tabela e trilhos em `surface-linen`; etiqueta de produto e barras do gráfico em `surface-sand` (o bege dos posts).
- Texto: `ink` principal, `ink-muted` secundário — ambos passam 4,5:1 sobre todas as superfícies nos dois temas.
- Marca: `brand` (vermelho Miran #C91016 no Dia) com `on-brand` para texto sobre ele — no tema Noite o vermelho clareia e o texto sobre ele fica escuro, por isso nunca escreva branco fixo. `brand-soft` + `brand-ink` para fundos suaves (resultado exato da busca, chip selecionado).
- `coral` é o brilho ✦ dos posts: **só decorativo** (não passa contraste como texto).
- `logo-ground`: o creme da foto de perfil, igual nos dois temas. É o único fundo em que o logo aparece.
- `contrast` / `on-contrast`: fill escuro do botão `ink`, filtro ativo, toggle R$/% e tooltip.
- Sinais: `success` sálvia (pago, liquidado, entregue) · `warning` ocre (últimas peças, pendente, prazo chegando) · `danger` vinho (esgotado, atrasado, excluir) · `info` ameixa (chegou, crédito). Cada um tem seu `-soft` para fundo. O vinho é mais escuro que o vermelho da marca para os dois não se confundirem.
- Pagamentos: Pix `pay-pix` · Dinheiro `success` · Débito `pay-debit` · Crédito `info` · Fiado `warning`.
- Foco de teclado: contorno sólido de 2px em `brand` com 2px de afastamento (≥3:1 sobre todas as superfícies); inputs focados ganham borda `brand` + halo `brand-soft`.

## Tipografia

- Três famílias, todas do Google Fonts (o `components/bundle.css` já importa):
  - **Fraunces** (serif, eixo SOFT em 100) para títulos e nomes de cliente nos cards. É só a voz da interface: o logo é sempre a imagem oficial, nunca texto em Fraunces.
  - **Jost** (geométrica fina, parente do "WEEK" dos posts) para **números grandes**: CardsFinanceiros, CardKPI, Total do Cupom, % e valor da meta, totais de Fiado/Encomenda, tiles.
  - **Instrument Sans** para todo o resto.
- Estilos: `display-xl` (login) · `title-page` (título da aba) · `title-section` (título de card, nome do cliente) · `numeral` (01 02 03 das etapas e do ranking, itálico) · `money-xl` / `money-l` (Jost, valores) · `body` · `body-strong` · `small` · `label` · `eyebrow` (11px, CAIXA ALTA, espaçado, como etiqueta de roupa) · `button` · `caption`.
- Dinheiro grande usa o componente `Valor` ("R$" pequeno e elevado + número em Jost). **Dentro de tabelas, números ficam em Instrument Sans tabular** (`.num`), alinhados à direita.
- Itálico serif em `brand` destaca uma palavra do título (o nome na saudação). Uma por tela.

## Espaço, raios, bordas, sombras

- Espaçamento em `space-1`…`space-12` (4–48px). Cards: padding `space-6`; grade de cards: gap `space-4`/`space-6`; margem da página `space-8`.
- Raios: `radius-xs` (chip de tamanho), `radius-sm` (inputs), `radius-md` (cards), `radius-lg` (modais), `radius-pill` (botões, badges, filtros, menu, barras).
- Bordas fazem o trabalho: `line` (hairline decorativa) e `line-strong` (borda de controle, 3:1). `shadow-card` é quase invisível; `shadow-pop` só em modal, toast e tooltip.
- Controles com 44px de altura (`control-height`); linhas de tabela com ~52px.

## Layout

- Shell: `Sidebar` (248px, `sidebar-width`; 68px `sidebar-mini` abaixo de 900px) + conteúdo com `CabecalhoPagina` e cards empilhados, gap `space-6`.
- Telas de operação com formulário + lista: formulário em card no topo, lista abaixo. Nova Venda é a exceção: duas colunas, com Dados da venda, `Cupom` e "Finalizar venda" fixos à direita.
- Veja os componentes `Tela…` para a composição de cada uma das 10 abas + Login e Contas.

## Estados e movimento

- Hover: superfícies ganham `surface-linen`/`surface-sand`; botões escurecem. Desabilitado: 45% de opacidade, nunca some.
- Movimento curto (150ms) só em cor e opacidade. Exceções: o erro do login treme (`mc-shake`, 0,4s) e toasts saem em 3s.
- Vazio: `EstadoVazio` com três brilhos ✦ e um próximo passo.

## Iconografia

- **Solar Icon Set** (estilo Linear, traço 1.5) da 480 Design, licença CC BY 4.0, embutido em `components/bundle.js` (`Miran.icon(nome)` ou `<i data-i="nome">` + `Miran.hydrate()`); cor `currentColor`. Lista, nomes originais e mapa emoji → ícone no componente `Icones`. Crédito obrigatório: "Ícones: Solar por 480 Design" no rodapé de Configurações.
- O `brilho` ✦ (a estrela de quatro pontas dos posts) não é ícone: é só detalhe decorativo (item ativo do menu, ponta da barra da meta, canto do estado vazio, login, capa). Nunca no lugar de um ícone ou emoji.
- Proibido: emoji como ícone, ícones de outra família misturados, ícones coloridos multicor.

## Logo

- **O logo é sempre o mesmo: o letreiro vermelho oficial sobre o fundo creme/branco da foto de perfil.** Nunca recolorir (nada de logo creme, branco ou preto), nunca reescrever em fonte, nunca redesenhar.
- Arquivos em `assets/Logos`: `miran-closet-vermelho.png` (letreiro, fundo transparente) e `miran-closet-perfil.png` (letreiro já sobre o quadrado creme: favicon, ícone do app, avatar).
- Sempre dentro da placa `mc-logo` (fundo `logo-ground`). No tema Dia ela some no creme da página; no tema Noite e sobre o vermelho ela aparece como etiqueta creme. No login, o logo fica num círculo creme, igual à foto de perfil do Instagram.
- Altura mínima de 28px; respiro em volta de pelo menos a altura do "M".

## Como montar uma tela

1. Carregue tokens.css, `components/bundle.css` e `components/bundle.js`; marque `<html data-theme="dia">` (ou `noite`).
2. Shell `mc-app` → `Sidebar` + `mc-main` → `CabecalhoPagina`.
3. Componha com os componentes deste sistema (classes `mc-*`), copiando o markup das prévias. Não crie cores, raios ou sombras novos.
4. Confira: uma ação `brand` por tela? valores em `Valor`/`.num`? status com palavra? nenhum emoji?

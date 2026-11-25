# Redesign do ERP Miran Closet — instruções para o Claude Code

Esta pasta é o design system aprovado. Sua tarefa: **refazer o frontend do ERP da Miran Closet** seguindo esta pasta à risca, sem mudar regras de negócio, dados ou o formato do localStorage.

## Leia antes de começar

1. `README.md` — o guia da marca (princípios, cores, fontes, ícones, logo, voz). Regras obrigatórias.
2. `tokens.json` / `tokens.css` — todas as cores, espaços, raios, sombras e fontes. Nunca escreva hex ou px soltos no CSS; use as variáveis (`var(--brand)`, `var(--space-6)`…).
3. `components/bundle.css` — as classes `mc-*` prontas. Use estas classes; não recrie.
4. `components/bundle.js` — os ícones (Solar). `<i data-i="cabide"></i>` + `Miran.hydrate()` depois de renderizar.
5. `components/<Nome>/README.md` — regras de cada componente.
6. `previews/*.html` — abra no navegador. Os arquivos `Tela*.html` mostram cada aba pronta; copie o markup deles.

## Ordem de trabalho

1. Leia o código atual e liste as telas e funções que existem. Não apague nenhuma função.
2. Copie `tokens.css`, `components/bundle.css`, `components/bundle.js` e `assets/Logos/` para o projeto. Carregue nesta ordem: tokens.css → bundle.css → bundle.js. Coloque `data-theme="dia"` no `<html>` (ou `noite`).
3. Refaça o shell: `Sidebar` + `CabecalhoPagina` (ver `previews/Sidebar.html` e `previews/TelaDashboard.html`).
4. Refaça uma aba por vez, nesta ordem, testando cada uma antes de seguir:
   Login → Contas → Dashboard → Nova Venda → Estoque → Gastos → Condicionais → Fiado → Encomendas → Histórico → Relatórios → Configurações.
   Cada aba tem sua `previews/Tela<Aba>.html`.
5. Por último: modal de confirmação, toasts e alertas inline (`ModalConfirmacao`, `ModalFormulario`, `Toast`, `AlertaInline`).

## Regras que não podem quebrar

- **Logo**: sempre `assets/Logos/miran-closet-vermelho.png` dentro de `<span class="mc-logo">`. Vermelho sobre creme, sempre. Nunca escrever "Miran Closet" em fonte no lugar do logo, nunca recolorir.
- **Sem emojis** na interface. Troque todos pelos ícones do `bundle.js` (o mapa emoji → ícone está em `components/Icones/README.md`). O brilho ✦ é só detalhe.
- **Números grandes** em Jost (`mc-money`, `mc-kpi__value`); números em tabela em Instrument Sans tabular (`.num`).
- **Um botão `mc-btn--brand` por tela** (a ação principal).
- **Status sempre com palavra + ícone**, nunca só cor.
- Tamanhos de estoque: `mc-size` com `is-low` (≤3) e `is-out` (0).
- Formato pt-BR: `R$ 1.240,00`, datas `24/11`.
- Novo: **editar gasto** (edição inline na linha, ver `previews/TelaGastos.html`).
- Mantenha o crédito "Ícones: Solar por 480 Design" no rodapé de Configurações.

## Ao terminar

Abra cada tela no navegador nos temas dia e noite e compare com `previews/Tela*.html`. Liste o que ficou diferente e por quê.

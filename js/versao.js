/* ============================================================
   VERSAO DO APP

   O deploy (.github/workflows/deploy.yml) roda um sed trocando
   __BUILD__ pelo hash do commit e __BUILD_DATA__ pela data.

   CUIDADO: o sed troca TODAS as ocorrencias do arquivo. Se a
   comparacao abaixo escrevesse o sentinela inteiro, ela seria
   trocada junto e viraria `APP_BUILD === 'abc1234'`, sempre
   verdadeiro, e o app diria "dev" mesmo publicado. Por isso o
   sentinela e montado em dois pedacos: assim o sed nao o encontra.
   ============================================================ */
const APP_BUILD = '__BUILD__';
const APP_DATA_BUILD = '__BUILD_DATA__';

const SEM_CARIMBO      = '__' + 'BUILD__';
const SEM_CARIMBO_DATA = '__' + 'BUILD_DATA__';

/* true enquanto roda local, sem passar pelo deploy */
function appSemCarimbo() { return APP_BUILD === SEM_CARIMBO; }

function appVersaoCurta() {
  return appSemCarimbo() ? 'dev' : APP_BUILD.slice(0, 7);
}
function appVersaoData() {
  return APP_DATA_BUILD === SEM_CARIMBO_DATA ? '—' : APP_DATA_BUILD;
}

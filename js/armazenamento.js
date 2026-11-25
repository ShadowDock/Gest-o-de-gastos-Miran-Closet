/* ============================================================
   ARMAZENAMENTO: IndexedDB com copia em memoria

   Por que assim:
   O app inteiro chama dados() e salvar() de forma SINCRONA, em
   dezenas de lugares. IndexedDB e assincrono. Em vez de espalhar
   async/await por todas as telas (e arriscar quebrar alguma), o
   banco e carregado UMA vez na memoria durante o boot; dados()
   continua sincrono lendo da memoria e salvar() grava na memoria
   e persiste no IndexedDB em segundo plano.

   Regras de seguranca da migracao:
   - O localStorage NAO e apagado. Ele fica como copia congelada
     de antes da migracao (rede de seguranca para voltar atras).
   - O IndexedDB passa a ser a fonte da verdade depois de migrado.
   - Se o IndexedDB nao abrir (navegador antigo, modo anonimo,
     disco cheio), o app volta sozinho a usar localStorage e segue
     funcionando exatamente como antes.
   ============================================================ */

const DB_NOME    = 'mirancloset';
const DB_VERSAO  = 1;
const DB_STORE   = 'contas';
const SCHEMA_ATUAL = 2;   // 1 = formato original (localStorage); 2 = atual

let _db = null;             // conexao IndexedDB (null = usando localStorage)
let _memoria = new Map();   // chave -> objeto de dados da conta
let _modoFallback = false;  // true = IndexedDB indisponivel

/* ---- copia profunda: dados() sempre devolveu um objeto novo a cada
   chamada, e varias telas contam com isso. Mantido igual. ---- */
function _clonar(o) {
  if (o == null) return o;
  try { return structuredClone(o); } catch { return JSON.parse(JSON.stringify(o)); }
}

/* ---- migracoes de formato dos dados -------------------------------
   Numeradas e idempotentes: rodar duas vezes nao estraga nada.
   A v1 -> v2 nao transforma nada; o formato dos dados e o mesmo.
   Ela so carimba a versao, para que daqui pra frente toda mudanca de
   formato tenha um degrau proprio e os backups antigos continuem
   subindo sozinhos. Backup sem schemaVersion = v1. */
function aplicarMigracoesSchema(d) {
  if (!d || typeof d !== 'object') return d;
  let v = parseInt(d.schemaVersion) || 1;
  // if (v < 3) { ...transformacao futura...; v = 3; }
  d.schemaVersion = Math.max(v, SCHEMA_ATUAL);
  return d;
}

/* ---- abertura do IndexedDB ---- */
function _abrirDB() {
  return new Promise((ok, falhou) => {
    if (!('indexedDB' in window)) return falhou(new Error('sem indexedDB'));
    const req = indexedDB.open(DB_NOME, DB_VERSAO);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => ok(req.result);
    req.onerror   = () => falhou(req.error);
    req.onblocked = () => falhou(new Error('bloqueado por outra aba'));
  });
}

function _lerTudoDB() {
  return new Promise((ok, falhou) => {
    const tx = _db.transaction(DB_STORE, 'readonly');
    const st = tx.objectStore(DB_STORE);
    const chaves = st.getAllKeys();
    const vals   = st.getAll();
    tx.oncomplete = () => {
      const m = new Map();
      chaves.result.forEach((k, i) => m.set(k, vals.result[i]));
      ok(m);
    };
    tx.onerror = () => falhou(tx.error);
  });
}

function _gravarDB(chave, obj) {
  return new Promise((ok, falhou) => {
    const tx = _db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(obj, chave);
    tx.oncomplete = () => ok();
    tx.onerror    = () => falhou(tx.error);
  });
}

function _apagarDB(chave) {
  return new Promise(ok => {
    const tx = _db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(chave);
    tx.oncomplete = () => ok();
    tx.onerror    = () => ok();
  });
}

/* ---- todas as chaves de dados de conta no localStorage ---- */
function _chavesAntigas() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('loja_roupas_data_')) out.push(k);
  }
  return out;
}

/* ============================================================
   BOOT: chamado uma unica vez, antes de qualquer tela
   ============================================================ */
async function iniciarArmazenamento() {
  // pede ao navegador para nao descartar os dados por falta de espaco
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (!(await navigator.storage.persisted())) await navigator.storage.persist();
    }
  } catch {}

  try {
    _db = await _abrirDB();
    _memoria = await _lerTudoDB();
  } catch {
    // IndexedDB indisponivel: segue no localStorage, como antes
    _modoFallback = true;
    _db = null;
    return;
  }

  // migracao unica: o que existe no localStorage e ainda nao esta no
  // IndexedDB e copiado. O localStorage NAO e apagado.
  for (const k of _chavesAntigas()) {
    if (_memoria.has(k)) continue;
    try {
      const obj = JSON.parse(localStorage.getItem(k) || 'null');
      if (obj && typeof obj === 'object') {
        aplicarMigracoesSchema(obj);
        _memoria.set(k, obj);
        await _gravarDB(k, obj);
      }
    } catch {}
  }

  // carimba a versao de schema no que ja estava no IndexedDB
  for (const [k, v] of _memoria) {
    const antes = v && v.schemaVersion;
    aplicarMigracoesSchema(v);
    if (v && v.schemaVersion !== antes) { try { await _gravarDB(k, v); } catch {} }
  }
}

/* ============================================================
   API usada por dados.js e contas.js
   ============================================================ */

/* Le os dados de uma conta. Devolve SEMPRE uma copia nova. */
function lerConta(chave) {
  if (_modoFallback) {
    try {
      const r = localStorage.getItem(chave);
      if (!r) return null;
      return aplicarMigracoesSchema(JSON.parse(r));
    } catch { return null; }
  }
  const v = _memoria.get(chave);
  return v ? _clonar(v) : null;
}

/* Grava os dados de uma conta. Sincrono para quem chama; a escrita
   no disco acontece em segundo plano. */
function gravarConta(chave, obj) {
  aplicarMigracoesSchema(obj);
  if (_modoFallback) {
    localStorage.setItem(chave, JSON.stringify(obj));
    return;
  }
  const copia = _clonar(obj);
  _memoria.set(chave, copia);
  _gravarDB(chave, copia).catch(() => {
    // se o IndexedDB falhar no meio do caminho, grava no localStorage
    // para nao perder a operacao
    try { localStorage.setItem(chave, JSON.stringify(copia)); } catch {}
  });
}

function apagarConta(chave) {
  if (_modoFallback) { localStorage.removeItem(chave); return; }
  _memoria.delete(chave);
  _apagarDB(chave);
}

/* Informacoes para a tela de Configuracoes. */
function infoArmazenamento() {
  return {
    motor: _modoFallback ? 'localStorage' : 'IndexedDB',
    contas: _modoFallback ? _chavesAntigas().length : _memoria.size,
    schema: SCHEMA_ATUAL
  };
}

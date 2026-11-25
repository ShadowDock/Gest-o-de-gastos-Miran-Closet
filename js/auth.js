/* ============================================================
   DATA
   ============================================================ */
/* ============================================================
   ACCOUNT SYSTEM
   ============================================================ */
/* ============================================================
   AUTH SYSTEM
   ============================================================ */
const _AU = 'Amanda Miran';
const _AP = ['a','M','#','9','k','X','v','@','L','p','3','$','q','N','7','!'].join('');
let _AH = null;

async function initAuthHash() {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(_AP));
    _AH = Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  } catch { _AH = null; }
}

function toggleSenha(btn) {
  const inp = document.getElementById('l-pass');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  const mostrando = inp.type === 'text';
  // sem emoji: o icone e sempre o mesmo e quem muda e o rotulo acessivel
  btn.setAttribute('aria-label', mostrando ? 'Ocultar senha' : 'Mostrar senha');
  btn.classList.toggle('is-on', mostrando);
}

async function fazerLogin() {
  const u = document.getElementById('l-user').value.trim();
  const p = document.getElementById('l-pass').value;
  if (!u || !p) return;
  if (!_AH) await initAuthHash();

  let ok = false;
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p));
    const h = Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
    ok = (u === _AU && h === _AH);
  } catch { ok = (u === _AU && p === _AP); }

  if (ok) {
    localStorage.setItem('miran_auth','1');
    document.getElementById('login-ov').classList.add('hidden');
    document.getElementById('lg-err').classList.remove('show');
    const id = getIdAtivo();
    if (id && getContas().find(c=>c.id===id)) { atualizarSbConta(); migrar(); renderDash(); }
    else mostrarOverlayConta();
  } else {
    const err = document.getElementById('lg-err');
    const box = document.getElementById('login-box');
    err.classList.add('show');
    box.classList.add('shake');
    setTimeout(()=>box.classList.remove('shake'), 400);
    document.getElementById('l-pass').value = '';
    document.getElementById('l-pass').focus();
  }
}

function logoutTotal() {
  localStorage.removeItem('miran_auth');
  localStorage.removeItem(ATIVA_KEY);
  document.getElementById('conta-overlay').classList.add('hidden');
  document.getElementById('login-ov').classList.remove('hidden');
  document.getElementById('l-user').value = '';
  document.getElementById('l-pass').value = '';
  document.getElementById('lg-err').classList.remove('show');
}


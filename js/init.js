/* ============================================================
   INIT
   ============================================================ */
window.addEventListener('load', async ()=>{
  // desenha os icones Solar do design system (os <i data-i="...">)
  if (window.Miran) Miran.hydrate();
  iniciarLayout();

  // carrega o banco na memoria ANTES de qualquer tela e liga o PWA
  await iniciarArmazenamento();
  iniciarPWA();

  document.getElementById('v-data').value=hoje();
  document.getElementById('g-data').value=hoje();
  const n=new Date();
  const pd=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-01`;
  document.getElementById('r-ini').value=pd;
  document.getElementById('r-fim').value=hoje();

  await initAuthHash();

  if (!localStorage.getItem('miran_auth')) {
    document.getElementById('login-ov').classList.remove('hidden');
    return;
  }

  const id = getIdAtivo();
  const contaValida = id && getContas().find(c=>c.id===id);
  if (!contaValida) mostrarOverlayConta();
  else { atualizarSbConta(); migrar(); renderDash(); }
});

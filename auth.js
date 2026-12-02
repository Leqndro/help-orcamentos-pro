/* Fase 2A: autenticação; dados de orçamento ainda exclusivamente locais. */
(function () {
  const status = document.getElementById('auth-status');
  const form = document.getElementById('auth-form');
  const sair = document.getElementById('auth-sair');
  const email = document.getElementById('auth-email');
  const senha = document.getElementById('auth-senha');
  const cadastro = document.getElementById('auth-cadastro');
  if (!window.supabase) {
    status.textContent = 'Autenticação indisponível. Verifique a internet. O modo local continua disponível.';
    form.hidden = true;
    return;
  }
  const client = window.supabase.createClient(
    'https://uleivzmhyazezxrtqqdp.supabase.co',
    'sb_publishable_7vmD8Ltw5kP7en1-uBCtSQ_xBdV9lCK'
  );
  function mostrar(session) {
    form.hidden = !!session;
    sair.hidden = !session;
    status.textContent = session ? 'Conta conectada: ' + session.user.email + '. Orçamentos ainda locais, não vinculados à conta.' : 'Modo local. Entre ou crie uma conta para testar a autenticação.';
  }
  client.auth.onAuthStateChange((_event, session) => mostrar(session));
  let ocupado = false;
  async function executar(acao) {
    if (ocupado) return;
    ocupado = true;
    form.querySelectorAll('button').forEach(b => b.disabled = true);
    sair.disabled = true;
    try { await acao(); }
    catch (e) { status.textContent = 'Falha na autenticação: ' + (e.message || 'Verifique a conexão.'); }
    finally {
      senha.value = '';
      ocupado = false;
      form.querySelectorAll('button').forEach(b => b.disabled = false);
      sair.disabled = false;
    }
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    executar(async () => {
      const {data,error} = await client.auth.signInWithPassword({email:email.value.trim(),password:senha.value});
      if(error) throw error;
      mostrar(data.session);
    });
  });
  cadastro.addEventListener('click', () => {
    if (!form.reportValidity()) return;
    executar(async () => {
      const {data,error} = await client.auth.signUp({email:email.value.trim(),password:senha.value});
      if(error) throw error;
      if(data.session) mostrar(data.session);
      else status.textContent = 'Confira seu e-mail para confirmar o cadastro, depois entre com sua senha.';
    });
  });
  sair.addEventListener('click', () => executar(async () => {
    const {error} = await client.auth.signOut();
    if(error) throw error;
    mostrar(null);
  }));
})();

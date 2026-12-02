/* Painel e backup local, compatível com as chaves existentes. */
function atualizarPainelPro() {
  document.getElementById('pro-count').textContent = orcamentosSalvos.length;
  const total = orcamentosSalvos.reduce((s,o)=>s+(Number.isFinite(o.total)?o.total:0),0);
  document.getElementById('pro-total').textContent = total.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
}
function exportarBackupPro() {
  const dados = {versao:1, aplicativo:'Help Orçamentos', config:carregarConfig(), orcamentos:orcamentosSalvos};
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados,null,2)],{type:'application/json'}));
  const a = document.createElement('a');
  a.href=url; a.download='help-backup-'+new Date().toISOString().slice(0,10)+'.json';
  a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function validarBackupPro(d) {
  const obj = x => x && typeof x==='object' && !Array.isArray(x);
  const num = x => typeof x==='number' && Number.isFinite(x) && x>=0;
  const str = x => typeof x==='string';
  return obj(d) && d.versao===1 && d.aplicativo==='Help Orçamentos' && obj(d.config)
    && ['empresaNome','empresaCnpj','meuNome','meuTelefone'].every(k=>str(d.config[k]))
    && Array.isArray(d.orcamentos) && new Set(d.orcamentos.map(o=>o&&o.id)).size===d.orcamentos.length
    && d.orcamentos.every(o=>obj(o)&&str(o.id)&&obj(o.dadosCliente)
      && Object.values(o.dadosCliente).every(str)&&num(o.total)&&str(o.dataAtualizacao)&&str(o.dataCriacao)
      && Array.isArray(o.itens)&&o.itens.every(i=>obj(i)&&str(i.nome)&&str(i.categoria)&&str(i.unidade)
        && num(i.total)&&num(i.quantidade)&&num(i.maoDeObraUnit)));
}
document.getElementById('pro-import').addEventListener('change',async e=>{
  const arquivo=e.target.files[0]; e.target.value='';
  if(!arquivo)return;
  if(LS_ORCAMENTOS_KEY.includes(':')){alert('Restauração de backup indisponível durante o teste de sincronização.');return;}
  try {
    if(arquivo.size>10*1024*1024)throw Error('Arquivo muito grande.');
    const d=JSON.parse(await arquivo.text());
    if(!validarBackupPro(d))throw Error('Formato de backup inválido.');
    if(!confirm('Restaurar '+d.orcamentos.length+' orçamentos? Isso substituirá os dados locais. Exporte um backup atual antes de continuar.'))return;
    const anterior=[localStorage.getItem(LS_CONFIG_KEY),localStorage.getItem(LS_ORCAMENTOS_KEY)];
    try {
      localStorage.setItem(LS_CONFIG_KEY,JSON.stringify(d.config));
      localStorage.setItem(LS_ORCAMENTOS_KEY,JSON.stringify(d.orcamentos));
    } catch(err) {
      [LS_CONFIG_KEY,LS_ORCAMENTOS_KEY].forEach((k,i)=>{if(anterior[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,anterior[i]);});
      throw err;
    }
    location.reload();
  } catch(err){alert('Não foi possível restaurar: '+err.message);}
});
const painelPro=document.getElementById('tela-splash');
new MutationObserver(atualizarPainelPro).observe(painelPro,{attributes:true,attributeFilter:['class']});
atualizarPainelPro();

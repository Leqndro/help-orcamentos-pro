(function(){
 const el=id=>document.getElementById(id);
 const fields=['nome','empresa','cpf_cnpj','telefone','email','endereco','observacoes'];
 let ctx=null, rows=[], editing=null, picking=false, seq=0, saving=false, insertId=null;
 const say=t=>el('clientes-status').textContent=t;
 window.clientesSession=(client,uid)=>{
   if((ctx?.uid||null)===uid)return;
   ctx=uid?{client,uid}:null;seq++;rows=[];editing=null;picking=false;insertId=null;
   fields.forEach(k=>el('cad-'+k).value='');el('clientes-busca').value='';
   el('clientes-lista').replaceChildren();el('clientes-historico').replaceChildren();el('clientes-form').hidden=true;say('');
 };
 function render(){
   const list=el('clientes-lista');list.replaceChildren();
   const q=el('clientes-busca').value.trim().toLocaleLowerCase('pt-BR');
   for(const row of rows.filter(r=>fields.some(k=>String(r[k]||'').toLocaleLowerCase('pt-BR').includes(q)))){
     const b=document.createElement('button');b.type='button';b.className='btn btn-secundario btn-bloco';
     b.textContent=row.nome+(row.telefone?' — '+row.telefone:'');
     b.onclick=()=>{if(picking){dadosCliente.clienteId=row.id;for(const [a,k] of Object.entries({nome:'nome',empresa:'empresa',telefone:'telefone',endereco:'endereco',obs:'observacoes'}))el('cliente-'+a).value=row[k]||'';irPara('tela-cliente');}else form(row);};
     list.append(b);
   }
 }
 async function load(){
   const c=ctx,n=++seq;if(!c)return;
   say('Consultando clientes...');
   try{
     let all=[],start=0;
     while(true){
       const {data,error}=await c.client.from('clientes').select('*').eq('usuario_id',c.uid).order('nome').order('id').range(start,start+499);
       if(error)throw error;all.push(...data);if(data.length<500)break;start+=500;
     }
     if(ctx!==c||seq!==n)return;rows=all;render();say(rows.length+' cliente(s) cadastrado(s).');
   }catch(e){if(ctx===c&&seq===n)say('Não foi possível consultar. Verifique a conexão.');}
 }
 function form(row){
   if(saving)return;
   editing=row?.id||null;insertId=row?null:crypto.randomUUID();fields.forEach(k=>el('cad-'+k).value=row?.[k]||'');
   el('clientes-form').hidden=false;el('cad-nome').focus();
   const history=el('clientes-historico');history.replaceChildren();
   if(row){
     const h=document.createElement('p');h.textContent='Histórico de orçamentos';history.append(h);
     const linked=orcamentosSalvos.filter(o=>o.dadosCliente?.clienteId===row.id);
     if(!linked.length){const p=document.createElement('p');p.textContent='Nenhum orçamento vinculado.';history.append(p);}
     for(const o of linked){const b=document.createElement('button');b.type='button';b.className='btn btn-secundario btn-bloco';b.textContent=formatarDataHora(o.dataAtualizacao)+' — '+o.total.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});b.onclick=()=>abrirDetalheOrcamentoSalvo(o.id);history.append(b);}
   }
 }
 window.abrirClientes=function(selecionar=false){
   if(!ctx){alert('Entre na sua conta para acessar os clientes.');return;}
   picking=selecionar;el('clientes-form').hidden=true;el('clientes-historico').replaceChildren();el('clientes-busca').value='';irPara('tela-clientes');load();if(typeof cloudSync==='function')cloudSync();
 };
 window.voltarClientes=()=>irPara(picking?'tela-cliente':'tela-splash');
 el('clientes-busca').addEventListener('input',render);
 el('cliente-nome').addEventListener('input',()=>{delete dadosCliente.clienteId;});
 el('clientes-novo').onclick=()=>form(null);
 el('clientes-cancelar').onclick=()=>{el('clientes-form').hidden=true;editing=null;};
 el('clientes-form').addEventListener('submit',async e=>{
   e.preventDefault();if(!ctx||saving)return;
   const c=ctx,id=editing,newId=insertId, data=Object.fromEntries(fields.map(k=>[k,el('cad-'+k).value.trim()]));
   if(!data.nome){say('Informe o nome.');return;}
   saving=true;el('clientes-salvar').disabled=true;
   try{
     data.atualizado_em=new Date().toISOString();
     const t=c.client.from('clientes');
     const res=id?await t.update(data).eq('usuario_id',c.uid).eq('id',id).select('id').single():await t.upsert({...data,id:newId,usuario_id:c.uid,criado_em:data.atualizado_em},{onConflict:'id'}).select('id').single();
     if(res.error)throw res.error;
     if(ctx!==c)return;el('clientes-form').hidden=true;editing=null;insertId=null;await load();
   }catch(e){if(ctx===c)say('Não foi possível salvar o cliente. Verifique a conexão e tente novamente.');}
   finally{saving=false;el('clientes-salvar').disabled=false;}
 });
})();
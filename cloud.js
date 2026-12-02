/* Sincronização beta: fila persistente por conta, sem exclusão por ausência. */
(function(){
 let ctx=null, busy=false;
 const status=()=>document.getElementById('cloud-status');
 const say=t=>{if(status())status().textContent=t;};
 const key=u=>'helpOrcPro_queue:'+u;
 const read=u=>JSON.parse(localStorage.getItem(key(u))||'{}');
 const write=(u,q)=>localStorage.setItem(key(u),JSON.stringify(q));
 let baseline=[];
 window.cloudChange=function(){
   if(!ctx)return;
   const u=ctx.uid,q=read(u), current=JSON.parse(JSON.stringify(orcamentosSalvos));
   for(const o of current)if(!baseline.some(b=>b.id===o.id&&JSON.stringify(b)===JSON.stringify(o)))q[o.id]={data:o,stamp:crypto.randomUUID()};
   for(const o of baseline)if(!current.some(b=>b.id===o.id))q[o.id]={data:null,stamp:crypto.randomUUID()};
   write(u,q);baseline=current;sync();
 };
 window.cloudSession=function(client,uid){
   if(ctx?.uid===uid)return;
   ctx=uid?{client,uid}:null;
   baseline=JSON.parse(JSON.stringify(orcamentosSalvos));
   say(uid?'Sincronização pendente':'Modo local');
   if(uid)setTimeout(sync,0);
 };
 async function sync(){
   if(!ctx||busy)return;
   const c=ctx;busy=true;say('Sincronizando...');
   try{
     const q=read(c.uid);
     for(const [id,op] of Object.entries(q)){
       if(ctx!==c)return;
       const table=c.client.from('orcamentos');
       const res=op.data?await table.upsert({usuario_id:c.uid,id_local:id,dados_completos:op.data,total:op.data.total,atualizado_em:new Date().toISOString()},{onConflict:'usuario_id,id_local'}):await table.delete().eq('usuario_id',c.uid).eq('id_local',id);
       if(res.error)throw res.error;
       const latest=read(c.uid);if(latest[id]?.stamp===op.stamp){delete latest[id];write(c.uid,latest);}
     }
     let rows=[],start=0;
     while(true){
       const res=await c.client.from('orcamentos').select('id_local,dados_completos').eq('usuario_id',c.uid).not('id_local','is',null).order('id_local').range(start,start+499);
       if(res.error)throw res.error;
       rows.push(...res.data);if(res.data.length<500)break;start+=500;
     }
     if(ctx!==c)return;
     const pending=read(c.uid);
     const map=new Map(rows.filter(r=>r.dados_completos?.id===r.id_local).map(r=>[r.id_local,r.dados_completos]));
     for(const [id,op] of Object.entries(pending)){if(op.data)map.set(id,op.data);else map.delete(id);}
     // Preserve local records not yet uploaded; migration is explicit.
     for(const o of orcamentosSalvos)if(!map.has(o.id)&&!Object.hasOwn(pending,o.id)&&!baseline.some(b=>b.id===o.id))map.set(o.id,o);
     orcamentosSalvos=[...map.values()];localStorage.setItem(LS_ORCAMENTOS_KEY,JSON.stringify(orcamentosSalvos));baseline=JSON.parse(JSON.stringify(orcamentosSalvos));
     atualizarPainelPro();if(document.getElementById('tela-orcamentos-salvos').classList.contains('ativa'))renderizarListaOrcamentosSalvos();
     say(Object.keys(pending).length?'Alterações pendentes':'Sincronizado com a nuvem');
   }catch(e){console.error('Sincronização',e);if(ctx===c)say('Falha na sincronização. Dados locais preservados.');}
   finally{busy=false;if(ctx&&ctx!==c)setTimeout(sync,0);}
 }
 window.cloudImport=function(){
   if(!ctx){say('Entre na sua conta primeiro.');return;}
   const local=JSON.parse(localStorage.getItem('helpOrcPro_orcamentos_salvos')||'[]');
   if(!local.length){say('Nenhum orçamento local para importar.');return;}
   if(!confirm('Importar '+local.length+' orçamentos locais para esta conta?'))return;
   const ids=new Set(orcamentosSalvos.map(o=>o.id));
   for(const o of local)if(!ids.has(o.id))orcamentosSalvos.push(o);
   persistirOrcamentosSalvos();atualizarPainelPro();
 };
 window.cloudSync=sync;
 window.addEventListener('online',sync);
 setInterval(()=>{if(ctx&&document.getElementById('tela-splash').classList.contains('ativa'))sync();},60000);
})();
'use strict';
const $=i=>document.getElementById(i),W=1920,H=1080,g=$('tela').getContext('2d',{alpha:false});
const JANELA={x:1304,y:136,w:568,h:895,r:66},FADE=400,PEDACO=2000;
let cena='cam',passo=0,antes=null,tFade=0,licao=null,trans=null,vinheta=null,gravacao=null,contando=false,camStream=null,micStream=null,micNo=null;
const img={faixas:[],tinta:[]},som={};let meta={};
const video=Object.assign(document.createElement('video'),{muted:true,playsInline:true}),vin=Object.assign(document.createElement('video'),{muted:true,playsInline:true,preload:'auto',src:'gravador/midia/vinheta.mp4'});
const ac=new AudioContext({sampleRate:48000}),saida=ac.createMediaStreamDestination(),ganho=ac.createGain(),analise=ac.createAnalyser(),efeitos=ac.createGain(),ouvir=ac.createGain();
ganho.connect(analise);ganho.connect(saida);efeitos.connect(saida);efeitos.connect(ouvir);ouvir.gain.value=0;ouvir.connect(ac.destination);
const avisar=t=>{$('aviso').textContent=t||'';$('aviso').style.display=t?'block':'none'};
const carrega=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('Não carregou '+u));i.src=u});
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error('Não carregou '+u);return r.json()});
const n3=n=>String(n).padStart(3,'0');

/* ---------- desenho ---------- */
function cobrir(v,x,y,w,h,zoom=1,desl=0){const vw=v.videoWidth,vh=v.videoHeight;if(!vw)return;const e=Math.max(w/vw,h/vh)*zoom,sw=w/e,sh=h/e,sx=(vw-sw)/2+desl*(vw-sw)/2;g.drawImage(v,sx,(vh-sh)/2,sw,sh,x,y,w,h)}
function fundoSlide(){const q=licao&&licao.img[passo];if(!q)return;const a=antes===null?1:Math.min(1,(performance.now()-tFade)/FADE);
 if(a<1&&licao.img[antes])g.drawImage(licao.img[antes],0,0,W,H);g.globalAlpha=a;g.drawImage(q,0,0,W,H);g.globalAlpha=1;if(a>=1)antes=null}
function desenhar(){
 g.fillStyle='#10182a';g.fillRect(0,0,W,H);
 if(vinheta&&vinheta.ativa)g.drawImage(vin,0,0,W,H);
 else if(cena==='cam')cobrir(video,0,0,W,H);
 else{fundoSlide();if(cena==='lado'){const j=JANELA;g.save();g.beginPath();g.roundRect(j.x,j.y,j.w,j.h,j.r);g.clip();g.fillStyle='#25324a';g.fillRect(j.x,j.y,j.w,j.h);cobrir(video,j.x,j.y,j.w,j.h,+$('zoom').value,+$('desl').value);g.restore()}}
 if(trans){const i=Math.floor((performance.now()-trans.t0)*30/1000);if(i>=trans.corte&&!trans.feito){trans.feito=true;trans.trocar()}
  if(i>=trans.imgs.length)trans=null;else g.drawImage(trans.imgs[i],0,0,W,H)}
 if(gravacao&&gravacao.r.state==='recording'){const t=performance.now();gravacao.ms+=t-gravacao.u;gravacao.u=t;const s=Math.floor(gravacao.ms/1000);$('tempo').textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
}
// relógio num worker: não desacelera quando a aba fica atrás de outra janela
const rel=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/30)'])));
let quadro=0;rel.onmessage=()=>{desenhar();if(++quadro%3===0)medir()};
const buf=new Float32Array(2048);let silencio=0;
function medir(){analise.getFloatTimeDomainData(buf);let p=0;for(const v of buf)p=Math.max(p,Math.abs(v));const db=20*Math.log10(p||1e-6);$('vu').style.width=Math.max(0,Math.min(100,(db+60)/60*100))+'%';$('vu').style.background=p>.97?'#cc0a0a':'';
 if(micStream){$('vutxt').textContent=p>.97?'Muito alto: abaixe o volume.':db<-50?'Fale para testar o som.':'Som chegando.';silencio=db<-60?silencio+1:0;if(silencio===80&&gravacao&&gravacao.r.state==='recording')avisar('O microfone está sem som há alguns segundos. Confira a entrada escolhida.')}}

/* ---------- cenas, slides ---------- */
function tocar(n){const s=ac.createBufferSource();s.buffer=som[n];s.connect(efeitos);s.start();return s}
function transitar(trocar){if(trans)return false;const n=$('trans').value;trans={t0:performance.now(),imgs:img[n],corte:meta[n].corte,trocar};tocar(n);return true}
function irCena(c){if(c===cena||vinheta)return;if(transitar(()=>{cena=c;marcar()}))marcar(c)}
function marcar(c=cena){document.querySelectorAll('[data-cena]').forEach(b=>b.classList.toggle('on',b.dataset.cena===c))}
function ir(d){if(!licao||vinheta)return;const n=passo+d;if(n<0||n>=licao.quadros)return;antes=passo;passo=n;tFade=performance.now();painel()}
function painel(){let k=licao.slides.findIndex(s=>s.quadros.includes(passo));$('pos').textContent=`Slide ${k+1} de ${licao.slides.length}`;$('notas').textContent=licao.slides[k].notas||'Sem anotações neste slide.';$('prox').src=(licao.img[passo+1]||licao.img[passo]).src}
async function abrirLicao(id){$('estado').textContent='Carregando a lição…';const l=await json(`gravador/licoes/${id}/licao.json`);l.id=id;l.img=await Promise.all(Array.from({length:l.quadros},(_,i)=>carrega(`gravador/licoes/${id}/${n3(i)}.webp`)));licao=l;passo=0;antes=null;painel();$('estado').textContent='Pronto'}

/* ---------- câmera e microfone ---------- */
const parar=s=>s&&s.getTracks().forEach(t=>{t.onended=null;t.stop()});
async function ligarCam(id){const n=await navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}});parar(camStream);camStream=n;video.srcObject=n;await video.play();n.getVideoTracks()[0].onended=()=>{$('cam').disabled=false;avisar('A câmera foi desconectada. A gravação continua: escolha outra câmera na lista.')}}
async function ligarMic(id){const n=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:false,autoGainControl:false,noiseSuppression:$('ruido').checked,sampleRate:48000}});if(micNo)micNo.disconnect();parar(micStream);micStream=n;micNo=ac.createMediaStreamSource(n);micNo.connect(ganho);silencio=0;n.getAudioTracks()[0].onended=()=>{$('mic').disabled=false;avisar('O microfone foi desconectado. A gravação continua sem voz: escolha outro microfone na lista.')}}
async function listar(){const d=await navigator.mediaDevices.enumerateDevices();for(const [s,k,st] of [['cam','videoinput',camStream],['mic','audioinput',micStream]]){const a=st&&st.getTracks()[0].getSettings().deviceId;$(s).replaceChildren(...d.filter(x=>x.kind===k).map((x,i)=>new Option(x.label||`${k==='videoinput'?'Câmera':'Microfone'} ${i+1}`,x.deviceId,false,x.deviceId===a)))}}
/* trava das fontes: escolhe antes de gravar; só libera no meio se a câmera ou o microfone cair */
const tentar=async f=>{try{await f();await listar();avisar('')}catch(e){avisar(e.name==='NotAllowedError'?'O navegador bloqueou o acesso. Clique no cadeado ao lado do endereço e permita câmera e microfone.':e.name==='NotReadableError'?'Essa câmera ou microfone está em uso por outro programa (Meet, OBS, Zoom). Feche e tente de novo.':'Não deu para ligar: '+e.message)}};
async function ligar(){await ac.resume();await tentar(async()=>{await ligarCam(localStorage.gravCam);await ligarMic(localStorage.gravMic)});if(!camStream||!micStream){delete localStorage.gravCam;delete localStorage.gravMic}}
navigator.mediaDevices.addEventListener('devicechange',listar);

/* ---------- gravação: cada pedaço vai para o disco assim que fica pronto ---------- */
const db=new Promise((ok,no)=>{const r=indexedDB.open('gravador-fisk',1);r.onupgradeneeded=()=>{r.result.createObjectStore('grav',{keyPath:'id'});r.result.createObjectStore('ped',{keyPath:['id','n']})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction(s,m,{durability:'strict'}),r=f(t);t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
const faixa=id=>IDBKeyRange.bound([id,0],[id,1e9]);
const TIPO=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4D0028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
let trava=null;
async function iniciar(){
 if(contando||gravacao||!licao)return;if(!camStream||!micStream){avisar('Ligue a câmera e o microfone antes de gravar.');return}
 const e=await navigator.storage.estimate();if(e.quota-e.usage<1.5e9){avisar('Há pouco espaço livre neste computador. Libere pelo menos 2 GB antes de gravar.');return}
 contando=true;await ac.resume();navigator.storage.persist&&navigator.storage.persist();
 try{trava=await navigator.wakeLock.request('screen')}catch(_){}
 for(const n of [3,2,1]){$('conta').textContent=n;$('conta').style.display='grid';await new Promise(r=>setTimeout(r,800))}$('conta').style.display='none';contando=false;
 const id=Date.now(),reg={id,nome:licao.titulo,tipo:TIPO,ms:0,completa:false};await tx(['grav'],'readwrite',t=>t.objectStore('grav').put(reg));
 const s=new MediaStream([...$('tela').captureStream(30).getVideoTracks(),...saida.stream.getAudioTracks()]);
 const r=new MediaRecorder(s,{mimeType:TIPO,videoBitsPerSecond:6e6,audioBitsPerSecond:192e3,videoKeyFrameIntervalDuration:PEDACO});let n=0,fila=Promise.resolve();
 gravacao={id,r,ms:0,u:performance.now(),reg};const G=gravacao;
 r.ondataavailable=v=>{if(!v.data.size)return;const k=n++;reg.ms=G.ms;fila=fila.then(()=>tx(['ped','grav'],'readwrite',t=>{t.objectStore('ped').put({id,n:k,b:v.data});t.objectStore('grav').put(reg)})).catch(x=>avisar('Não consegui salvar no disco: '+(x&&x.message)+'. Pare e libere espaço.'))};
 r.onerror=x=>avisar('A gravação parou por um erro: '+(x.error&&x.error.message)+'. O que já foi gravado está salvo.');
 r.onstop=async()=>{await fila;reg.completa=true;reg.ms=G.ms;await tx(['grav'],'readwrite',t=>t.objectStore('grav').put(reg));gravacao=null;vinheta=null;trava&&trava.release();botoes();await mostrar();if(G.baixar!==false)baixar(id)};
 r.start(PEDACO);botoes();
}
function pausar(){if(!gravacao||vinheta)return;const r=gravacao.r;if(r.state==='recording')r.pause();else if(r.state==='paused'){gravacao.u=performance.now();r.resume()}botoes()}
const terminar=()=>{if(gravacao&&gravacao.r.state!=='inactive')gravacao.r.stop()};
async function encerrar(){if(!gravacao||vinheta||trans)return;if(gravacao.r.state==='paused')pausar();vin.currentTime=0;vinheta={ativa:false};botoes();
 transitar(()=>{vinheta.ativa=true;cena='cam';passo=0;antes=null;marcar();painel();tocar('vinheta');vin.play();vin.onended=()=>setTimeout(terminar,250)})}
function botoes(){const r=gravacao&&gravacao.r.state;$('palco').classList.toggle('rec',r==='recording');$('rec').innerHTML=(r==='recording'?'❚❚ Pausar':r==='paused'?'● Continuar':'● Gravar')+'<kbd>R</kbd>';$('fim').disabled=!r||!!vinheta;$('para').disabled=!r;$('licao').disabled=!!r;$('cam').disabled=$('mic').disabled=$('liga').disabled=$('ruido').disabled=!!r;$('estado').textContent=r==='recording'?'Gravando':r==='paused'?'Pausado':'Pronto'}
async function arquivo(id){const reg=await tx(['grav'],'readonly',t=>t.objectStore('grav').get(id)),p=await tx(['ped'],'readonly',t=>t.objectStore('ped').getAll(faixa(id)));return{reg,blob:new Blob(p.map(x=>x.b),{type:reg.tipo.split(';')[0]})}}
async function baixar(id){const{reg,blob}=await arquivo(id),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=reg.nome+(reg.completa?'':' (interrompida)')+(reg.tipo.includes('mp4')?'.mp4':'.webm');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
/* ---------- enviar para o Drive: pedaços de 8 MB direto à pasta, pela sessão aberta no servidor (Gravador.js) ---------- */
const envios={};
function pedacoDrive(url,blob,ini,andar){return new Promise((ok,no)=>{const fim=Math.min(ini+8388608,blob.size)-1,x=new XMLHttpRequest();x.open('PUT',url);x.setRequestHeader('Content-Range',`bytes ${ini}-${fim}/${blob.size}`);x.upload.onprogress=e=>e.lengthComputable&&andar((ini+e.loaded)/blob.size);
 x.onload=()=>x.status===308?ok({prox:fim+1}):x.status===200||x.status===201?ok({id:JSON.parse(x.responseText).id}):no(Object.assign(Error('O Drive recusou o envio ('+x.status+').'),{fatal:x.status<500}));x.onerror=()=>no(Error('A internet caiu no meio do envio.'));x.send(blob.slice(ini,fim+1))})}
async function enviar(id){if(envios[id])return;const t=(fiskSessao()||{}).token;if(!t){avisar('Para enviar ao Drive, entre primeiro no Portal do Professor.');return}
 envios[id]='0%';mostrar();try{const{reg,blob}=await arquivo(id),tipo=reg.tipo.split(';')[0];
 const r=await fetch(FISK_HUB_EP,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'gravadorInicia',token:t,nome:reg.nome+(reg.completa?'':' INTERROMPIDA'),tamanho:blob.size,tipo,origem:location.origin})}).then(x=>x.json());if(!r.ok)throw Error(r.error||'O servidor não abriu o envio.');
 let ini=0,falhas=0,drive='';while(!drive){try{const x=await pedacoDrive(r.url,blob,ini,p=>{envios[id]=Math.round(p*100)+'%';const e=document.querySelector(`[data-envio="${id}"]`);if(e)e.textContent='Enviando '+envios[id]});falhas=0;if(x.id)drive=x.id;else ini=x.prox}catch(e){if(e.fatal||++falhas>5)throw e;await new Promise(z=>setTimeout(z,2000*falhas))}}
 reg.drive=drive;await tx(['grav'],'readwrite',z=>z.objectStore('grav').put(reg));avisar('')}catch(e){avisar('O vídeo não foi enviado: '+e.message+' Ele continua salvo aqui, é só tentar de novo.')}
 delete envios[id];mostrar()}
async function apagar(id,nome){if(!confirm(`Apagar "${nome}" deste gravador? Confira antes se ele já está no Drive ou na pasta Downloads.`))return;await tx(['grav','ped'],'readwrite',t=>{t.objectStore('grav').delete(id);t.objectStore('ped').delete(faixa(id))});mostrar()}
async function mostrar(){const e=await navigator.storage.estimate();$('espaco').textContent=`Espaço disponível para gravar: ${Math.floor((e.quota-e.usage)/1e9)} GB`;
 const l=(await tx(['grav'],'readonly',t=>t.objectStore('grav').getAll())).filter(x=>!gravacao||x.id!==gravacao.id).reverse();
 $('lista').replaceChildren(...l.map(x=>{const d=document.createElement('div');d.className='item';const s=Math.round(x.ms/1000);d.append(`${x.nome} · ${new Date(x.id).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · ${s/60|0}min${String(s%60).padStart(2,'0')}`);if(!x.completa){const b=document.createElement('b');b.textContent=' Interrompida, recuperada até aqui.';d.append(b)}if(x.drive){const b=document.createElement('b');b.textContent=' ✓ Está no Drive.';d.append(b)}d.append(document.createElement('br'));
 if(!x.drive){const b=document.createElement('button');b.dataset.envio=x.id;b.textContent=envios[x.id]?'Enviando '+envios[x.id]:'Enviar para o Drive';b.disabled=!!envios[x.id];b.className='on';b.onclick=()=>enviar(x.id);d.append(b)}for(const [t,f] of [['Baixar',()=>baixar(x.id)],['Apagar',()=>apagar(x.id,x.nome)]]){const b=document.createElement('button');b.textContent=t;b.onclick=f;d.append(b)}return d}))}

/* ---------- comandos ---------- */
document.querySelectorAll('[data-cena]').forEach(b=>b.onclick=()=>irCena(b.dataset.cena));
$('vai').onclick=()=>ir(1);$('volta').onclick=()=>ir(-1);$('rec').onclick=()=>gravacao?pausar():iniciar();$('fim').onclick=encerrar;$('para').onclick=terminar;$('liga').onclick=ligar;
$('cam').onchange=e=>tentar(async()=>{await ligarCam(e.target.value);localStorage.gravCam=e.target.value});$('mic').onchange=e=>tentar(async()=>{await ligarMic(e.target.value);localStorage.gravMic=e.target.value});
$('ruido').onchange=()=>micStream&&tentar(()=>ligarMic($('mic').value));$('ganho').oninput=e=>ganho.gain.value=+e.target.value;$('ouvir').onchange=e=>ouvir.gain.value=e.target.checked?1:0;$('licao').onchange=e=>abrirLicao(e.target.value).catch(x=>avisar(x.message));
document.addEventListener('change',e=>e.target.blur());document.addEventListener('click',e=>{const b=e.target.closest('button');b&&b.blur()});
document.addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||/SELECT|INPUT/.test(e.target.tagName))return;const f={'1':()=>irCena('cam'),'2':()=>irCena('lado'),'3':()=>irCena('slide'),' ':()=>ir(1),ArrowRight:()=>ir(1),PageDown:()=>ir(1),ArrowLeft:()=>ir(-1),PageUp:()=>ir(-1),r:()=>$('rec').click(),f:encerrar}[e.key.length===1?e.key.toLowerCase():e.key];if(f){e.preventDefault();f()}});
addEventListener('beforeunload',e=>{if(gravacao||Object.keys(envios).length)e.preventDefault()});
(async()=>{try{meta=await json('gravador/midia/transicoes.json');await Promise.all([...Object.keys(meta).map(async n=>{img[n]=await Promise.all(Array.from({length:meta[n].quadros},(_,i)=>carrega(`gravador/midia/${n}/${n3(i)}.webp`)))}),...['faixas','tinta','vinheta'].map(async n=>{som[n]=await ac.decodeAudioData(await(await fetch(`gravador/midia/${n}.m4a`)).arrayBuffer())})]);
 const ind=await json('gravador/licoes/indice.json');$('licao').replaceChildren(...ind.map(l=>new Option(`${l.curso} · ${l.nome}`,l.id)));await abrirLicao(ind[0].id);marcar();await mostrar()}catch(e){avisar('Não carregou tudo: '+e.message)}})();

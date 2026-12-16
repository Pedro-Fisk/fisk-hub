'use strict';
const $=i=>document.getElementById(i),W=1920,H=1080,g=$('tela').getContext('2d',{alpha:false});
const JANELA={x:1304,y:136,w:568,h:895,r:66},FADE=400,PEDACO=1000;
let cena='cam',passo=0,antes=null,tFade=0,licao=null,trans=null,vinheta=null,gravacao=null,contando=false,camStream=null,micStream=null,micNo=null;
const img={faixas:[],tinta:[]},som={};let meta={};
const video=Object.assign(document.createElement('video'),{muted:true,playsInline:true}),vin=Object.assign(document.createElement('video'),{muted:true,playsInline:true,preload:'auto',src:'gravador/midia/vinheta.mp4'});
const ac=new AudioContext({sampleRate:48000}),saida=ac.createMediaStreamDestination(),ganho=ac.createGain(),analise=ac.createAnalyser(),efeitos=ac.createGain(),ouvir=ac.createGain();
ganho.connect(analise);ganho.connect(saida);efeitos.connect(saida);efeitos.connect(ouvir);ouvir.gain.value=0;ouvir.connect(ac.destination);
const avisar=t=>{$('aviso').textContent=t||'';$('aviso').style.display=t?'block':'none'};
const carrega=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('Não carregou '+u));i.src=u});
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error('Não carregou '+u);return r.json()});
const n3=n=>String(n).padStart(3,'0');

/* ---------- cursor e riscos: uma camada por cima do slide, que entra no vídeo e nunca muda o slide ---------- */
let modo='cursor',cor='vermelho',ponteiro=null,traco=null,riscos=[];const CORES={vermelho:{c:'#e01818',l:9,a:1},azul:{c:'#1664e0',l:9,a:1},marca:{c:'#ffd400',l:46,a:.42}},DURA=2500,SOME=600;
const slideDe=n=>licao?licao.slides.findIndex(s=>s.quadros.includes(n)):-1,comSlide=()=>cena!=='cam'&&!vinheta&&!revisao;
function pontoDe(e){const b=$('tela').getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}}
/* um traço quase reto vira linha reta: sublinhado bonito mesmo com o mouse tremendo */
function endireitar(p){const a=p[0],z=p[p.length-1],dx=z.x-a.x,dy=z.y-a.y,c=Math.hypot(dx,dy);if(c<70||Math.abs(dy)>Math.abs(dx)*.22)return p;const torto=Math.max(...p.map(q=>Math.abs((q.x-a.x)*dy-(q.y-a.y)*dx)/c));if(torto>Math.max(16,c*.06))return p;const y=(a.y+z.y)/2;return[{x:a.x,y},{x:z.x,y}]}
function pintarRisco(r,alfa){const k=CORES[r.cor],p=r.p;if(!p.length||alfa<=0)return;g.save();g.globalAlpha=k.a*alfa;if(r.cor==='marca')g.globalCompositeOperation='multiply';g.strokeStyle=k.c;g.lineWidth=k.l;g.lineCap=r.cor==='marca'?'butt':'round';g.lineJoin='round';g.beginPath();g.moveTo(p[0].x,p[0].y);
 if(p.length<3)g.lineTo(p[p.length-1].x+(p.length<2?.1:0),p[p.length-1].y);else{for(let i=1;i<p.length-1;i++)g.quadraticCurveTo(p[i].x,p[i].y,(p[i].x+p[i+1].x)/2,(p[i].y+p[i+1].y)/2);g.lineTo(p[p.length-1].x,p[p.length-1].y)}g.stroke();g.restore()}
function pintarRiscos(){const a=performance.now();riscos=riscos.filter(r=>!r.fim||a<r.fim);for(const r of riscos)pintarRisco(r,r.fim?Math.min(1,(r.fim-a)/SOME):1);if(traco)pintarRisco(traco,1)}
function pintarPonteiro(){if(!ponteiro||modo==='nada'||!comSlide())return;const{x,y}=ponteiro;g.save();
 if(modo==='cursor'){g.fillStyle='rgba(255,212,0,.38)';g.beginPath();g.arc(x,y,40,0,7);g.fill();g.translate(x,y);g.scale(2.1,2.1);g.shadowColor='#0007';g.shadowBlur=6;g.beginPath();for(const[i,[a,b]]of[[0,0],[0,20],[4.7,15.6],[8,23],[11.4,21.5],[8.2,14.3],[14.6,14.3]].entries())i?g.lineTo(a,b):g.moveTo(a,b);g.closePath();g.fillStyle='#111';g.fill();g.shadowBlur=0;g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke()}
 else{g.fillStyle=CORES[cor].c;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(x,y,11,0,7);g.fill();g.stroke()}g.restore()}
function apagarRiscos(){const f=performance.now()+300;let m=false;for(const r of riscos)if(!r.fim){r.fim=f;m=true}traco=null;if(m)anotar()}
function escolher(m,c){if(m)modo=m;if(c){cor=c;if(modo==='cursor'||modo==='nada')modo='some'}document.querySelectorAll('[data-modo]').forEach(b=>b.classList.toggle('on',b.dataset.modo===modo));document.querySelectorAll('[data-cor]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cor===cor));$('tela').style.cursor=modo==='nada'?'default':'none'}
{const c=$('tela');c.style.touchAction='none';c.addEventListener('pointermove',e=>{ponteiro=pontoDe(e);if(traco)for(const q of(e.getCoalescedEvents?e.getCoalescedEvents():[e]))traco.p.push(pontoDe(q))});c.addEventListener('pointerleave',()=>{if(!traco)ponteiro=null});
 c.addEventListener('pointerdown',e=>{if(e.button||!comSlide()||(modo!=='some'&&modo!=='fica'))return;c.setPointerCapture(e.pointerId);traco={cor,p:[pontoDe(e)],fim:0,fixo:modo==='fica'}});
 const solta=()=>{if(!traco)return;const r=traco;traco=null;if(r.p.length<2)return;r.p=endireitar(r.p);if(!r.fixo)r.fim=performance.now()+DURA+SOME;riscos.push(r);if(r.fixo)anotar()};c.addEventListener('pointerup',solta);c.addEventListener('pointercancel',solta)}

/* ---------- plano de fundo ---------- */
function daCamera(){try{return Fundo.quadro(video)}catch(e){Fundo.usar('');$('fundo').value='';avisar('O plano de fundo parou e a câmera voltou ao normal: '+e.message);return video}}
/* banco à parte, para não mexer no banco onde ficam as gravações */
const meuFundo=(()=>{const abre=()=>new Promise((ok,no)=>{const r=indexedDB.open('gravador-fisk-fundo',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),faz=async(m,f)=>{const b=await abre();try{return await new Promise((ok,no)=>{const x=b.transaction('img',m),q=f(x.objectStore('img'));x.oncomplete=()=>ok(q.result);x.onerror=x.onabort=()=>no(x.error)})}finally{b.close()}};return{ler:()=>faz('readonly',o=>o.get('fundo')),por:b=>faz('readwrite',o=>o.put(b,'fundo'))}})();
async function trocarFundo(v){const s=$('fundo'),dica=$('fundoTxt');try{if(v==='nova'){$('arqFundo').click();s.value=Fundo.tipo;return}
  let i=null;if(v&&v!=='desfoque'){if(v==='minha'){const b=await meuFundo.ler();if(!b)throw Error('escolha a sua imagem de novo');i=await createImageBitmap(b)}else i=await carrega(`gravador/fundo/${v}.webp`)}
  if(v)dica.textContent='Preparando o plano de fundo. Na primeira vez pode levar alguns segundos…';s.disabled=true;await Fundo.usar(v,i);s.value=v;localStorage.gravFundo=v;lentos=0;dica.textContent=v?'Confira o contorno na imagem antes de gravar. Luz de frente ajuda.':''}
 catch(e){Fundo.usar('');s.value='';dica.textContent='';avisar('Não deu para usar o plano de fundo: '+e.message)}finally{s.disabled=!!gravacao}}
/* se o computador não dá conta: primeiro recorta um quadro sim, outro não; se ainda engasgar, volta para a câmera normal */
let lentos=0,tq=performance.now(),cq=0;
function ritmo(){cq++;const a=performance.now();if(a-tq<1000)return;const fps=cq*1000/(a-tq);tq=a;cq=0;if(!Fundo.ligado||document.hidden){lentos=0;return}lentos=fps<24?lentos+1:0;if(lentos<3)return;lentos=0;if(Fundo.cada===1){Fundo.cada=2;return}Fundo.usar('');$('fundo').value='';avisar('Este computador não está dando conta do plano de fundo. A câmera voltou ao normal para o vídeo não engasgar.')}

/* ---------- desenho ---------- */
function cobrir(v,x,y,w,h,zoom=1,desl=0){const vw=v.videoWidth||v.width,vh=v.videoHeight||v.height;if(!vw)return;const e=Math.max(w/vw,h/vh)*zoom,sw=w/e,sh=h/e,sx=(vw-sw)/2+desl*(vw-sw)/2;g.drawImage(v,sx,(vh-sh)/2,sw,sh,x,y,w,h)}
function fundoSlide(){const q=licao&&licao.img[passo];if(!q)return;const a=antes===null?1:Math.min(1,(performance.now()-tFade)/FADE);
 if(a<1&&licao.img[antes])g.drawImage(licao.img[antes],0,0,W,H);g.globalAlpha=a;g.drawImage(q,0,0,W,H);g.globalAlpha=1;if(a>=1)antes=null}
function desenhar(){
 g.fillStyle='#10182a';g.fillRect(0,0,W,H);
 if(vinheta&&vinheta.ativa)g.drawImage(vin,0,0,W,H);
 else if(cena==='cam')cobrir(daCamera(),0,0,W,H);
 else{fundoSlide();pintarRiscos();if(cena==='lado'){const j=JANELA;g.save();g.beginPath();g.roundRect(j.x,j.y,j.w,j.h,j.r);g.clip();g.fillStyle='#25324a';g.fillRect(j.x,j.y,j.w,j.h);cobrir(daCamera(),j.x,j.y,j.w,j.h,+$('zoom').value,+$('desl').value);g.restore()}pintarPonteiro()}
 if(trans){const i=Math.floor((performance.now()-trans.t0)*30/1000);if(i>=trans.corte&&!trans.feito){trans.feito=true;trans.trocar()}
  if(i>=trans.imgs.length)trans=null;else g.drawImage(trans.imgs[i],0,0,W,H)}
 if(gravando()){const t=performance.now();gravacao.ms+=t-gravacao.u;gravacao.u=t;const s=Math.floor(gravacao.ms/1000);$('tempo').textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
}
// relógio num worker: não desacelera quando a aba fica atrás de outra janela
const rel=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/30)'])));
let quadro=0;rel.onmessage=()=>{desenhar();ritmo();if(++quadro%3===0)medir()};
const buf=new Float32Array(2048);let silencio=0;
function medir(){analise.getFloatTimeDomainData(buf);let p=0;for(const v of buf)p=Math.max(p,Math.abs(v));const db=20*Math.log10(p||1e-6);$('vu').style.width=Math.max(0,Math.min(100,(db+60)/60*100))+'%';$('vu').style.background=p>.97?'#cc0a0a':'';
 if(micStream){$('vutxt').textContent=p>.97?'Muito alto: abaixe o volume.':db<-50?'Fale para testar o som.':'Som chegando.';silencio=db<-60?silencio+1:0;if(silencio===80&&gravando())avisar('O microfone está sem som há alguns segundos. Confira a entrada escolhida.')}}

/* ---------- cenas, slides ---------- */
function tocar(n){const s=ac.createBufferSource();s.buffer=som[n];s.connect(efeitos);s.start();return s}
function transitar(trocar){if(trans)return false;const n=$('trans').value;trans={t0:performance.now(),imgs:img[n],corte:meta[n].corte,trocar};tocar(n);return true}
function irCena(c){if(c===cena||vinheta||revisao)return;if(transitar(()=>{cena=c;marcar();anotar()}))marcar(c)}
function marcar(c=cena){document.querySelectorAll('[data-cena]').forEach(b=>b.classList.toggle('on',b.dataset.cena===c))}
function ir(d){if(!licao||vinheta||revisao)return;const n=passo+d;if(n<0||n>=licao.quadros)return;if(slideDe(n)!==slideDe(passo))apagarRiscos();antes=passo;passo=n;tFade=performance.now();painel();anotar()}
function painel(){let k=licao.slides.findIndex(s=>s.quadros.includes(passo));$('pos').textContent=`Slide ${k+1} de ${licao.slides.length}`;$('notas').textContent=licao.slides[k].notas||'Sem anotações neste slide.';$('prox').src=(licao.img[passo+1]||licao.img[passo]).src}
async function abrirLicao(id){$('estado').textContent='Carregando a lição…';const l=await json(`gravador/licoes/${id}/licao.json`);l.id=id;l.img=await Promise.all(Array.from({length:l.quadros},(_,i)=>carrega(`gravador/licoes/${id}/${n3(i)}.webp`)));licao=l;passo=0;riscos=[];antes=null;painel();$('estado').textContent='Pronto'}

/* ---------- câmera e microfone ---------- */
const parar=s=>s&&s.getTracks().forEach(t=>{t.onended=null;t.stop()});
async function ligarCam(id){const n=await navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}});parar(camStream);camStream=n;video.srcObject=n;await video.play();n.getVideoTracks()[0].onended=()=>{$('cam').disabled=false;avisar('A câmera foi desconectada. A gravação continua: escolha outra câmera na lista.')}}
async function ligarMic(id){const n=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:false,autoGainControl:false,noiseSuppression:$('ruido').checked,sampleRate:48000}});if(micNo)micNo.disconnect();parar(micStream);micStream=n;micNo=ac.createMediaStreamSource(n);micNo.connect(ganho);silencio=0;n.getAudioTracks()[0].onended=()=>{$('mic').disabled=false;avisar('O microfone foi desconectado. A gravação continua sem voz: escolha outro microfone na lista.')}}
async function listar(){const d=await navigator.mediaDevices.enumerateDevices();for(const [s,k,st] of [['cam','videoinput',camStream],['mic','audioinput',micStream]]){const a=st&&st.getTracks()[0].getSettings().deviceId;$(s).replaceChildren(...d.filter(x=>x.kind===k).map((x,i)=>new Option(x.label||`${k==='videoinput'?'Câmera':'Microfone'} ${i+1}`,x.deviceId,false,x.deviceId===a)))}}
/* trava das fontes: escolhe antes de gravar; só libera no meio se a câmera ou o microfone cair */
const tentar=async f=>{try{await f();await listar();avisar('')}catch(e){avisar(e.name==='NotAllowedError'?'O navegador bloqueou o acesso. Clique no cadeado ao lado do endereço e permita câmera e microfone.':e.name==='NotReadableError'?'Essa câmera ou microfone está em uso por outro programa (Meet, OBS, Zoom). Feche e tente de novo.':'Não deu para ligar: '+e.message)}};
async function ligar(){const primeira=!camStream;await ac.resume();await tentar(async()=>{await ligarCam(localStorage.gravCam);await ligarMic(localStorage.gravMic)});if(!camStream||!micStream){delete localStorage.gravCam;delete localStorage.gravMic}if(primeira&&camStream&&localStorage.gravFundo&&!Fundo.tipo)await trocarFundo(localStorage.gravFundo)}
navigator.mediaDevices.addEventListener('devicechange',listar);

/* ---------- gravação: cada pedaço vai para o disco assim que fica pronto ---------- */
const db=new Promise((ok,no)=>{const r=indexedDB.open('gravador-fisk',1);r.onupgradeneeded=()=>{r.result.createObjectStore('grav',{keyPath:'id'});r.result.createObjectStore('ped',{keyPath:['id','n']})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction(s,m,{durability:'strict'}),r=f(t);t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
const faixa=id=>IDBKeyRange.bound([id,0],[id,1e9]);
const TIPO=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4D0028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
let trava=null,revisao=null;
const gravando=()=>!!gravacao&&!!gravacao.r&&gravacao.r.state==='recording',anotar=()=>{if(gravacao)gravacao.ev.push({t:gravacao.ms,cena,passo,riscos:riscos.filter(r=>!r.fim)})};
const salvarReg=reg=>tx(['grav'],'readwrite',t=>t.objectStore('grav').put(reg));
async function contagem(){for(const n of [3,2,1]){$('conta').textContent=n;$('conta').style.display='grid';await new Promise(r=>setTimeout(r,800))}$('conta').style.display='none'}
async function iniciar(){
 if(contando||gravacao||!licao)return;if(!camStream||!micStream){avisar('Ligue a câmera e o microfone antes de gravar.');return}
 const e=await navigator.storage.estimate();if(e.quota-e.usage<1.5e9){avisar('Há pouco espaço livre neste computador. Libere pelo menos 2 GB antes de gravar.');return}
 contando=true;await ac.resume();navigator.storage.persist&&navigator.storage.persist();
 try{trava=await navigator.wakeLock.request('screen')}catch(_){}
 await contagem();contando=false;
 const id=Date.now(),reg={id,nome:licao.titulo,tipo:TIPO,ms:0,completa:false,segs:[]};await salvarReg(reg);
 gravacao={id,r:null,ms:0,u:0,n:0,s:0,reg,ev:[{t:0,cena,passo,riscos:riscos.filter(r=>!r.fim)}],antes:[],fila:Promise.resolve(),fluxo:new MediaStream([...$('tela').captureStream(30).getVideoTracks(),...saida.stream.getAudioTracks()])};
 $('onde').hidden=true;novoTrecho();
}
/* cada recomeço é um trecho: um gravador novo, com os pedaços marcados pelo número do trecho */
function novoTrecho(){const G=gravacao,reg=G.reg,s=G.s++;reg.segs.push({s,manter:null});
 const r=G.r=new MediaRecorder(G.fluxo,{mimeType:TIPO,videoBitsPerSecond:6e6,audioBitsPerSecond:192e3,videoKeyFrameIntervalDuration:PEDACO});G.u=performance.now();
 r.ondataavailable=v=>{if(!v.data.size)return;const k=G.n++;reg.ms=G.ms;G.fila=G.fila.then(()=>tx(['ped','grav'],'readwrite',t=>{t.objectStore('ped').put({id:G.id,n:k,s,b:v.data});t.objectStore('grav').put(reg)})).catch(x=>avisar('Não consegui salvar no disco: '+(x&&x.message)+'. Pare e libere espaço.'))};
 r.onerror=x=>avisar('A gravação parou por um erro: '+(x.error&&x.error.message)+'. O que já foi gravado está salvo.');
 r.start(PEDACO);botoes()}
async function pararTrecho(){const G=gravacao,r=G.r;if(r&&r.state!=='inactive')await new Promise(ok=>{r.onstop=ok;r.stop()});await G.fila}
function pausar(){if(!gravacao||vinheta||revisao||contando)return;const r=gravacao.r;if(r.state==='recording')r.pause();else if(r.state==='paused'){gravacao.u=performance.now();r.resume()}botoes()}
async function terminar(){const G=gravacao;if(!G||G.fim||contando)return;G.fim=true;await pararTrecho();fecharRevisao();G.reg.completa=true;G.reg.ms=G.ms;await salvarReg(G.reg);G.fluxo.getVideoTracks().forEach(t=>t.stop());gravacao=null;vinheta=null;trava&&trava.release();botoes();await mostrar();baixar(G.id)}
async function encerrar(){if(!gravacao||vinheta||trans||revisao||contando)return;if(gravacao.r.state==='paused')pausar();vin.currentTime=0;vinheta={ativa:false};botoes();
 transitar(()=>{vinheta.ativa=true;cena='cam';passo=0;antes=null;marcar();painel();tocar('vinheta');vin.play();vin.onended=()=>setTimeout(terminar,250)})}
function botoes(){const r=gravacao&&gravacao.r&&gravacao.r.state;$('palco').classList.toggle('rec',r==='recording');$('rec').innerHTML=(r==='recording'?'❚❚ Pausar':r==='paused'?'● Continuar':'● Gravar')+'<kbd>R</kbd>';$('rec').disabled=!!revisao||!!vinheta;$('fim').disabled=!r||!!vinheta||!!revisao;$('para').disabled=!gravacao||!!vinheta;$('rever').hidden=!gravacao||!!revisao||!TIPO.includes('mp4');$('rever').disabled=!!vinheta;$('licao').disabled=!!gravacao;$('cam').disabled=$('mic').disabled=$('liga').disabled=$('ruido').disabled=$('fundo').disabled=!!gravacao;$('estado').textContent=revisao?'Revendo':r==='recording'?'Gravando':r==='paused'?'Pausado':'Pronto'}

/* ---------- emenda: o MP4 gravado é uma fila de fragmentos, cada um começando numa imagem completa. Cortar é deixar
   fragmentos de fora; emendar é acertar o relógio (tfdt) dos fragmentos do trecho seguinte. Nada é recomprimido. ---------- */
function caixas(v,ini,fim){const o=[];for(let p=ini;p+8<=fim;){let t=v.getUint32(p),c=8;if(t===1){t=Number(v.getBigUint64(p+8));c=16}if(t<c||p+t>fim)break;o.push({tipo:String.fromCharCode(v.getUint8(p+4),v.getUint8(p+5),v.getUint8(p+6),v.getUint8(p+7)),c:p+c,fim:p+t,p});p+=t}return o}
const achar=(v,cx,tipo)=>caixas(v,cx.c,cx.fim).filter(x=>x.tipo===tipo);
async function fragmentar(blob){const R={init:null,faixas:{},frags:[],avcc:''};let p=0,ini=[];
 while(p+8<=blob.size){const h=new DataView(await blob.slice(p,p+16).arrayBuffer());let t=h.getUint32(0);if(t===1)t=Number(h.getBigUint64(8));const tipo=String.fromCharCode(h.getUint8(4),h.getUint8(5),h.getUint8(6),h.getUint8(7));if(t<8||p+t>blob.size)break;
  if(tipo==='ftyp'||tipo==='moov'){const b=await blob.slice(p,p+t).arrayBuffer();ini.push(b);if(tipo==='moov'){const v=new DataView(b),moov={c:8,fim:t};
    for(const k of achar(v,moov,'trak')){const tk=achar(v,k,'tkhd')[0],md=achar(v,k,'mdia')[0],mh=achar(v,md,'mdhd')[0];R.faixas[v.getUint32(tk.c+(v.getUint8(tk.c)?20:12))]={esc:v.getUint32(mh.c+(v.getUint8(mh.c)?20:12)),dur:0}}
    const mx=achar(v,moov,'mvex')[0];if(mx)for(const x of achar(v,mx,'trex'))R.faixas[v.getUint32(x.c+4)].dur=v.getUint32(x.c+12);
    const u=new Uint8Array(b);for(let i=0;i<u.length-4;i++)if(u[i]===97&&u[i+1]===118&&u[i+2]===99&&u[i+3]===67){const n=v.getUint32(i-4);R.avcc=Array.from(u.subarray(i+4,i-4+n)).join();break}}}
  else if(tipo==='moof'){const b=await blob.slice(p,p+t).arrayBuffer(),v=new DataView(b),f={moof:b,p,rel:[],abs:[],ini:1/0,fim:0,dados:null};
   for(const k of achar(v,{c:8,fim:t},'traf')){const th=achar(v,k,'tfhd')[0],fl=v.getUint32(th.c)&0xffffff,fx=R.faixas[v.getUint32(th.c+4)];let q=th.c+8;if(fl&1){f.abs.push(q);q+=8}if(fl&2)q+=4;let dd=fx.dur;if(fl&8)dd=v.getUint32(q);
    const td=achar(v,k,'tfdt')[0],v1=v.getUint8(td.c)===1,base=v1?Number(v.getBigUint64(td.c+4)):v.getUint32(td.c+4);let soma=0;
    for(const tr of achar(v,k,'trun')){const g=v.getUint32(tr.c)&0xffffff,n=v.getUint32(tr.c+4);let z=tr.c+8+(g&1?4:0)+(g&4?4:0);if(!(g&256)){soma+=n*dd;continue}const passo=4*(!!(g&256)+!!(g&512)+!!(g&1024)+!!(g&2048));for(let i=0;i<n;i++,z+=passo)soma+=v.getUint32(z)}
    f.rel.push({o:td.c+4,v1,base,esc:fx.esc});f.ini=Math.min(f.ini,base/fx.esc);f.fim=Math.max(f.fim,(base+soma)/fx.esc)}R.frags.push(f)}
  else if(tipo==='mdat'&&R.frags.length){const f=R.frags[R.frags.length-1];if(!f.dados)f.dados=blob.slice(p,p+t)}
  p+=t}
 R.init=new Blob(ini);R.frags=R.frags.filter(f=>f.dados);return R}
async function montar(reg,ped){let T=0,seq=0,init=null,avcc='',tam=0;const partes=[],marcas=[];
 for(let i=0;i<reg.segs.length;i++){const sg=reg.segs[i],R=await fragmentar(new Blob(ped.filter(x=>x.s===sg.s).map(x=>x.b)));if(!R.frags.length)continue;
  const usa=sg.manter===null?R.frags:R.frags.slice(0,sg.manter);if(!usa.length)continue;
  if(!init){init=R.init;avcc=R.avcc;tam=init.size}else if(avcc!==R.avcc)throw Error('os trechos saíram com formatos diferentes');
  const d=T-usa[0].ini;usa.forEach((f,j)=>{const b=f.moof.slice(0),v=new DataView(b);for(const r of f.rel){const n=Math.max(0,Math.round(r.base+d*r.esc));r.v1?v.setBigUint64(r.o,BigInt(n)):v.setUint32(r.o,n)}
   for(const o of f.abs)v.setBigUint64(o,BigInt(Number(v.getBigUint64(o))-f.p+tam));const mh=achar(v,{c:8,fim:b.byteLength},'mfhd')[0];v.setUint32(mh.c+4,++seq);
   partes.push(b,f.dados);tam+=b.byteLength+f.dados.size;T=f.fim+d;marcas.push({t:T,seg:i,n:j+1})})}
 return{blob:new Blob(init?[init,...partes]:[],{type:reg.tipo.split(';')[0]}),marcas,dur:T}}
async function arquivo(id){const reg=await tx(['grav'],'readonly',t=>t.objectStore('grav').get(id)),ped=await tx(['ped'],'readonly',t=>t.objectStore('ped').getAll(faixa(id)));
 if(reg.segs&&(reg.segs.length>1||(reg.segs[0]&&reg.segs[0].manter!==null)))return{reg,blob:(await montar(reg,ped)).blob};
 return{reg,blob:new Blob(ped.map(x=>x.b),{type:reg.tipo.split(';')[0]})}}

/* ---------- rever e recomeçar de um ponto ---------- */
const mmss=t=>String(t/60|0).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
async function rever(){const G=gravacao;if(!G||revisao||vinheta||contando||trans)return;revisao={};botoes();await pararTrecho();await abrirRevisao()}
async function abrirRevisao(fim=true){const G=gravacao;try{const ped=await tx(['ped'],'readonly',t=>t.objectStore('ped').getAll(faixa(G.id))),m=await montar(G.reg,ped);if(revisao.url)URL.revokeObjectURL(revisao.url);
  revisao={...m,url:URL.createObjectURL(m.blob)};const v=$('previa');v.src=revisao.url;await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('a prévia não abriu'))});
  $('linha').max=m.marcas.length;$('linhaFim').textContent=mmss(m.dur);$('revisao').hidden=false;v.style.display='block';$('desfaz').hidden=!G.antes.length;irMarca(fim?m.marcas.length:0);botoes()}
 catch(e){avisar('Não consegui montar a prévia: '+e.message+'. O que foi gravado está salvo; use Parar sem vinheta.')}}
function irMarca(i){const v=$('previa');v.pause();i=Math.max(0,Math.min(revisao.marcas.length,i));revisao.i=i;$('linha').value=i;const t=i?revisao.marcas[i-1].t:0;v.currentTime=Math.max(0,t-.05);$('linhaAgora').textContent=mmss(t);$('daqui').textContent=i===revisao.marcas.length?'● Continuar do fim':`● Recomeçar a gravação daqui (${mmss(t)})`;$('toca').textContent='▶ Assistir'}
const marcaEm=t=>{let i=0;while(i<revisao.marcas.length&&revisao.marcas[i].t<=t+.12)i++;return i};
function tocarPrevia(){const v=$('previa');if(v.paused){if(revisao.i===revisao.marcas.length)v.currentTime=Math.max(0,revisao.dur-5);v.play();$('toca').textContent='❚❚ Parar aqui'}else irMarca(marcaEm(v.currentTime))}
function fecharRevisao(){if(!revisao)return;const v=$('previa');v.pause();v.removeAttribute('src');v.load();v.style.display='none';$('revisao').hidden=true;if(revisao.url)URL.revokeObjectURL(revisao.url);revisao=null;botoes()}
async function recomecar(){const G=gravacao;if(!revisao||!revisao.marcas||contando)return;if(!camStream||!micStream)return;const i=revisao.i,m=revisao.marcas,t=i?m[i-1].t:0;contando=true;
 if(i<m.length){G.antes.push({segs:structuredClone(G.reg.segs),ev:G.ev.slice(),ms:m.length?m[m.length-1].t*1000:0});
  if(i){G.reg.segs=G.reg.segs.slice(0,m[i-1].seg+1);G.reg.segs[m[i-1].seg].manter=m[i-1].n}else G.reg.segs=[];G.ev=G.ev.filter((e,k)=>!k||e.t<=t*1000)}
 G.ms=t*1000;const e=G.ev[G.ev.length-1];cena=e.cena;passo=e.passo;riscos=(e.riscos||[]).map(r=>({...r,fim:0}));traco=null;antes=null;trans=null;marcar();painel();$('tempo').textContent=mmss(t);fecharRevisao();await contagem();contando=false;novoTrecho()}
async function desfazer(){const G=gravacao,a=G.antes.pop();if(!a)return;G.reg.segs=a.segs;G.ev=a.ev;G.ms=a.ms;$('tempo').textContent=mmss(a.ms/1000);await salvarReg(G.reg);await abrirRevisao()}
async function baixar(id){let x;try{x=await arquivo(id)}catch(e){avisar('Não consegui juntar os trechos: '+e.message);return}const{reg,blob}=x,a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=reg.nome+(reg.completa?'':' (interrompida)')+(reg.tipo.includes('mp4')?'.mp4':'.webm');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);const o=$('onde'),b=document.createElement('b');b.textContent=a.download;o.replaceChildren('⬇ O vídeo foi baixado para a pasta Downloads (Transferências) deste computador, com o nome ',b,'. Para achar, clique na setinha de downloads no alto do navegador e depois na pastinha ao lado do vídeo.'+(reg.drive?'':' Agora é só clicar em Enviar para o Drive, aqui na lista.'));o.hidden=false;o.scrollIntoView({block:'nearest',behavior:'smooth'})}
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
document.querySelectorAll('[data-cena]').forEach(b=>b.onclick=()=>irCena(b.dataset.cena));document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>escolher(b.dataset.modo));document.querySelectorAll('[data-cor]').forEach(b=>b.onclick=()=>escolher('',b.dataset.cor));$('apaga').onclick=apagarRiscos;escolher('cursor');
$('vai').onclick=()=>ir(1);$('volta').onclick=()=>ir(-1);$('rec').onclick=()=>gravacao?pausar():iniciar();$('fim').onclick=encerrar;$('rever').onclick=rever;$('fundo').onchange=e=>trocarFundo(e.target.value);$('arqFundo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{(await createImageBitmap(f)).close();await meuFundo.por(f);await trocarFundo('minha')}catch(x){console.warn(x);avisar('Não consegui abrir essa imagem. Use uma foto JPG ou PNG.')}};$('toca').onclick=tocarPrevia;$('daqui').onclick=recomecar;$('desfaz').onclick=desfazer;$('linha').oninput=e=>irMarca(+e.target.value);$('menos5').onclick=()=>revisao&&irMarca(marcaEm(Math.max(0,(revisao.i?revisao.marcas[revisao.i-1].t:0)-5)));$('previa').ontimeupdate=()=>{const v=$('previa');if(revisao&&revisao.marcas&&!v.paused){$('linha').value=marcaEm(v.currentTime);$('linhaAgora').textContent=mmss(v.currentTime)}};$('previa').onended=()=>revisao&&irMarca(revisao.marcas.length);$('para').onclick=terminar;$('liga').onclick=ligar;
$('cam').onchange=e=>tentar(async()=>{await ligarCam(e.target.value);localStorage.gravCam=e.target.value});$('mic').onchange=e=>tentar(async()=>{await ligarMic(e.target.value);localStorage.gravMic=e.target.value});
$('ruido').onchange=()=>micStream&&tentar(()=>ligarMic($('mic').value));$('ganho').oninput=e=>ganho.gain.value=+e.target.value;$('ouvir').onchange=e=>ouvir.gain.value=e.target.checked?1:0;$('licao').onchange=e=>abrirLicao(e.target.value).catch(x=>avisar(x.message));
document.addEventListener('change',e=>e.target.blur());document.addEventListener('click',e=>{const b=e.target.closest('button');b&&b.blur()});
document.addEventListener('keydown',e=>{if(revisao&&e.key===' '){e.preventDefault();revisao.marcas&&tocarPrevia();return}if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||/SELECT|INPUT/.test(e.target.tagName))return;const f={'1':()=>irCena('cam'),'2':()=>irCena('lado'),'3':()=>irCena('slide'),' ':()=>ir(1),ArrowRight:()=>ir(1),PageDown:()=>ir(1),ArrowLeft:()=>ir(-1),PageUp:()=>ir(-1),r:()=>$('rec').click(),f:encerrar,v:rever,c:()=>escolher('cursor'),s:()=>escolher('some'),d:()=>escolher('fica'),x:apagarRiscos}[e.key.length===1?e.key.toLowerCase():e.key];if(f){e.preventDefault();f()}});
addEventListener('beforeunload',e=>{if(gravacao||Object.keys(envios).length)e.preventDefault()});
(async()=>{try{meta=await json('gravador/midia/transicoes.json');await Promise.all([...Object.keys(meta).map(async n=>{img[n]=await Promise.all(Array.from({length:meta[n].quadros},(_,i)=>carrega(`gravador/midia/${n}/${n3(i)}.webp`)))}),...['faixas','tinta','vinheta'].map(async n=>{som[n]=await ac.decodeAudioData(await(await fetch(`gravador/midia/${n}.m4a`)).arrayBuffer())})]);
 const ind=await json('gravador/licoes/indice.json');$('licao').replaceChildren(...ind.map(l=>new Option(`${l.curso} · ${l.nome}`,l.id)));await abrirLicao(ind[0].id);marcar();await mostrar()}catch(e){avisar('Não carregou tudo: '+e.message)}})();

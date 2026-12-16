'use strict';
/* Plano de fundo da câmera: recorta a pessoa e troca só o que está atrás. Tudo neste computador: nenhuma imagem sai daqui.
   O recorte (MediaPipe) dá uma máscara de 256x256; a placa de vídeo afina o contorno pela cor da imagem e monta o quadro. */
const Fundo=(()=>{
 const BASE='gravador/fundo/',M=256;let tipo='',seg=null,carregando=null,foto=null,gl=null,prog={},tex={},fbo=null,ultimo=-1,pronto=false,suave=null,perto=null,centro=.5,cada=1,n=0;
 const tela=Object.assign(document.createElement('canvas'),{width:1920,height:1080}),peq=Object.assign(document.createElement('canvas'),{width:M,height:M}),pc=peq.getContext('2d');
 const bor=Object.assign(document.createElement('canvas'),{width:480,height:270}),bc=bor.getContext('2d'),ms=Object.assign(document.createElement('canvas'),{width:M,height:M}),mc=ms.getContext('2d'),md=mc.createImageData(M,M);
 const RW=960,RH=540;
 const VS='attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
 /* afina: média da máscara em volta, com mais peso para os pontos de cor parecida com a deste ponto */
 const REF=`precision highp float;varying vec2 u;uniform sampler2D v,m,q;uniform vec2 c;float mk(vec2 p){float a=texture2D(m,p).r,x=(p.x-c.x)/c.y;float k=smoothstep(0.,.1,x)*smoothstep(0.,.1,1.-x);return mix(a,texture2D(q,vec2(clamp(x,0.,1.),p.y)).r,k);}void main(){vec3 o=texture2D(v,u).rgb;float s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 d=vec2(float(x),float(y));vec2 p=u+d*vec2(1./640.,1./360.);vec3 e=texture2D(v,p).rgb-o;float k=exp(-dot(d,d)/6.-dot(e,e)*18.);s+=k*mk(p);w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`;
 const FIM=`precision highp float;varying vec2 u;uniform sampler2D v,m,b;void main(){vec2 t=vec2(1./960.,1./540.);float a=texture2D(m,u).r*.4;a+=(texture2D(m,u+vec2(t.x,0.)).r+texture2D(m,u-vec2(t.x,0.)).r+texture2D(m,u+vec2(0.,t.y)).r+texture2D(m,u-vec2(0.,t.y)).r)*.15;a=smoothstep(.3,.72,a);vec3 f=texture2D(v,u).rgb,g=texture2D(b,u).rgb;gl_FragColor=vec4(mix(g,f,a),1.);}`;
 function programa(fs){const p=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(t);gl.shaderSource(s,c);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);gl.useProgram(p);['v','m','b','q'].forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(p,k),i));return p}
 function textura(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,x]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,x);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);return t}
 function placa(){gl=tela.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)throw Error('este navegador não tem aceleração de vídeo');gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);prog={ref:programa(REF),fim:programa(FIM)};tex={v:textura(),m:textura(),b:textura(),q:textura(),r:textura(RW,RH)};fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex.r,0)}
 async function carregar(){if(!gl)placa();const{ImageSegmenter}=await import(new URL(BASE+'vision_bundle.mjs',document.baseURI)),arq={wasmLoaderPath:BASE+'vision_wasm_internal.js',wasmBinaryPath:BASE+'vision_wasm_internal.wasm'},op=d=>({baseOptions:{modelAssetPath:BASE+'selfie_segmenter.tflite',delegate:d},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
  try{seg=await ImageSegmenter.createFromOptions(arq,op('GPU'));seg.modo='GPU'}catch(_){seg=await ImageSegmenter.createFromOptions(arq,op('CPU'));seg.modo='CPU'}}
 const por=(u,t,s)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);if(s)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s)};
 /* duas passadas: a imagem toda (pega os braços abertos) e um quadrado em volta da pessoa, sem espremer (pega o cabelo inteiro) */
 const ms2=Object.assign(document.createElement('canvas'),{width:M,height:M}),mc2=ms2.getContext('2d'),md2=mc2.createImageData(M,M);
 function passada(velha){let nova=velha;const r=seg.segment(peq),c=r.confidenceMasks,f=c[c.length-1].getAsFloat32Array();if(f.length!==M*M)throw Error('recorte em tamanho inesperado');
  /* parado: junta com o quadro anterior e o contorno não treme; mexeu: vale o quadro novo */
  if(!nova)nova=Float32Array.from(f);else for(let i=0;i<f.length;i++){const d=Math.abs(f[i]-nova[i]);nova[i]+=(f[i]-nova[i])*Math.min(1,.5+d*2)}for(const x of c)x.close&&x.close();if(r.close)r.close();return nova}
 const cinza=(a,d,x)=>{for(let i=0;i<M*M;i++){d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=a[i]*255;d.data[i*4+3]=255}x.putImageData(d,0,0)};
 const largo=v=>Math.min(1,v.videoHeight/v.videoWidth);
 function recortar(video){const vw=video.videoWidth,vh=video.videoHeight,l=largo(video);pc.drawImage(video,0,0,M,M);suave=passada(suave);cinza(suave,md,mc);
  let s=0,w=0;for(let i=0;i<M*M;i+=3)if(suave[i]>.5){s+=i%M;w++}const alvo=w>300?Math.max(l/2,Math.min(1-l/2,s/w/M)):centro;if(Math.abs(alvo-centro)>.07||!perto){centro=alvo;perto=null}
  pc.drawImage(video,(centro-l/2)*vw,0,l*vw,vh,0,0,M,M);perto=passada(perto);cinza(perto,md2,mc2)}
 /* desfocado: tira a pessoa antes de borrar, senão sobra uma sombra dela em volta */
 function borrar(video){const w=480,h=270;bc.globalCompositeOperation='source-over';bc.filter='none';bc.clearRect(0,0,w,h);vazio(video);bc.globalCompositeOperation='copy';bc.filter='blur(9px)';bc.drawImage(furo,0,0,w,h);bc.filter='none';bc.globalCompositeOperation='source-over';for(let i=0;i<4;i++)bc.drawImage(bor,0,0);bc.globalCompositeOperation='destination-over';bc.filter='blur(22px)';bc.drawImage(furo,-30,-20,w+60,h+40);bc.filter='none';for(let i=0;i<3;i++)bc.drawImage(bor,0,0,w,h);bc.fillStyle='#3a3f48';bc.fillRect(0,0,w,h);bc.globalCompositeOperation='source-over'}
 const furo=Object.assign(document.createElement('canvas'),{width:480,height:270}),fc=furo.getContext('2d'),al=Object.assign(document.createElement('canvas'),{width:M,height:M}),ac2=al.getContext('2d'),ad=ac2.createImageData(M,M);
 function vazio(video){for(let i=0;i<M*M;i++)ad.data[i*4+3]=Math.min(255,suave[i]*420);ac2.putImageData(ad,0,0);fc.globalCompositeOperation='source-over';fc.clearRect(0,0,480,270);fc.drawImage(video,0,0,480,270);fc.globalCompositeOperation='destination-out';fc.drawImage(al,-4,-3,488,276)}
 function cobre(i){const c=Object.assign(document.createElement('canvas'),{width:1920,height:1080}),e=Math.max(1920/i.width,1080/i.height);c.getContext('2d').drawImage(i,(1920-i.width*e)/2,(1080-i.height*e)/2,i.width*e,i.height*e);return c}
 return{
  get ligado(){return!!tipo&&pronto},get tipo(){return tipo},get modo(){return seg&&seg.modo},set cada(x){cada=x},get cada(){return cada},
  async usar(t,imagem){if(!t){tipo='';pronto=false;return}if(!seg){carregando=carregando||carregar().catch(e=>{carregando=null;throw e});await carregando}foto=t==='desfoque'?null:cobre(imagem);if(foto)por(2,tex.b,foto);suave=perto=null;ultimo=-1;cada=1;tipo=t;pronto=true},
  /* devolve o que desenhar no lugar da câmera */
  quadro(video){if(!tipo||!pronto||!video.videoWidth)return video;if(video.currentTime===ultimo)return tela;ultimo=video.currentTime;
   if(!suave||n++%cada===0){recortar(video);if(tipo==='desfoque'){borrar(video);por(2,tex.b,bor)}por(1,tex.m,ms);por(3,tex.q,ms2)}
   if(tela.width!==video.videoWidth||tela.height!==video.videoHeight){tela.width=video.videoWidth;tela.height=video.videoHeight}
   por(0,tex.v,video);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,RW,RH);gl.useProgram(prog.ref);gl.uniform2f(gl.getUniformLocation(prog.ref,'c'),centro-largo(video)/2,largo(video));gl.drawArrays(gl.TRIANGLES,0,3);
   por(1,tex.r);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,tela.width,tela.height);gl.useProgram(prog.fim);gl.drawArrays(gl.TRIANGLES,0,3);por(1,tex.m);return tela}
 }})();

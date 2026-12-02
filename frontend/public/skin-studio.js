/* Montse Glow — local on-device visual skin studio.
   Face geometry: Google MediaPipe FaceLandmarker (machine learning, browser-side).
   Observations: transparent color/contrast/texture heuristics, NOT medical diagnosis.
   The user's picture is not transmitted, persisted or sent to external APIs.
*/
const ROOT = new URL("./descubre", location.href).href;
const VISION_MODULE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs";
const VISION_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const VISION_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const BY_ID = id => document.getElementById(id);
const SOURCE_MAX = 1280;
const CROP_W = 720;
const CROP_H = 960;
const ZOOM_RATIO = CROP_W / CROP_H;
const DURATIONS = [250,650,850,900,950,750];
let faceDetectorPromise = null;
let stream = null;
let sourceCanvas = document.createElement("canvas");
let photoCanvas = document.createElement("canvas");
photoCanvas.width = CROP_W; photoCanvas.height = CROP_H;
let landmarks = null;
let faceRect = null;
let cropRect = null;
let measurements = null;
let runId = 0;
let imageUrl = null;
let showMarkers = true;
let highContrast = false;
let currentStage = "intro";
const sleep = n => new Promise(resolve => setTimeout(resolve, n));
function showToast(str) {
  const box=BY_ID("toast");box.textContent=str;box.hidden=false;
  clearTimeout(showToast.timeout);
  showToast.timeout=setTimeout(()=>{box.hidden=true},3800);
}
function setStage(stage) {
  currentStage=stage;
  document.querySelectorAll(".step").forEach(s=>s.classList.toggle("active",s.id==="step-"+stage));
  window.scrollTo({top:0,behavior:"instant"});
}
function enableButtons() {
  const ok=BY_ID("consent").checked;
  BY_ID("start-camera").disabled=!ok;
  BY_ID("pick-photo").disabled=!ok;
}
BY_ID("consent").addEventListener("change",enableButtons);
function stopCamera() {
  if(stream) stream.getTracks().forEach(t=>t.stop());
  stream=null;
  try { BY_ID("camera-video").srcObject=null; }catch{}
}
async function startCamera() {
  if(!BY_ID("consent").checked){showToast("Activa primero la casilla de consentimiento.");return;}
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    BY_ID("camera-picker").click();return;
  }
  try{
    stream=await navigator.mediaDevices.getUserMedia({
      audio:false,video:{facingMode:{ideal:"user"},width:{ideal:1280},height:{ideal:960}}
    });
    const video=BY_ID("camera-video");
    video.srcObject=stream;
    video.setAttribute("playsinline","");
    await video.play();
    setStage("camera");
  }catch(e){
    stopCamera();
    showToast("Safari no ha podido abrir la cámara en directo. Usa la cámara del teléfono o elige una foto.");
    BY_ID("camera-picker").click();
  }
}
function createSource(media,w,h,mirror) {
  const scale=Math.min(1,SOURCE_MAX/Math.max(w,h));
  sourceCanvas.width=Math.round(w*scale);
  sourceCanvas.height=Math.round(h*scale);
  const ctx=sourceCanvas.getContext("2d",{willReadFrequently:true});
  ctx.save();
  if(mirror){ctx.translate(sourceCanvas.width,0);ctx.scale(-1,1);}
  ctx.drawImage(media,0,0,sourceCanvas.width,sourceCanvas.height);
  ctx.restore();
}
function takePhoto(){
  const v=BY_ID("camera-video");
  if(v.readyState<2||!v.videoWidth){showToast("Aún no se ha preparado la cámara.");return;}
  createSource(v,v.videoWidth,v.videoHeight,true);
  stopCamera();
  void analyzeSource();
}
async function fileSelected(input){
 const f=input.files&&input.files[0];input.value="";
 if(!f)return;
 if(!f.type.startsWith("image/")){showToast("Elige una imagen JPG, PNG o HEIC compatible con Safari.");return;}
 if(f.size>17*1024*1024){showToast("Elige una imagen inferior a 17 MB.");return;}
 stopCamera();
 if(imageUrl)URL.revokeObjectURL(imageUrl);
 imageUrl=URL.createObjectURL(f);
 const img=new Image();
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("No se pudo interpretar la foto."));img.src=imageUrl});
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h)throw Error("Fotografía vacía");
  createSource(img,w,h,false);
  URL.revokeObjectURL(imageUrl);imageUrl=null;
  void analyzeSource();
 }catch(e){
  showToast("No hemos podido abrir esta imagen. Prueba con JPG o PNG.");
  if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=null}
 }
}
BY_ID("start-camera").addEventListener("click",startCamera);
BY_ID("pick-photo").addEventListener("click",()=>BY_ID("file-picker").click());
BY_ID("file-picker").addEventListener("change",e=>fileSelected(e.target));
BY_ID("camera-picker").addEventListener("change",e=>fileSelected(e.target));
BY_ID("camera-back").addEventListener("click",()=>{stopCamera();setStage("intro")});
BY_ID("shutter").addEventListener("click",takePhoto);
BY_ID("camera-pick").addEventListener("click",()=>BY_ID("file-picker").click());
BY_ID("retry-photo").addEventListener("click",()=>{resetToIntro()});
BY_ID("retake-photo").addEventListener("click",()=>{resetToIntro()});
BY_ID("finish-report").addEventListener("click",()=>{clearPhoto();window.location.assign(ROOT)});
BY_ID("toggle-markers").addEventListener("click",()=>{
 showMarkers=!showMarkers;
 BY_ID("report-markers").style.display=showMarkers?"block":"none";
 BY_ID("toggle-markers").textContent=showMarkers?"Ocultar marcadores":"Mostrar marcadores";
});
BY_ID("toggle-contrast").addEventListener("click",()=>{
 highContrast=!highContrast;
 BY_ID("report-canvas").style.filter=highContrast?"contrast(1.45) saturate(.8)":"none";
 BY_ID("toggle-contrast").textContent=highContrast?"Ver original":"Ver contraste";
});
window.addEventListener("pagehide",stopCamera);
function clearPhoto(){
 runId++;stopCamera();
 sourceCanvas.width=1;sourceCanvas.height=1;
 photoCanvas.width=CROP_W;photoCanvas.height=CROP_H;
 BY_ID("scan-canvas").getContext("2d").clearRect(0,0,CROP_W,CROP_H);
 BY_ID("scan-overlay").getContext("2d").clearRect(0,0,CROP_W,CROP_H);
 BY_ID("report-canvas").getContext("2d").clearRect(0,0,CROP_W,CROP_H);
 BY_ID("report-markers").replaceChildren();
 if(imageUrl)URL.revokeObjectURL(imageUrl);
 imageUrl=null;landmarks=null;faceRect=null;cropRect=null;measurements=null;
}
function resetToIntro(){clearPhoto();BY_ID("scan-error").hidden=true;setStage("intro");}
async function getLandmarker(){
 if(!faceDetectorPromise){
  faceDetectorPromise=(async()=>{
   const mod=await import(VISION_MODULE);
   const vision=await mod.FilesetResolver.forVisionTasks(VISION_WASM);
   return mod.FaceLandmarker.createFromOptions(vision,{
    baseOptions:{modelAssetPath:VISION_MODEL,delegate:"CPU"},
    runningMode:"IMAGE",numFaces:2,outputFaceBlendshapes:false
   });
  })().catch(e=>{faceDetectorPromise=null;throw e;});
 }
 return faceDetectorPromise;
}
const point=(p,i)=>p[i]?{x:p[i].x,y:p[i].y}:null;
const average=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
function autoCrop(points){
 const W=sourceCanvas.width,H=sourceCanvas.height;
 const xs=points.map(p=>p.x).filter(Number.isFinite),ys=points.map(p=>p.y).filter(Number.isFinite);
 if(!xs.length||!ys.length)throw Error("Puntos faciales no disponibles.");
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const fw=(maxX-minX)*W,fh=(maxY-minY)*H;
 if(fw<35||fh<40)throw Error("El rostro es demasiado pequeño: acércate un poco y vuelve a hacer la foto.");
 const cx=(minX+maxX)*W/2,cy=(minY+maxY)*H/2;
 let ch=Math.max(fh*1.28,fw*1.58);
 let cw=ch*ZOOM_RATIO;
 if(cw>W){cw=W;ch=cw/ZOOM_RATIO}
 if(ch>H){ch=H;cw=ch*ZOOM_RATIO}
 const sx=clip(cx-cw/2,0,W-cw),sy=clip(cy-ch/2-fh*.04,0,H-ch);
 cropRect={sx,sy,sw:cw,sh:ch};
 faceRect={minX,maxX,minY,maxY};
 photoCanvas.getContext("2d",{willReadFrequently:true}).drawImage(sourceCanvas,sx,sy,cw,ch,0,0,CROP_W,CROP_H);
 BY_ID("scan-canvas").getContext("2d").drawImage(photoCanvas,0,0);
 BY_ID("report-canvas").getContext("2d").drawImage(photoCanvas,0,0);
 return points.map(p=>({x:(p.x*W-sx)/cw,y:(p.y*H-sy)/ch,z:p.z}));
}
function updatePhase(phase){
 const labels=["RECONOCIMIENTO FACIAL","REENCUDRANDO ROSTRO","FILTRO DE CONTRASTE","DISTRIBUCIÓN CROMÁTICA","SOMBRAS Y TEXTURA","PREPARANDO INFORME"];
 const desc=[
  "La visión artificial reconoce puntos faciales directamente en tu navegador.",
  "La imagen se amplía hasta llenar el recuadro del rostro.",
  "Comparamos el contraste de diferentes regiones del rostro.",
  "Observamos variaciones de color, sin asignarles causas médicas.",
  "Medimos luminosidad, sombras y cambios locales de textura.",
  "Organizamos una lectura preliminar para revisión profesional."
 ];
 const filters=["none","none","contrast(1.35) saturate(.65)","contrast(1.18) saturate(1.65)","grayscale(.95) contrast(1.55)","none"];
 BY_ID("scan-filter").textContent=labels[phase];
 BY_ID("scan-description").textContent=desc[phase];
 const progress = Math.round(7 + phase * 18);
 BY_ID("scan-progress").style.width = progress + "%";
 BY_ID("scan-meter").setAttribute("aria-valuenow", progress);
 BY_ID("scan-canvas").style.filter=filters[phase];
 const rows=[...document.querySelectorAll(".progress-row")];
 rows.forEach((row,i)=>{
  row.classList.toggle("done",i<phase);row.classList.toggle("active",i===phase);
  row.lastElementChild.textContent=i<phase?"✓":i===phase?"●":"·";
 });
}
function errorScan(title,detail){
 BY_ID("scan-error").hidden=false;
 BY_ID("scan-error-title").textContent=title;
 BY_ID("scan-error-text").textContent=detail;
 BY_ID("scan-beam").style.display="none";
 BY_ID("scan-filter").textContent="ESCANEO INTERRUMPIDO";
}
function mapOnCrop(pt){
 return {x:clip(pt.x,0,1),y:clip(pt.y,0,1)};
}
function scanGeometry(points){
 const ctx=BY_ID("scan-overlay").getContext("2d");ctx.clearRect(0,0,CROP_W,CROP_H);
 const p=points.map(v=>({x:v.x*CROP_W,y:v.y*CROP_H}));
 const lines=points.filter((_,i)=>i%5===0);
 ctx.lineWidth=1.3;ctx.strokeStyle="rgba(255,230,193,.58)";
 // Discrete mesh points correspond to the landmarks produced by MediaPipe.
 for(let i=0;i<lines.length;i++){
  const q=lines[i];
  ctx.beginPath();ctx.arc(q.x*CROP_W,q.y*CROP_H,1.8,0,Math.PI*2);
  ctx.fillStyle="rgba(255,244,218,.78)";ctx.fill();
 }
 const frame=[10,152,234,454].map(i=>p[i]).filter(Boolean);
 if(frame.length===4){
  const [top,chin,left,right]=frame;
  const xc=(left.x+right.x)/2, yc=(top.y+chin.y)/2;
  ctx.beginPath();ctx.ellipse(xc,yc,Math.abs(right.x-left.x)*.58,Math.abs(chin.y-top.y)*.65,0,0,Math.PI*2);
  ctx.strokeStyle="rgba(255,228,175,.85)";ctx.lineWidth=2;ctx.stroke();
 }
}
function patchPixels(data,center,radX=.055,radY=.034){
 const W=data.width,H=data.height;
 const cX=Math.round(center.x*W),cY=Math.round(center.y*H);
 const rX=Math.max(7,Math.round(radX*W)),rY=Math.max(7,Math.round(radY*H));
 const values=[], reds=[], grads=[], colors=[];
 for(let dy=-rY;dy<=rY;dy+=2){
  for(let dx=-rX;dx<=rX;dx+=2){
   if(dx*dx/rX/rX+dy*dy/rY/rY>1)continue;
   const x=cX+dx,y=cY+dy;if(x<3||y<3||x>=W-3||y>=H-3)continue;
   const idx=(y*W+x)*4;
   const r=data.data[idx],g=data.data[idx+1],b=data.data[idx+2];
   const lum=.2126*r+.7152*g+.0722*b;
   if(lum<12||lum>252)continue;
   const gidx=(y*W+x+2)*4;
   const lumN=.2126*data.data[gidx]+.7152*data.data[gidx+1]+.0722*data.data[gidx+2];
   values.push(lum);
   reds.push(r-.55*g-.45*b);
   grads.push(Math.abs(lum-lumN));
   colors.push({r,g,b,lum});
  }
 }
 if(!values.length)return {lum:118,red:13,edge:6,std:20,spots:0,shine:0,n:0};
 const mean=v=>v.reduce((sum,n)=>sum+n,0)/v.length;
 const l=mean(values),red=mean(reds),edge=mean(grads);
 const std=Math.sqrt(mean(values.map(v=>(v-l)*(v-l))));
 const spots=colors.filter(p=>Math.abs(p.lum-l)>Math.max(14,std*1.1)).length/colors.length;
 const shine=colors.filter(p=>p.lum>Math.max(210,l+28)).length/colors.length;
 return {lum:l,red,edge,std,spots,shine,n:values.length};
}
function regionPoints(pts){
 const pt=i=>mapOnCrop(pts[i]||{x:.5,y:.5});
 const l=average(pt(33),pt(133)),r=average(pt(362),pt(263));
 const top=pt(10),nose=pt(1),chin=pt(152),mouth=pt(13);
 const eyeY=(l.y+r.y)/2;
 const mid=(l.x+r.x)/2;
 const faceH=Math.max(.2,chin.y-top.y);
 return {
  forehead:{x:mid,y:top.y+(eyeY-top.y)*.45},
  leftCheek:{x:l.x-.013,y:eyeY+faceH*.21},
  rightCheek:{x:r.x+.013,y:eyeY+faceH*.21},
  underLeft:{x:l.x,y:eyeY+faceH*.11},
  underRight:{x:r.x,y:eyeY+faceH*.11},
  aroundLeft:{x:l.x-.05,y:eyeY+faceH*.04},
  aroundRight:{x:r.x+.05,y:eyeY+faceH*.04},
  nose:{x:nose.x,y:nose.y},
  chin:{x:chin.x,y:mouth.y+(chin.y-mouth.y)*.47}
 };
}
function inspectPixels(pts){
 const low=document.createElement("canvas");low.width=360;low.height=480;
 const ctx=low.getContext("2d",{willReadFrequently:true});ctx.drawImage(photoCanvas,0,0,360,480);
 const rgba=ctx.getImageData(0,0,360,480);
 const pts2=regionPoints(pts);
 const patches=Object.fromEntries(Object.entries(pts2).map(([k,p])=>[k,patchPixels(rgba,p)]));
 const avg=(...a)=>a.reduce((s,n)=>s+n,0)/Math.max(1,a.length);
 const cheeksLum=avg(patches.leftCheek.lum,patches.rightCheek.lum);
 const cheeksRed=avg(patches.leftCheek.red,patches.rightCheek.red);
 const underLum=avg(patches.underLeft.lum,patches.underRight.lum);
 const shade=(cheeksLum-underLum)/Math.max(35,cheeksLum)*100;
 const redDifference=cheeksRed-patches.forehead.red;
 const localStd=avg(patches.leftCheek.std,patches.rightCheek.std,patches.forehead.std);
 const localEdge=avg(patches.leftCheek.edge,patches.rightCheek.edge);
 const eyeEdge=avg(patches.aroundLeft.edge,patches.aroundRight.edge);
 const lineFactor=eyeEdge/Math.max(2,localEdge);
 const colorVariance=avg(patches.leftCheek.spots,patches.rightCheek.spots,patches.forehead.spots);
 const glow=avg(patches.forehead.shine,patches.nose.shine);
 const touch=avg(patches.leftCheek.std,patches.rightCheek.std);
 const skinContrast=avg(patches.leftCheek.edge,patches.rightCheek.edge);
 return {shade,redDifference,localStd,lineFactor,colorVariance,glow,touch,skinContrast,cheeksLum,points:pts2,patches};
}
const grade=(v,l,h)=>v>h?"Más visible":v>l?"Ligero":"Poco marcado";
const writeObservation=(name,value,detail,icon)=>({name,value,detail,icon});
function buildObservations(m){
 const shadow=grade(m.shade,5,13),red=grade(m.redDifference,3.8,11);
 const tone=grade(m.colorVariance,.13,.23),lines=grade(m.lineFactor,1.25,1.6);
 const texture=grade(m.skinContrast,9,16),shine=grade(m.glow,.025,.095);
 const spots=grade(m.localStd,14,24);
 return [
  writeObservation("Rojeces",red, m.redDifference>3.8?"En las mejillas se mide más componente rojiza que en la frente. Puede deberse a la luz, al maquillaje o a la propia imagen.":"No se registra una diferencia cromática destacada entre mejillas y frente con esta fotografía.","◌"),
  writeObservation("Ojeras",shadow,m.shade>5?"El contorno de ojos presenta menor luminosidad que las mejillas. Las sombras del entorno también pueden explicarlo.":"La diferencia de luminosidad del contorno de ojos es pequeña en esta imagen.","◔"),
  writeObservation("Manchas y tono",tone,m.colorVariance>.13?"Se aprecian cambios locales de claridad entre las zonas muestreadas; no es posible determinar si son manchas solares.":"El tono registrado es relativamente uniforme en las zonas analizadas.","✧"),
  writeObservation("Líneas visibles",lines,m.lineFactor>1.25?"Hay más cambios de borde alrededor de los ojos que en las mejillas. No significa que sean arrugas.":"La medida de bordes cerca de los ojos no destaca frente a las mejillas. Las líneas finas pueden no apreciarse.","⌁"),
  writeObservation("Textura y poros",texture,m.skinContrast>9?"Las variaciones locales de contraste sugieren textura visible en esta iluminación. No equivalen a poros medidos.":"La textura medida presenta contrastes suaves. La nitidez de la cámara puede modificar este resultado.","⋯"),
  writeObservation("Brillo superficial",shine,m.glow>.025?"Hay reflejos luminosos en la frente o nariz; dependen de la iluminación y no prueban exceso de grasa.":"No se aprecian reflejos pronunciados en la zona T con esta luz.","✦"),
  writeObservation("Imperfecciones",spots,m.localStd>14?"Se observan contrastes puntuales de luminosidad en las regiones muestreadas, que no permiten identificar acné ni lesiones.":"No destacan contrastes localizados intensos en el muestreo. Esto no descarta imperfecciones.","○")
 ];
}
function renderResults(m){
 BY_ID("skin-type-form").reset();
 BY_ID("skin-type-result").textContent="";
 const list=BY_ID("result-list");list.replaceChildren();
 const obs=buildObservations(m);
 const sampledZones = [
  ["forehead", "leftCheek", "rightCheek"],
  ["underLeft", "underRight", "leftCheek", "rightCheek"],
  ["forehead", "leftCheek", "rightCheek"],
  ["aroundLeft", "aroundRight", "leftCheek", "rightCheek"],
  ["leftCheek", "rightCheek"],
  ["forehead", "nose"],
  ["forehead", "leftCheek", "rightCheek"],
 ];
 obs.forEach((o, index)=>{

  const item=document.createElement("article");item.className="result-item";
  const mark=document.createElement("div");mark.className="result-icon";mark.textContent=o.icon;
  const copy=document.createElement("div");copy.className="result-copy";
  const head=document.createElement("div");head.className="result-top";
  const name=document.createElement("strong");name.textContent=o.name;
  const badge=document.createElement("span");badge.className="result-status";badge.textContent=o.value;
  const text=document.createElement("p");text.textContent=o.detail;
  const control = document.createElement("button");
  control.type = "button";
  control.className = "zone-control";
  control.textContent = "Ver zonas";
  control.setAttribute("aria-label", "Ver zonas de " + o.name.toLowerCase());
  control.setAttribute("aria-pressed", "false");
  control.addEventListener("click", () => {
   const active = control.getAttribute("aria-pressed") !== "true";
   list.querySelectorAll(".zone-control").forEach(button => button.setAttribute("aria-pressed", String(active && button === control)));
   const layer = BY_ID("report-markers");
   layer.classList.toggle("has-selection", active);
   layer.querySelectorAll(".marker").forEach(marker => marker.classList.toggle("is-selected", active && sampledZones[index].includes(marker.dataset.zone)));
   if (active && !showMarkers) BY_ID("toggle-markers").click();
   if (active && matchMedia("(max-width: 760px)").matches) {
    BY_ID("report-canvas").scrollIntoView({ block: "nearest", behavior: "instant" });
   }
  });
  head.append(name,badge);copy.append(head,text,control);item.append(mark,copy);list.append(item);
 });
 let highlights=[];
 if(m.shade>5)highlights.push("sombras en el contorno de ojos");
 if(m.redDifference>3.8)highlights.push("contrastes rojizos");
 if(m.colorVariance>.13)highlights.push("cambios de tono");
 if(m.glow>.025)highlights.push("reflejos en la zona T");
 if(highlights.length===0)highlights=["variaciones suaves de color y textura"];
 BY_ID("report-headline").textContent="Cada piel refleja la luz de forma diferente.";
 BY_ID("report-summary").textContent="En esta fotografía destacan "+highlights.slice(0,3).join(", ")+". Son indicios visuales, no conclusiones sobre tu salud o tu tipo de piel. Montse puede contrastarlos durante una valoración profesional.";
 BY_ID("quality-badge").textContent="Geometría facial detectada con IA";
 BY_ID("quality-note").textContent="Interpretación estética orientativa · 7 categorías";
 const marks=BY_ID("report-markers");marks.replaceChildren();
 marks.classList.remove("has-selection");
 const zones = ["forehead", "leftCheek", "rightCheek", "underLeft", "underRight", "nose", "aroundLeft", "aroundRight"];
 zones.forEach(zone => {
  const p = m.points[zone];
  if (!p) return;
  const marker = document.createElement("span");
  marker.className = "marker";
  marker.dataset.zone = zone;
  marker.style.left = (clip(p.x, .07, .93) * 100) + "%";
  marker.style.top = (clip(p.y, .07, .93) * 100) + "%";
  marks.append(marker);
 });
}
async function analyzeSource(){
 const id=++runId;
 setStage("scan");
 BY_ID("scan-error").hidden=true;
 BY_ID("scan-beam").style.display="block";
 updatePhase(0);
 const scanCtx=BY_ID("scan-canvas").getContext("2d");
 scanCtx.drawImage(sourceCanvas,0,0,CROP_W,CROP_H);
 try{
  if(sourceCanvas.width<80||sourceCanvas.height<80)throw Error("La fotografía tiene una resolución demasiado baja.");
  const detector=await Promise.race([
   getLandmarker(),
   new Promise((_,reject)=>setTimeout(()=>reject(new Error("El modelo facial ha tardado demasiado en cargarse.")),30000))
  ]);
  if(id!==runId)return;
  const results=detector.detect(sourceCanvas);
  const faces=results.faceLandmarks||[];
  if(faces.length===0)throw Error("No se reconoce un rostro de frente. Acércate y utiliza luz suave sin filtros.");
  if(faces.length>1)throw Error("La fotografía contiene más de un rostro. Necesitamos una sola persona.");
  const imageLandmarks=faces[0];
  const cropLandmarks=autoCrop(imageLandmarks);
  landmarks=cropLandmarks;
  scanGeometry(cropLandmarks);
  measurements=inspectPixels(cropLandmarks);
  for(let i=1;i<6;i++){
   if(id!==runId)return;
   updatePhase(i);
   await sleep(DURATIONS[i]);
  }
  if(id!==runId)return;
  BY_ID("scan-progress").style.width="100%";
  BY_ID("scan-meter").setAttribute("aria-valuenow", "100");
  renderResults(measurements);
  showMarkers=true;
  highContrast=false;
  BY_ID("report-markers").style.display="block";
  BY_ID("report-canvas").style.filter="none";
  BY_ID("toggle-markers").textContent="Ocultar marcadores";
  BY_ID("toggle-contrast").textContent="Ver contraste";
  setStage("report");
 }catch(e){
  if(id!==runId)return;
  console.error("Visual analysis blocked:",e.message);
  errorScan("No hemos podido completar el escaneo.",e.message||"Prueba con otra foto bien iluminada.");
 }
}

BY_ID("skin-type-form").addEventListener("submit", event => {
  event.preventDefault();
  const answers = new FormData(event.currentTarget);
  const feel = answers.get("feel");
  const shine = answers.get("shine");
  const type = feel === "tight" && shine === "all" ? "sin un patrón claro"
    : shine === "all" ? "grasa" : shine === "tzone" ? "mixta"
    : feel === "tight" ? "seca" : "equilibrada";
  BY_ID("skin-type-result").textContent = "Perfil orientativo: " + type
    + ". Estimado a partir de tus hábitos de brillo y tirantez. Los hallazgos de la foto se presentan por separado.";
});

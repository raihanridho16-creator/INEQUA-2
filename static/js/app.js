const state = { type: "linear", result: null, history: [] };
const $ = (id) => document.getElementById(id);
const opLabel = {"<":"<", "<=":"≤", ">":">", ">=":"≥"};

function readInputs() {
  const a = Number($("inputA").value), b = Number($("inputB").value), c = Number($("inputC").value);
  if ($("inputA").value.trim()==="" || $("inputB").value.trim()==="" || $("inputC").value.trim()==="" ||
      !Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    throw new Error("Semua kolom harus diisi dengan angka yang valid.");
  }
  return {a,b,c,operator:$("operator").value};
}
function expressionText(data) {
  const body = `${data.a}x ${data.b < 0 ? "−" : "+"} ${Math.abs(data.b)}`;
  return state.type === "absolute" ? `|${body}| ${opLabel[data.operator]} ${data.c}` : `${body} ${opLabel[data.operator]} ${data.c}`;
}
function updatePreview() {
  $("equationPreview").innerHTML = state.type === "absolute" ? "|ax + b| <span>"+opLabel[$("operator").value]+"</span> c" : "ax + b <span>"+opLabel[$("operator").value]+"</span> c";
}
function showError(message) {
  $("errorMessage").textContent = message;
  $("errorMessage").classList.add("show");
}
function clearError() { $("errorMessage").textContent=""; $("errorMessage").classList.remove("show"); }

async function calculate() {
  clearError();
  let data;
  try { data = readInputs(); } catch(e) { showError(e.message); return; }
  const button = $("calculateBtn");
  button.disabled = true; button.textContent = "Menghitung...";
  try {
    const endpoint = state.type === "linear" ? "/api/solve/linear" : "/api/solve/absolute";
    const response = await fetch(endpoint, {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data)
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) throw new Error(payload.error || "Perhitungan gagal.");
    state.result = payload.result;
    renderResult(data, payload.result);
    addHistory(data, payload.result);
  } catch(e) {
    showError(e.message || "Tidak dapat terhubung ke server. Pastikan Flask berjalan.");
  } finally {
    button.disabled = false; button.innerHTML = "<span>✦</span> Hitung sekarang";
  }
}

function renderResult(data, result) {
  $("emptyState").classList.add("hidden");
  $("resultContent").classList.remove("hidden");
  $("resultStatus").textContent = "BERHASIL DIHITUNG";
  $("resultStatus").classList.add("ready");
  $("resultExpression").textContent = expressionText(data);
  $("resultHP").textContent = result.hp;
  $("stepsList").innerHTML = "";
  result.steps.forEach((step,i) => {
    const row = document.createElement("div");
    row.className = "step-row";
    const num = document.createElement("span"); num.className="step-number"; num.textContent=String(i+1);
    const text = document.createElement("div"); text.className="step-text"; text.textContent=step;
    row.append(num,text); $("stepsList").append(row);
  });
  $("numberlineNote").textContent = `Daerah penyelesaian: ${result.hp}. Bulatan penuh berarti batas termasuk; bulatan kosong berarti batas tidak termasuk.`;
  drawGraph(data,result);
  drawNumberLine(result.intervals);
  activateTab("steps");
  $("results").scrollIntoView({behavior:"smooth",block:"nearest"});
}

function activateTab(tab) {
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  $("tabSteps").classList.toggle("hidden",tab!=="steps");
  $("tabGraph").classList.toggle("hidden",tab!=="graph");
  $("tabNumberline").classList.toggle("hidden",tab!=="numberline");
  if(tab==="graph" && state.result) drawGraph(readInputs(),state.result);
  if(tab==="numberline" && state.result) drawNumberLine(state.result.intervals);
}
function resizeCanvas(canvas, height) {
  const rect=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(300,rect.width*dpr); canvas.height=height*dpr;
  const ctx=canvas.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w:canvas.width/dpr,h:height};
}

function getDisplayRange(intervals, padding=2) {
  const finite = [];
  intervals.forEach(iv => {
    if (iv.lower !== null && Number.isFinite(iv.lower)) finite.push(iv.lower);
    if (iv.upper !== null && Number.isFinite(iv.upper)) finite.push(iv.upper);
  });
  if (!finite.length) return [-10, 10];
  let lo=Math.min(...finite), hi=Math.max(...finite);
  if (lo===hi) { lo-=5; hi+=5; }
  const span=hi-lo;
  return [lo-padding*span/10, hi+padding*span/10];
}
function drawGraph(data,result) {
  const canvas=$("graphCanvas"); if(!canvas || $("tabGraph").classList.contains("hidden")) return;
  const [xMin,xMax]=getDisplayRange(result.intervals, 2);
  const {ctx,w,h}=resizeCanvas(canvas,270); ctx.clearRect(0,0,w,h);
  const pad={l:42,r:16,t:18,b:35};
  const fn=x=>state.type==="absolute"?Math.abs(data.a*x+data.b):data.a*x+data.b;
  const samples=[fn(xMin),fn(xMax),data.c,0];
  let yMin=Math.min(...samples), yMax=Math.max(...samples);
  if(yMin===yMax){yMin-=2;yMax+=2;}
  const extra=(yMax-yMin)*.18; yMin-=extra;yMax+=extra;
  const X=x=>pad.l+(x-xMin)/(xMax-xMin)*(w-pad.l-pad.r);
  const Y=y=>h-pad.b-(y-yMin)/(yMax-yMin)*(h-pad.t-pad.b);
  ctx.font="10px DM Sans"; ctx.strokeStyle="#eeedf4";ctx.fillStyle="#9693a5";ctx.lineWidth=1;
  const xStep=niceStep(xMax-xMin,6), yStep=niceStep(yMax-yMin,5);
  for(let x=Math.ceil(xMin/xStep)*xStep;x<=xMax;x+=xStep){
    ctx.beginPath();ctx.moveTo(X(x),pad.t);ctx.lineTo(X(x),h-pad.b);ctx.stroke();
    ctx.fillText(formatAxis(x),X(x)-8,h-10);
  }
  for(let y=Math.ceil(yMin/yStep)*yStep;y<=yMax;y+=yStep){
    ctx.beginPath();ctx.moveTo(pad.l,Y(y));ctx.lineTo(w-pad.r,Y(y));ctx.stroke();
    ctx.fillText(formatAxis(y),pad.l-30,Y(y)+3);
  }
  ctx.strokeStyle="#aaa7b8";ctx.lineWidth=1.3;
  if(yMin<=0&&yMax>=0){ctx.beginPath();ctx.moveTo(pad.l,Y(0));ctx.lineTo(w-pad.r,Y(0));ctx.stroke();}
  if(xMin<=0&&xMax>=0){ctx.beginPath();ctx.moveTo(X(0),pad.t);ctx.lineTo(X(0),h-pad.b);ctx.stroke();}
  // Tandai interval solusi tepat pada sumbu-x.
  result.intervals.forEach(iv=>{
    const lo=iv.lower===null?xMin:Math.max(xMin,iv.lower);
    const hi=iv.upper===null?xMax:Math.min(xMax,iv.upper);
    if(lo<=hi){
      ctx.strokeStyle="#b8a5ff";ctx.lineWidth=7;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(X(lo),Y(0));ctx.lineTo(X(hi),Y(0));ctx.stroke();
      [[iv.lower,iv.lower_closed],[iv.upper,iv.upper_closed]].forEach(([v,closed])=>{
        if(v===null||v<xMin||v>xMax)return;
        ctx.beginPath();ctx.arc(X(v),Y(0),5,0,Math.PI*2);
        ctx.fillStyle=closed?"#7047eb":"#fff";ctx.fill();
        ctx.strokeStyle="#7047eb";ctx.lineWidth=2;ctx.stroke();
      });
    }
  });
  // Kurva fungsi.
  ctx.strokeStyle="#7047eb";ctx.lineWidth=2.5;ctx.lineCap="round";ctx.beginPath();
  const steps=Math.max(150,Math.floor(w));
  for(let i=0;i<=steps;i++){
    const x=xMin+i/steps*(xMax-xMin), y=fn(x);
    i===0?ctx.moveTo(X(x),Y(y)):ctx.lineTo(X(x),Y(y));
  }
  ctx.stroke();
  // Garis horizontal pembanding.
  ctx.strokeStyle="#e69a43";ctx.setLineDash([5,4]);ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(pad.l,Y(data.c));ctx.lineTo(w-pad.r,Y(data.c));ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle="#7047eb";ctx.font="10px DM Sans";
  ctx.fillText(state.type==="absolute"?"y = |ax + b|":"y = ax + b",pad.l+5,pad.t+11);
  ctx.fillStyle="#d18a35";ctx.fillText("y = c",w-48,Math.max(12,Y(data.c)-7));
  ctx.fillStyle="#777489";ctx.fillText("Daerah HP pada sumbu x",pad.l+5,h-2);
}
function niceStep(range,target) {
  const raw=range/target, power=Math.pow(10,Math.floor(Math.log10(raw)));
  const fraction=raw/power;
  return (fraction<1.5?1:fraction<3.5?2:fraction<7.5?5:10)*power;
}
function formatAxis(value) {
  return Number(value.toPrecision(4)).toString();
}
function drawNumberLine(intervals) {
  const canvas=$("numberCanvas"); if(!canvas)return;
  const finite=[];
  intervals.forEach(iv=>{if(iv.lower!==null)finite.push(iv.lower);if(iv.upper!==null)finite.push(iv.upper);});
  let min,max;
  if(!finite.length){min=-10;max=10;}
  else{
    min=Math.min(...finite);max=Math.max(...finite);
    if(min===max){min-=5;max+=5;}
    const pad=(max-min)*.22;min-=pad;max+=pad;
  }
  const {ctx,w,h}=resizeCanvas(canvas,145);ctx.clearRect(0,0,w,h);
  const left=27,right=w-27,y=57;
  const X=x=>left+(x-min)/(max-min)*(right-left);
  const step=niceStep(max-min,8);
  ctx.strokeStyle="#b9b6c5";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
  ctx.fillStyle="#9693a5";ctx.font="10px DM Sans";ctx.textAlign="center";
  for(let x=Math.ceil(min/step)*step;x<=max;x+=step){
    ctx.beginPath();ctx.moveTo(X(x),y-4);ctx.lineTo(X(x),y+4);ctx.stroke();
    ctx.fillText(formatAxis(x),X(x),y+21);
  }
  if(!intervals.length){
    ctx.fillStyle="#c34c60";ctx.font="bold 12px DM Sans";ctx.fillText("∅  Tidak ada solusi",w/2,112);
    ctx.textAlign="left";return;
  }
  intervals.forEach(iv=>{
    const lo=iv.lower===null?min:Math.max(min,iv.lower);
    const hi=iv.upper===null?max:Math.min(max,iv.upper);
    if(lo>max||hi<min)return;
    ctx.strokeStyle="#7047eb";ctx.lineWidth=5;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(X(lo),y);ctx.lineTo(X(hi),y);ctx.stroke();
    ctx.fillStyle="#7047eb";
    if(iv.lower===null){ctx.beginPath();ctx.moveTo(left-2,y);ctx.lineTo(left+8,y-6);ctx.lineTo(left+8,y+6);ctx.fill();}
    if(iv.upper===null){ctx.beginPath();ctx.moveTo(right+2,y);ctx.lineTo(right-8,y-6);ctx.lineTo(right-8,y+6);ctx.fill();}
    [[iv.lower,iv.lower_closed],[iv.upper,iv.upper_closed]].forEach(([v,closed])=>{
      if(v===null||v<min||v>max)return;
      ctx.beginPath();ctx.arc(X(v),y,5.5,0,Math.PI*2);
      ctx.fillStyle=closed?"#7047eb":"#fff";ctx.fill();
      ctx.strokeStyle="#7047eb";ctx.lineWidth=2;ctx.stroke();
    });
  });
  ctx.textAlign="left";ctx.fillStyle="#9693a5";ctx.font="9px DM Sans";
  ctx.fillText(`Rentang tampilan ${formatAxis(min)} sampai ${formatAxis(max)}`,left,132);
}

function addHistory(data,result) {
  const item={expression:expressionText(data),hp:result.hp,type:state.type,time:new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})};
  state.history.unshift(item);state.history=state.history.slice(0,5);renderHistory();
}
function renderHistory(){
  const list=$("historyList");list.innerHTML="";
  if(!state.history.length){list.innerHTML='<div class="history-empty">Belum ada riwayat perhitungan.</div>';return;}
  state.history.forEach(item=>{
    const row=document.createElement("div");row.className="history-item";
    const left=document.createElement("div"),right=document.createElement("div");
    const title=document.createElement("b");title.textContent=item.expression;
    const meta=document.createElement("small");meta.textContent=(item.type==="linear"?"Linear":"Nilai mutlak")+" · "+item.time;
    const hp=document.createElement("div");hp.className="history-hp";hp.textContent=item.hp;
    left.append(title,meta);right.append(hp);row.append(left,right);list.append(row);
  });
}
function resetForm(){
  $("inputA").value="";$("inputB").value="";$("inputC").value="";$("operator").value="<";
  state.result=null;clearError();$("emptyState").classList.remove("hidden");$("resultContent").classList.add("hidden");
  $("resultStatus").textContent="MENUNGGU INPUT";$("resultStatus").classList.remove("ready");updatePreview();
}
document.querySelectorAll(".type-option").forEach(btn=>btn.addEventListener("click",()=>{
  state.type=btn.dataset.type;document.querySelectorAll(".type-option").forEach(b=>b.classList.toggle("selected",b===btn));updatePreview();
}));
document.querySelectorAll(".example-chip").forEach(btn=>btn.addEventListener("click",()=>{
  state.type=btn.dataset.example;
  document.querySelectorAll(".type-option").forEach(b=>b.classList.toggle("selected",b.dataset.type===state.type));
  $("inputA").value=btn.dataset.a;$("inputB").value=btn.dataset.b;$("operator").value=btn.dataset.op;$("inputC").value=btn.dataset.c;updatePreview();
}));
$("operator").addEventListener("change",updatePreview);
$("calculateBtn").addEventListener("click",calculate);
$("resetBtn").addEventListener("click",resetForm);
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>activateTab(btn.dataset.tab)));
$("clearHistory").addEventListener("click",()=>{state.history=[];renderHistory();});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-item").forEach(link=>link.addEventListener("click",()=>$("sidebar").classList.remove("open")));
window.addEventListener("resize",()=>{if(state.result){drawGraph(readInputs(),state.result);drawNumberLine(state.result.intervals);}});
updatePreview();

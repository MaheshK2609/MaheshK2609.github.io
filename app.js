(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const projects=[
{title:'CAN-to-Ethernet Diagnostic Gateway',category:'connectivity',label:'AUTOMOTIVE · FINAL-YEAR PROJECT',desc:'Two-node CAN network for vehicle parameter monitoring with an Ethernet-connected dashboard.',tags:['STM32F446RE','CAN 500 kbit/s','W5500','SPI'],kind:'can',arch:'Sensors → STM32 CAN sender → CAN bus → STM32 gateway → W5500 → Flask dashboard',details:['Implemented a dual-node classic CAN network with SN65HVD230 transceivers, interrupt-driven FIFO0 reception and CAN identifier filtering.','Interfaced BMP280 and DS18B20 sensors and generated demonstration speed/RPM values using an ADC potentiometer.','Sent telemetry over W5500 Ethernet and added timestamp-based stale-data detection.']},
{title:'Adaptive PI Pressure Control',category:'control',label:'INDUSTRIAL AUTOMATION',desc:'Adaptive gain tuning for solenoid-based pressure regulation with live monitoring and rollback.',tags:['STM32','Modbus RTU','RS-485','Python'],kind:'pid',arch:'Pressure sensor → STM32 PI controller → solenoid valves → pressure output; RS-485 → monitoring GUI',details:['Designed pressure regulation using an STM32 and proportional inlet/exhaust valves.','Developed Python-based adaptive PI gain optimization and a PyQt monitoring interface.','Considered valve saturation, nonlinear behavior, stability and rollback to reliable gains.']},
{title:'Mixed-Criticality Vehicle Safety',category:'control',label:'REAL-TIME SYSTEMS',desc:'FreeRTOS scheduling that protects obstacle detection and braking under CPU overload.',tags:['FreeRTOS','CMSIS-RTOS v2','STM32F4','Event flags'],kind:'rtos',arch:'IR obstacle sensor → event flag → high-priority BrakeTask → motor / buzzer; Monitor → critical mode',details:['Implemented priority-based preemptive scheduling, event flags and mutex-protected UART logging.','Designed overload handling to suspend non-critical tasks when CPU load exceeds approximately 80%.','Used a 50 ms brake-task period to prioritize safety-related responsiveness.']},
{title:'Bare-Metal Peripheral Drivers',category:'firmware',label:'REGISTER-LEVEL DEVELOPMENT',desc:'Low-level STM32 peripheral drivers developed without relying on HAL for register access.',tags:['C','GPIO','EXTI','TIM','UART','ADC'],kind:'gpio',arch:'Application code → volatile memory-mapped registers → MCU peripheral → external device',details:['Implemented GPIO, EXTI, SysTick, UART, TIM, PWM and ADC drivers.','Built interrupt-driven firmware for STM32F446RE and STM32F407VGT6.','Validated firmware with physical STM32 hardware and Renode using Ubuntu, VS Code and ARM GCC.']},
{title:'Smart Dustbin IoT System',category:'iot',label:'CONNECTED EMBEDDED SYSTEM',desc:'Sensor-based waste monitoring with non-blocking timing, MQTT telemetry and dashboard.',tags:['ESP8266','MQTT','HC-SR04','DHT11'],kind:'iot',arch:'Ultrasonic + DHT11 → ESP8266 firmware → Wi-Fi / MQTT → dashboard',details:['Designed sensor sampling, servo lid and output control.','Developed timer-based non-blocking operation and network reconnection logic with offline buffering.','Prepared a simulation-based capstone implementation, dashboard and reliability documentation.']},
{title:'AgriSafe Edge-AI Storage Monitor',category:'iot',label:'MULTIMODAL RESEARCH',desc:'Early warning system for post-harvest spoilage detection in onion storage warehouses.',tags:['ESP8266','SGP30','DHT11','Edge AI'],kind:'agri',arch:'Gas + climate sensors and ESP32-CAM → sensor fusion → alerts and ventilation',details:['Contributed embedded programming and sensor/actuator interfacing with ESP8266, SGP30 and DHT11.','Integrated relay, fan, buzzer and LED control into the multimodal system.','Collaborated on a submitted research manuscript documenting the physical validation.']}
];
const projectRepos={"can":["https://github.com/MaheshK2609/STM32-CAN-Ethernet-Diagnostic-Gateway"],"rtos":["https://github.com/MaheshK2609/STM32-FreeRTOS-Mixed-Criticality-Safety-System"],"gpio":["https://github.com/MaheshK2609/STM32-Baremetal-Peripheral-Drivers"],"iot":["https://github.com/MaheshK2609/Smart-Dustbin-ESP8266-Level-4","https://github.com/MaheshK2609/Smart-Dustbin","https://github.com/MaheshK2609/Smart-Dustbin-ESP8266-Level-2","https://github.com/MaheshK2609/Smart-Dustbin-ESP8266-Level-3"]};
const skillData=[
 ['code','Embedded C','Register access, pointers, bitwise operations and interrupt-safe firmware.'],
 ['mcu','Microcontrollers','STM32F4 Discovery, Nucleo F446RE, ESP32, ESP8266 and Arduino.'],
 ['driver','Bare-metal drivers','Memory-mapped I/O, GPIO, EXTI, SysTick, UART, TIM and ADC.'],
 ['analog','Analog sensing & ADC','Sensor interfacing, ADC sampling, pressure and temperature measurements.'],
 ['digital','Digital timing & PWM','Hardware timers, PWM, interrupts and non-blocking timing.'],
 ['rtos','Real-time systems','FreeRTOS, CMSIS-RTOS v2, task priorities, event flags and mutexes.'],
 ['bus','Communication protocols','UART, I²C, SPI, classic CAN, 1-Wire and Modbus RTU / RS-485.'],
 ['iot','Connected embedded systems','Wi-Fi, MQTT, W5500 Ethernet, telemetry, JSON and dashboards.'],
 ['control','Feedback control','Adaptive PI tuning, solenoid-based pressure regulation and MATLAB/Simulink.'],
 ['linux','Linux & build tools','Ubuntu / WSL, Bash, ARM GCC, Git and VS Code.'],
 ['sim','Simulation & debugging','Renode Emulator, Proteus, hardware testing and firmware validation.'],
 ['tools','Development environments','STM32CubeIDE, Keil µVision, Arduino IDE and VS Code.']
];
const board=$('#board'), ctx=board.getContext('2d');
const BW=board.width,BH=board.height,chip={x:269,y:168,w:222,h:194};
const pins=[];
const sideNames={
 left:['ADC0','ADC1','TIM2_CH1','EXTI','USART2_TX','USART2_RX','I2C1_SCL','I2C1_SDA'],
 top:['VDD','SWDIO','SWCLK','NRST','HSE_IN','HSE_OUT','VSS','BOOT0'],
 bottom:['SPI1_SCK','SPI1_MISO','SPI1_MOSI','SPI1_NSS','CAN1_RX','CAN1_TX','PWM','VSS']
};
function typeFor(name){
 if(name.startsWith('ADC'))return 'adc';
 if(name==='NRST')return 'reset';
 if(['VDD','VSS','BOOT0'].includes(name))return 'power';
 if(name.startsWith('TIM')||name==='PWM'||name.startsWith('HSE'))return 'timer';
 if(name==='EXTI')return 'interrupt';
 return 'bus';
}
// Route each side in a dedicated fan-out corridor. Every bend is 45°,
 // every pad and through-hole has the same pitch, and opposite sides mirror.
for(let i=0;i<8;i++){
 const py=chip.y+20+i*22,ey=111+i*44,px=chip.x+20+i*26,ex=205+i*50;
 for(const side of ['left','right']){
  const dir=side==='left'?-1:1,edge=dir<0?chip.x:chip.x+chip.w;
  const elbow=edge+dir*55,endX=dir<0?68:BW-68;
  const name=dir<0?sideNames.left[i]:'PA'+i;
  pins.push({
   name,type:dir<0?typeFor(name):'gpio',...(dir>0?{bit:i}:{}),side,
   points:[[edge+dir*16,py],[elbow,py],[elbow+dir*Math.abs(ey-py),ey],[endX,ey]],
   pad:[dir<0?edge-16:edge,py-4,16,8]
  });
 }
 for(const side of ['top','bottom']){
  const dir=side==='top'?-1:1,edge=dir<0?chip.y:chip.y+chip.h;
  const elbow=edge+dir*33,endY=dir<0?37:BH-37,name=sideNames[side][i];
  pins.push({
   name,type:typeFor(name),side,
   points:[[px,edge+dir*16],[px,elbow],[ex,elbow+dir*Math.abs(ex-px)],[ex,endY]],
   pad:[px-4,dir<0?edge-16:edge,8,16]
  });
 }
}
const adcReadings=new Map();
let heroValue=0x24,heroTimer=null,hoverPin=null,selectedPin=null,mouse=null,chipHover=false,animationId=null,keyboardIndex=-1;
const HERO_STEP_MS=250,SIGNAL_TRAVEL_MS=420,SIGNAL_PULSE_MS=1260;
let heroCompleted=false;
const pulses=new Map(),logs=[],motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const orange='#ff8958',bright='#fff0d6';
function hex(v){return '0x'+v.toString(16).toUpperCase().padStart(2,'0')}
function log(message){logs.push(message);const root=$('#hero-console');root.replaceChildren(...logs.slice(-3).map((msg,i,arr)=>{const row=document.createElement('div');row.className=i===arr.length-1?'latest':'';row.textContent='› '+msg;return row}));}
function path(points,color,width=1.5,blur=0){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=color;ctx.shadowBlur=blur;ctx.stroke();ctx.shadowBlur=0;}
// Precompute arc lengths so the luminous wave follows every bend at constant speed.
for(const p of pins){
 let distance=0;
 p.segments=p.points.slice(1).map((end,i)=>{
  const start=p.points[i],length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const seg={start,end,from:distance,length};distance+=length;return seg;
 });
 p.length=distance;
}
// Small, crisp orange specks match the board's existing grid dots.
const GRID_DOT_SIZE=1.7;
const particles=Array.from({length:120},(_,i)=>({
 x:8+11*(3+(i*17)%Math.floor((BW-76)/11)),
 y:(i*.61803398875)%1,
 speed:25+(i*13%19), size:GRID_DOT_SIZE,
 opacity:.80+(i*11%19)*.011
}));
let particleTime=0,lastBoardTime=null,boardVisible=true;
function drawParticles(now){
 // Decorative motion is independent of the GPIO timer.
 if(motion&&lastBoardTime!==null)particleTime+=Math.min(65,Math.max(0,now-lastBoardTime));
 lastBoardTime=motion?now:null;
 for(const p of particles){
  const u=(p.y+particleTime*p.speed/(1000*(BH-40)))%1;
  const y=BH-20-u*(BH-40);
  const fade=Math.min(1,u/.13,(1-u)/.13);
  const alpha=p.opacity*fade*fade*(3-2*fade);
  if(alpha<.02)continue;
  ctx.fillStyle='rgba(255,165,100,'+alpha.toFixed(3)+')';
  ctx.fillRect(p.x-p.size/2,y-p.size/2,p.size,p.size);
 }
}
function drawSignal(p,now){
 const elapsed=pulses.has(p)?now-pulses.get(p):now+(p.bit??0)*53;
 const phase=((elapsed%SIGNAL_TRAVEL_MS)+SIGNAL_TRAVEL_MS)%SIGNAL_TRAVEL_MS/SIGNAL_TRAVEL_MS;
 // A broad tapered band enters at the chip and exits at the via, never a moving dot.
 const center=phase*1.52-.26;
 function alpha(t){const z=(t-center)/(t<center?.16:.095);return Math.exp(-.5*z*z)}
 for(const seg of p.segments){
  const lo=seg.from/p.length,hi=(seg.from+seg.length)/p.length;
  if(hi<center-.48||lo>center+.29)continue;
  const [x1,y1]=seg.start,[x2,y2]=seg.end;
  const halo=ctx.createLinearGradient(x1,y1,x2,y2),core=ctx.createLinearGradient(x1,y1,x2,y2);
  // Include the peak and sample the taper on either side of it.
  const stops=[0, .125,.25,.375,.5,.625,.75,.875,1];
  const peak=(center-lo)/(hi-lo);if(peak>0&&peak<1)stops.push(peak);
  stops.sort((a,b)=>a-b);
  for(const t of stops){
   const a=alpha(lo+(hi-lo)*t);
   halo.addColorStop(t,'rgba(255,109,53,'+(a*.31).toFixed(3)+')');
   core.addColorStop(t,'rgba(255,205,155,'+(a*.92).toFixed(3)+')');
  }
  ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
  ctx.strokeStyle=halo;ctx.lineWidth=7;ctx.shadowColor='#ff854e';ctx.shadowBlur=9;ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle=core;ctx.lineWidth=2.5;ctx.stroke();
 }
 ctx.lineCap='round';
}
function pinOn(p,now){return p.type==='gpio'?Boolean(heroValue&(1<<p.bit)):pulses.has(p)&&now-pulses.get(p)<SIGNAL_PULSE_MS}
// Cache the unlit grid once; ambient particles can render at refresh rate
// without repainting thousands of static dots on every frame.
const gridCanvas=document.createElement('canvas');
gridCanvas.width=BW;gridCanvas.height=BH;
const gridCtx=gridCanvas.getContext('2d');
const gridGradient=gridCtx.createRadialGradient(BW*.50,BH*.46,35,BW*.50,BH*.46,420);
gridGradient.addColorStop(0,'#191716');gridGradient.addColorStop(1,'#0e0e0e');
gridCtx.fillStyle=gridGradient;gridCtx.fillRect(0,0,BW,BH);
gridCtx.fillStyle='#302923';
for(let y=8;y<BH;y+=11)for(let x=8;x<BW;x+=11){
 gridCtx.fillRect(x-GRID_DOT_SIZE/2,y-GRID_DOT_SIZE/2,GRID_DOT_SIZE,GRID_DOT_SIZE);
}
function drawBoard(now=performance.now()){
 ctx.drawImage(gridCanvas,0,0);
 // Only redraw the local hover halo over the static grid.
 if(mouse){
  const radius=182;
  const x0=Math.max(8,8+11*Math.ceil((mouse.x-radius-8)/11));
  const y0=Math.max(8,8+11*Math.ceil((mouse.y-radius-8)/11));
  for(let y=y0;y<BH&&y<mouse.y+radius;y+=11)for(let x=x0;x<BW&&x<mouse.x+radius;x+=11){
   const amp=Math.max(0,1-Math.hypot(x-mouse.x,y-mouse.y)/radius);
   const warm=amp*amp;if(warm<=.025)continue;
   ctx.fillStyle='rgba(255,137,88,'+(.15+warm*.80)+')';
   const size=GRID_DOT_SIZE+warm*2.7;ctx.fillRect(x-size/2,y-size/2,size,size);
  }
 }
 drawParticles(now);
 // board silkscreen and mounting points
 ctx.strokeStyle='#423b35';ctx.lineWidth=1;ctx.strokeRect(20,20,BW-40,BH-40);
 for(const [x,y] of [[23,23],[BW-23,23],[23,BH-23],[BW-23,BH-23]]){ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.fillStyle='#171514';ctx.fill();ctx.strokeStyle='#65564c';ctx.stroke()}
 for(const p of pins){
  const isOn=pinOn(p,now),focused=p===hoverPin||(!hoverPin&&!chipHover&&p===selectedPin),active=isOn||focused;
  const color=p===hoverPin?bright:isOn?'#c67c51':focused?'#dca47e':'#615750';
  path(p.points,color,focused?2.8:isOn?2.5:1.7,active?isOn?5:4:0);
  const [ex,ey]=p.points[p.points.length-1];ctx.beginPath();ctx.arc(ex,ey,active?5:4,0,Math.PI*2);ctx.fillStyle=isOn?orange:focused?'#d5956a':'#171513';ctx.shadowColor=orange;ctx.shadowBlur=isOn?7:0;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=focused?bright:isOn?'#ffd5b4':'#71655e';ctx.lineWidth=active?1.5:1;ctx.stroke();
  // Names are revealed in the tooltip and inspector, not printed on the PCB.
  const [px,py,pw,ph]=p.pad;ctx.fillStyle=focused?'#fff1dc':isOn?'#ff9b6b':p.type==='power'?'#a47c5f':'#89827c';ctx.fillRect(px,py,pw,ph);
  if(motion&&isOn&&(heroTimer!==null||pulses.has(p)))drawSignal(p,now);
 }
 const {x,y,w,h}=chip;ctx.shadowColor=chipHover?'#ff8958':'#000';ctx.shadowBlur=chipHover?19:18;ctx.fillStyle='#1b1b1b';ctx.beginPath();ctx.roundRect(x,y,w,h,9);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=chipHover?orange:'#69625d';ctx.lineWidth=1.6;ctx.stroke();
 ctx.strokeStyle='#38322d';ctx.strokeRect(x+9,y+9,w-18,h-18);
 ctx.beginPath();ctx.arc(x+22,y+22,4,0,Math.PI*2);ctx.fillStyle=chipHover?orange:'#aaa299';ctx.fill();
 ctx.textAlign='center';ctx.fillStyle='#f7f4f1';ctx.font='bold 35px monospace';ctx.fillText('STM32',x+w/2,y+68);ctx.fillStyle='#ada6a0';ctx.font='15px monospace';ctx.fillText('F446RE / Cortex-M4',x+w/2,y+95);
 ctx.fillStyle=orange;ctx.font='bold 22px monospace';ctx.fillText(hex(heroValue),x+w/2,y+132);
 ctx.font='12px monospace';ctx.fillStyle=chipHover?'#ffe5d0':'#d6906d';ctx.fillText(heroTimer?'CLICK TO HALT':heroCompleted?'CLICK TO RESTART':'CLICK TO RUN',x+w/2,y+160);ctx.textAlign='left';
}
function frame(now){
 animationId=null;
 if(!boardVisible||document.hidden){lastBoardTime=null;return}
 for(const [p,t] of pulses)if(now-t>=SIGNAL_PULSE_MS)pulses.delete(p);
 // Background drift stays at the browser refresh rate, even with the cursor away.
 drawBoard(now);
 if(motion||pulses.size)schedule();
}
function schedule(){if(animationId===null&&boardVisible&&!document.hidden)animationId=requestAnimationFrame(frame)}
function syncBoardVisibility(){
 if(!boardVisible||document.hidden){
  if(animationId!==null)cancelAnimationFrame(animationId);
  animationId=null;lastBoardTime=null;
 }else schedule();
}
if('IntersectionObserver' in window){
 const boardObserver=new IntersectionObserver(entries=>{
  boardVisible=entries[0].isIntersecting;syncBoardVisibility();
 });
 boardObserver.observe(board);
}
document.addEventListener('visibilitychange',syncBoardVisibility);
function gpioRender(){
 $('#hero-hex').textContent=hex(heroValue);$('#hero-binary').textContent='0b'+heroValue.toString(2).padStart(8,'0');
 $$('#hero-pin-values button').forEach(b=>{const bit=+b.dataset.pin,enabled=Boolean(heroValue&(1<<bit));b.classList.toggle('on',enabled);b.setAttribute('aria-pressed',String(enabled));b.title='PA'+bit+' '+(enabled?'HIGH':'LOW')});
 schedule();
}
function adcVoltage(p){return Math.max(0,Math.min(3.3,(hoverPin===p&&mouse?1-mouse.y/BH:0.5)*3.3))}
function description(p){
 if(p.type==='gpio'){const high=!!(heroValue&(1<<p.bit));return (high?'HIGH · 3.3 V':'LOW · 0 V')+' · Click to '+(high?'clear':'set')+' this output bit.'}
 if(p.type==='adc'){const v=hoverPin===p?adcVoltage(p):adcReadings.get(p)??1.65;return v.toFixed(2)+' V · ADC sample '+Math.round(v/3.3*4095)+'/4095. Click to sample.'}
 if(p.type==='reset')return 'Active-low reset · Click to clear the simulated output register.';
 if(p.type==='power')return p.name==='VDD'?'3.3 V supply rail · Simulated.':p.name==='BOOT0'?'Boot-mode selection · Illustrative signal.':'Ground reference · 0 V.';
 if(p.type==='timer')return 'Clock / timer signal · Click to generate a simulated pulse.';
 if(p.type==='interrupt')return 'External interrupt · Click to simulate an edge event.';
 return 'Peripheral communication · Click to transmit a simulated signal.';
}
function inspect(p,showTooltip=false){const title=$('#inspect-name'),desc=$('#inspect-description'),tip=$('#pin-tooltip');if(!p){title.textContent='SIGNAL INSPECTOR';desc.textContent='Hover a trace to inspect GPIO, ADC or communication signals. Click to interact.';tip.hidden=true;return}
 title.textContent=p.name;desc.textContent=description(p);$('#pin-title').textContent=p.name;$('#pin-description').textContent=description(p);tip.hidden=!showTooltip;if(showTooltip){tip.classList.toggle('lower',mouse&&mouse.y<BH*.55);tip.classList.toggle('left',mouse&&mouse.x>BW*.5);}
}
function distToSegment(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)}
function hit(x,y){let best=null,min=15;for(const p of pins){for(let i=1;i<p.points.length;i++){const d=distToSegment(x,y,p.points[i-1],p.points[i]);if(d<min){min=d;best=p}}}return best}
function boardLocation(evt){const r=board.getBoundingClientRect();return {x:(evt.clientX-r.left)*BW/r.width,y:(evt.clientY-r.top)*BH/r.height}}
function isChip(loc){return loc.x>=chip.x&&loc.x<=chip.x+chip.w&&loc.y>=chip.y&&loc.y<=chip.y+chip.h}
function stopCounter(message='Counter halted. GPIO outputs retained.',completed=false){
 if(heroTimer!==null)clearInterval(heroTimer);
 heroTimer=null;heroCompleted=completed;pulses.clear();
 $('#hero-run').textContent=completed?'Restart':'Run demo';
 $('#hero-state').innerHTML=completed?'<i></i> COMPLETE':'<i></i> IDLE';
 $('#hero-state').classList.remove('running');log(message);schedule();
}
function toggleCounter(){
 if(heroTimer!==null){stopCounter();return}
 heroCompleted=false;heroValue=0;pulses.clear();gpioRender();
 $('#hero-run').textContent='Halt';$('#hero-state').innerHTML='<i></i> RUNNING';$('#hero-state').classList.add('running');
 log('8-bit counter started · one cycle');
 heroTimer=setInterval(()=>{
  heroValue=(heroValue+1)&255;gpioRender();
  if(hoverPin?.type==='gpio')inspect(hoverPin,!$('#pin-tooltip').hidden);
  if(heroValue===0)stopCounter('Cycle complete · 256 steps · click Restart to run again.',true);
 },HERO_STEP_MS);
 schedule();
}
function activatePin(p){if(!p)return;
 if(p.type==='gpio'){if(heroTimer)stopCounter('Counter stopped for manual GPIO control.');heroValue^=1<<p.bit;if(heroValue&(1<<p.bit))pulses.set(p,performance.now());else pulses.delete(p);gpioRender();log(p.name+' = '+((heroValue&(1<<p.bit))?'HIGH':'LOW')+' · ODR '+hex(heroValue))}
 else if(p.type==='reset'){if(heroTimer)stopCounter('Counter stopped by NRST.');heroValue=0;gpioRender();log('NRST asserted · ODR cleared')}
 else if(p.type==='adc'){adcReadings.set(p,adcVoltage(p));pulses.set(p,performance.now());log(p.name+' sampled · '+description(p).split(' · ')[0])}
 else if(p.type==='power')log(p.name+' · '+description(p))
 else{pulses.set(p,performance.now());log(p.name+' · '+(p.type==='interrupt'?'interrupt triggered':p.type==='timer'?'pulse generated':'signal transmitted'))}
 selectedPin=p;inspect(p,!!mouse);schedule();
}
board.addEventListener('pointermove',e=>{mouse=boardLocation(e);hoverPin=hit(mouse.x,mouse.y);chipHover=isChip(mouse);board.style.cursor=hoverPin||chipHover?'pointer':'crosshair';inspect(hoverPin||selectedPin,Boolean(hoverPin));schedule()});
board.addEventListener('pointerleave',()=>{mouse=null;hoverPin=null;chipHover=false;inspect(selectedPin);schedule()});
board.addEventListener('click',e=>{const pos=boardLocation(e);if(isChip(pos)){toggleCounter();return}const p=hit(pos.x,pos.y);if(p){activatePin(p)}});
board.addEventListener('keydown',e=>{if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();const delta=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;keyboardIndex=(keyboardIndex+delta+pins.length)%pins.length;selectedPin=pins[keyboardIndex];inspect(selectedPin);schedule()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();selectedPin?activatePin(selectedPin):toggleCounter()}});
$('#hero-pin-values').innerHTML=Array.from({length:8},(_,i)=>'<button class="mini-led" data-pin="'+(7-i)+'" aria-pressed="false" aria-label="Toggle PA'+(7-i)+'"><span></span><small>'+(7-i)+'</small></button>').join('');
$$('#hero-pin-values button').forEach(b=>{const p=pins.find(p=>p.type==='gpio'&&p.bit===+b.dataset.pin);b.addEventListener('click',()=>activatePin(p));b.addEventListener('pointerenter',()=>{hoverPin=p;inspect(p);schedule()});b.addEventListener('pointerleave',()=>{hoverPin=null;inspect(selectedPin);schedule()});b.addEventListener('focus',()=>{hoverPin=p;inspect(p);schedule()});b.addEventListener('blur',()=>{hoverPin=null;inspect(selectedPin);schedule()})});
$('#hero-run').onclick=toggleCounter;log('STM32 signal map ready.');log('GPIOA ODR initialized to '+hex(heroValue));gpioRender();

// Lightweight canvas illustrations: each card idles in grey and animates only on interaction.
function art(canvas,active=false){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const accent=active?'#ff9564':'#9b938c',dim='#504942',muted='#b3aaa2';
 g.clearRect(0,0,w,h);g.fillStyle='#121110';g.fillRect(0,0,w,h);
 g.fillStyle='#302925';for(let x=10;x<w;x+=15)for(let y=10;y<h;y+=15)g.fillRect(x,y,1,1);
 function label(s,x,y,color=muted,size=12,weight='normal'){g.fillStyle=color;g.font=weight+' '+size+'px monospace';g.textAlign='left';g.fillText(s,x,y)}
 function line(points,color=accent,width=2,dash=[]){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.setLineDash(dash);g.stroke();g.setLineDash([])}
 function rect(x,y,w,h,color=accent){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function box(x,y,w,h,title,sub){g.fillStyle=active?'#201815':'#1b1a19';g.fillRect(x,y,w,h);g.strokeStyle=active?'#8b5135':'#554b45';g.strokeRect(x+.5,y+.5,w-1,h-1);label(title,x+9,y+20,active?'#ffd1b5':'#e2dcd6',13,'bold');if(sub)label(sub,x+9,y+36,muted,10)}
 function wave(x,y,w,amp,phase,kind,color=accent){const pts=[];for(let i=0;i<=w;i+=2){const t=i/w*4+phase;const v=kind==='digital'?(Math.floor(t*2)%2===0?1:-1):Math.sin(t*Math.PI*2);pts.push([x+i,y-v*amp])}line(pts,color,2)}
 function meter(x,y,w,height,levels){levels.forEach((v,i)=>{const step=w/levels.length;rect(x+i*step+2,y+height-height*v,Math.max(3,step-5),height*v,accent)})}
 return {g,w,h,accent,dim,muted,label,line,rect,box,wave,meter};
}
function drawSkill(c,kind,t=0,active=false){
 const {g,w,h,accent,dim,muted,label,line,rect,box,wave,meter}=art(c,active);
 const phase=active?t/1100:0,shift=active?Math.floor(t/330):0;
 line([[18,76],[w-18,76]],'#423a35',1);
 const title=(s)=>label(s,18,17,active?'#ffbd99':'#938a83',11,'bold');
 if(kind==='analog'){
  title('ANALOG INPUT / ADC');
  line([[17,49],[w-17,49]],dim,1,[3,6]);wave(18,49,w-36,19,phase,'analog');
  for(let i=0;i<12;i++){let x=18+i*(w-36)/12,y=49-19*Math.sin((i/12*4+phase)*Math.PI*2);rect(x-1,y-1,3,3,accent)}
 }else if(kind==='digital'){
  title('PWM / TIMER OUTPUT');
  const pts=[];let duty=.45;for(let x=0;x<=w-36;x+=1){const high=((x/73+phase)%1)<duty;pts.push([18+x,high?28:65])}line(pts,accent,2);line([[18,65],[w-18,65]],dim,1,[2,6]);
 }else if(kind==='code'){
  title('EMBEDDED C / BIT OPERATIONS');
  label('GPIOA->ODR ^= (1U << n);',18,43,active?'#ffd2b4':'#aaa39d',14);
  const value=(0x2c+shift)&255;for(let i=0;i<8;i++){const on=value&(1<<(7-i));rect(18+i*34,55,26,16,on?accent:'#38332f');label(on?'1':'0',27+i*34,67,on?'#131110':'#98918a',12)}
 }else if(kind==='mcu'){
  title('MCU / PERIPHERAL BUS');
  box(126,26,100,45,'CORTEX-M','STM32');for(let i=0;i<4;i++){const y=33+i*10;line([[18,y],[126,y]],(i+shift)%4===0?accent:dim,2);line([[226,y],[w-18,y]],(i+shift)%3===0?accent:dim,2)}
 }else if(kind==='driver'){
  title('REGISTER / MEMORY-MAPPED I/O');
  label('0x40020014',18,43,accent,15,'bold');line([[18,51],[w-18,51]],dim,1);for(let i=0;i<8;i++){rect(18+i*37,57,30,13,(i+shift)%4===0?accent:dim)}
 }else if(kind==='rtos'){
  title('TASK SCHEDULING / TIMELINE');
  ['HIGH','MID','LOW'].forEach((s,i)=>{const y=27+i*15;label(s,18,y+10,muted,10);for(let k=0;k<5;k++)rect(68+k*52+i*7,y,18+(k+i)%3*6,9,(k+shift+i)%4===0?accent:dim)});const x=68+(phase%1)*260;line([[x,24],[x,72]],accent,1);
 }else if(kind==='bus'){
  title('UART / SPI / I²C / CAN');
  for(let lane=0;lane<2;lane++){const pts=[];for(let x=0;x<=w-36;x++)pts.push([18+x,29+lane*28+((Math.floor((x+phase*55)/(lane?19:33))%2)?9:-5)]);line(pts,lane?muted:accent,1.7)}
 }else if(kind==='iot'){
  title('SENSOR / NETWORK TELEMETRY');
  box(18,27,92,43,'SENSOR','sample');box(w-111,27,93,43,'MQTT','publish');line([[110,48],[w-111,48]],dim,2);
  const x=111+(phase%1)*(w-234);rect(x,46,14,4,accent);
 }else if(kind==='control'){
  title('PI / CLOSED-LOOP CONTROL');
  line([[18,39],[w-18,39]],dim,1,[5,5]);const pts=[];for(let x=0;x<=w-36;x+=2)pts.push([18+x,69-30*(1-Math.exp(-x/45))+6*Math.sin(x/16)*Math.exp(-x/70)]);line(pts,accent,2);const x=18+(phase%1)*(w-36);line([[x,25],[x,73]],active?accent:dim,1)
 }else if(kind==='linux'){
  title('LINUX / TERMINAL');
  label('$ arm-none-eabi-gcc',18,40,accent,14);label('build main.c   [ OK ]',18,63,muted,13);if(!active||shift%2===0)rect(213,53,9,12,accent);
 }else if(kind==='sim'){
  title('SIMULATION / DEBUGGER');
  meter(18,26,w-36,45,Array.from({length:18},(_,i)=>.2+.72*Math.abs(Math.sin(i*1.72+phase*2))));
 }else{
  title('BUILD / FLASH / VERIFY');
  ['COMPILE','FLASH','DEBUG'].forEach((s,i)=>{box(18+i*110,29,100,42,s);if((shift%3)===i)rect(21+i*110,65,94,3,accent)})
 }
}
function drawMini(c,kind,t=0,active=false){
 const {g,w,h,accent,dim,muted,label,line,rect,box,wave,meter}=art(c,active);
 const phase=active?(t/1700)%1:0,step=active?Math.floor(t/380):0;
 const orange='#ff8958',faint='#625147';
 function header(s,sub){label(s,18,23,'#e8ded5',13,'bold');label(sub,18,42,muted,11);line([[18,51],[w-18,51]],'#433930',1)}
 function footer(s){line([[18,164],[w-18,164]],'#433930',1);label(s,18,184,active?orange:'#bcb0a6',12)}
 function packet(x,y,width){line([[x,y],[x+width,y]],faint,2);rect(x+Math.max(0,width-12)*phase,y-2,12,4,active?orange:'#ad7d60')}
 if(kind==='can'){
  header('CAN → ETHERNET','500 kbit/s  /  STM32F446RE');
  box(18,79,109,58,'CAN NODE','0x100');box(156,79,109,58,'GATEWAY','FIFO0');box(294,79,108,58,'W5500','Ethernet');packet(127,108,29);packet(265,108,29);
  label('CAN bus',19,153,muted,11);label('SPI',176,153,muted,11);label('JSON',337,153,muted,11);
  footer('FRAME 0x100  /  DLC 2  /  TELEMETRY');
 }else if(kind==='pid'){
  header('PRESSURE REGULATION','ADAPTIVE PI  /  ILLUSTRATIVE RESPONSE');
  line([[28,142],[390,142]],dim,1);line([[28,65],[28,142]],dim,1);line([[28,78],[390,78]],'#ad835f',1,[5,5]);
  const pts=[];for(let x=0;x<=360;x+=2)pts.push([28+x,141-63*(1-Math.exp(-x/48))+8*Math.sin(x/15)*Math.exp(-x/50)]);line(pts,active?orange:'#ce9a77',2);
  const cursor=28+phase*360;line([[cursor,65],[cursor,142]],active?'#eda67c':'#61524a',1);label('SETPOINT',306,73,muted,11);label('TIME',351,154,muted,10);
  footer('RS-485  /  GAIN TUNING  /  FEEDBACK');
 }else if(kind==='rtos'){
  header('REAL-TIME SCHEDULER','FREERTOS  /  TASK PRIORITY DEMO');
  ['BRAKE','IR SENSOR','MONITOR','LOG'].forEach((s,i)=>{const y=62+i*23;label(s,18,y+12,muted,10);line([[101,y+14],[402,y+14]],dim,1);for(let k=0;k<5;k++){if(i>1&&k>2)continue;rect(102+k*60+i*3,y,23+(i%2)*8,12,(i<2||k===step%5)?(active?orange:'#b88b6b'):'#68554a')}});
  const x=102+phase*300;line([[x,60],[x,155]],active?'#ffe0c6':'#776252',1);
  footer('BRAKE PERIOD 50 ms  /  CRITICAL MODE');
 }else if(kind==='gpio'){
  header('REGISTER-LEVEL I/O','STM32 GPIOA  /  OUTPUT DATA REGISTER');
  const v=(0x24+step)&255;label('0x40020014',18,76,muted,12);label('ODR = 0x'+v.toString(16).toUpperCase().padStart(2,'0'),239,76,active?orange:'#be9578',13,'bold');
  for(let i=0;i<8;i++){const on=v&(1<<(7-i)),x=18+i*48;box(x,88,42,50,on?'1':'0');rect(x+4,124,34,9,on?(active?orange:'#b18b70'):'#39332e');label('PA'+(7-i),x+8,151,muted,10)}
  footer('GPIO  /  EXTI  /  TIM  /  ADC  /  UART');
 }else if(kind==='iot'){
  header('CONNECTED SENSOR NODE','ESP8266  /  MQTT DASHBOARD DEMO');
  box(18,72,118,72,'HC-SR04','Distance');box(159,72,111,72,'ESP8266','Wi-Fi');box(293,72,109,72,'MQTT','Telemetry');packet(136,109,23);packet(270,109,23);
  meter(30,116,92,21,[.34,.55,.4,.68,.55+phase*.3]);label('BUFFER / RETRY',164,136,muted,10);
  footer('SAMPLE  /  PUBLISH  /  DASHBOARD');
 }else{
  header('MULTIMODAL STORAGE MONITOR','AGRISAFE  /  SENSOR FUSION DEMO');
  box(18,62,104,42,'SGP30','Gas sensor');box(18,112,104,42,'DHT11','Climate');box(161,86,104,51,'FUSION','Edge system');box(304,86,98,51,'FAN','Relay');
  line([[122,83],[142,83],[161,111]],faint,2);line([[122,133],[142,133],[161,112]],faint,2);packet(265,111,39);
  footer('GAS + CLIMATE  /  ALERTS  /  VENTILATION');
 }
}
function bindVisual(card,canvas,renderer,kind){
 let hovered=false,focused=false,raf=null,start=0;
 function frame(now){
  raf=null;if(!card.isConnected||!(hovered||focused))return;
  renderer(canvas,kind,now-start,true);if(motion)raf=requestAnimationFrame(frame);
 }
 function sync(){
  const active=hovered||focused;card.classList.toggle('visual-active',active);
  if(active){if(raf===null){start=performance.now();renderer(canvas,kind,0,true);if(motion)raf=requestAnimationFrame(frame)}}
  else{if(raf!==null)cancelAnimationFrame(raf);raf=null;renderer(canvas,kind,0,false)}
 }
 renderer(canvas,kind,0,false);
 card.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovered=true;sync()}});
 card.addEventListener('pointerleave',()=>{hovered=false;sync()});
 card.addEventListener('focusin',()=>{focused=true;sync()});
 card.addEventListener('focusout',e=>{if(!card.contains(e.relatedTarget)){focused=false;sync()}});
}
function renderProjects(filter='all'){const grid=$('#project-grid');grid.innerHTML=projects.map((p,i)=>({p,i})).filter(({p})=>filter==='all'||p.category===filter).map(({p,i})=>'<article class="project-card"><div class="visual"><canvas width="420" height="196" data-kind="'+p.kind+'" aria-label="Illustrative technical diagram"></canvas></div><div class="project-body"><span class="label">'+p.label+'</span><h3>'+p.title+'</h3><p>'+p.desc+'</p><div class="tags">'+p.tags.map(t=>'<span class="tag">'+t+'</span>').join('')+'</div><button class="details" data-project="'+i+'">Project details</button></div></article>').join('');grid.querySelectorAll('canvas').forEach(c=>bindVisual(c.closest('.project-card'),c,drawMini,c.dataset.kind));grid.querySelectorAll('[data-project]').forEach(btn=>btn.onclick=()=>openProject(+btn.dataset.project))}
renderProjects();$$('.filter').forEach(btn=>btn.onclick=()=>{$$('.filter').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))});renderProjects(btn.dataset.filter)});
function projectSourceLinks(p){const urls=projectRepos[p.kind];if(!urls)return '<p class="mono">No verified public repository listed for this project.</p>';const labels=p.kind==='iot'?['GitHub · Level 4 capstone','Level 1','Level 2','Level 3']:['View GitHub repository'];return '<div class="actions">'+urls.map((url,i)=>'<a class="btn outline" href="'+url+'" target="_blank" rel="noopener noreferrer">'+labels[i]+'</a>').join('')+'</div>'}
const dialog=$('#project-dialog');function openProject(i){const p=projects[i];$('#dialog-content').innerHTML='<span class="label">'+p.label+'</span><h2>'+p.title+'</h2><p>'+p.desc+'</p><h3>System architecture</h3><div class="arch">'+p.arch+'</div><h3>Implementation</h3><ul>'+p.details.map(x=>'<li>'+x+'</li>').join('')+'</ul><div class="tags">'+p.tags.map(x=>'<span class="tag">'+x+'</span>').join('')+'</div>'+projectSourceLinks(p);dialog.showModal()}
$('#close-dialog').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
$('#skills-grid').innerHTML=skillData.map(([kind,title,desc])=>'<article class="skill" tabindex="0"><div class="skill-wave"><canvas width="360" height="88" data-kind="'+kind+'" aria-hidden="true"></canvas></div><h3>'+title+'</h3><p>'+desc+'</p></article>').join('');
$$('.skill').forEach(card=>{const c=card.querySelector('canvas');bindVisual(card,c,drawSkill,c.dataset.kind)});

let gpio=0x2C,labTimer=null,canRunning=false,packetCount=0,speed=47,lab='gpio',cpu=42;
function stopLab(){if(labTimer){clearInterval(labTimer);labTimer=null}canRunning=false}
function codePanel(title,code,res){return '<aside class="lab-code"><div class="code-title">'+title+'</div><pre>'+code+'</pre><div class="result" id="lab-result">'+res+'</div></aside>'}
function renderLab(which){stopLab();lab=which;const root=$('#lab-content');root.setAttribute('aria-labelledby','tab-'+which);if(which==='gpio'){root.innerHTML='<div class="lab-content"><div class="lab-demo"><h3>GPIO output data register</h3><p>Click bits PA7 through PA0 to change the simulated output data register.</p><div class="register" id="bits"></div><div class="reg-readout"><span>Binary <strong id="bin"></strong></span><span>Hex <strong id="hex"></strong></span><span>Decimal <strong id="dec"></strong></span></div><div class="lab-controls"><button id="gpio-counter">Start counter</button><button id="gpio-reset">Clear register</button></div></div>'+codePanel('gpio_demo.c','#include &lt;stdint.h&gt;\n\n// Memory-mapped GPIOA ODR\n#define GPIOA_ODR (*(volatile uint32_t *)0x40020014)\n\n// Toggle bit n\nGPIOA_ODR ^= (1U &lt;&lt; n);','')+'</div>';$('#bits').innerHTML=Array.from({length:8},(_,i)=>'<button class="bit" data-bit="'+(7-i)+'" aria-pressed="false"><span>PA'+(7-i)+'</span><b>0</b></button>').join('');$$('[data-bit]').forEach(b=>b.onclick=()=>{gpio^=1<<+b.dataset.bit;gpioUpdate()});$('#gpio-counter').onclick=()=>{if(labTimer){stopLab();$('#gpio-counter').textContent='Start counter'}else{$('#gpio-counter').textContent='Stop counter';labTimer=setInterval(()=>{gpio=(gpio+1)&255;gpioUpdate()},300)}};$('#gpio-reset').onclick=()=>{stopLab();$('#gpio-counter').textContent='Start counter';gpio=0;gpioUpdate()};gpioUpdate()}
else if(which==='can'){root.innerHTML='<div class="lab-content"><div class="lab-demo"><h3>CAN-to-Ethernet telemetry</h3><p>Adjust a demonstration speed value and stream simulated CAN frames through a gateway.</p><div class="node-flow"><div class="node"><strong>STM32</strong>CAN sender</div><div class="packet-link"></div><div class="node"><strong>STM32</strong>CAN RX</div><div class="packet-link"></div><div class="node"><strong>W5500</strong>Ethernet</div></div><label class="range-label" for="speed"><span>Vehicle speed</span><strong id="speed-value">47 km/h</strong></label><input type="range" id="speed" min="0" max="160" value="'+speed+'"><div class="lab-controls"><button id="can-run">Start stream</button><button id="can-send">Send one frame</button><button id="can-reset">Reset</button></div></div>'+codePanel('gateway_telemetry.log','CAN bus  : 500 kbit/s\nStd ID   : 0x100 (demo)\nDLC      : 2 bytes\nEncoding : unsigned 16-bit, big-endian\nTransport: W5500 Ethernet / JSON','No frames received yet.')+'</div>';$('#speed').oninput=e=>{speed=+e.target.value;$('#speed-value').textContent=speed+' km/h'};$('#can-run').onclick=()=>{if(canRunning){stopLab();$('#can-run').textContent='Start stream';$$('.packet-link').forEach(x=>x.classList.remove('run'))}else{canRunning=true;$('#can-run').textContent='Stop stream';$$('.packet-link').forEach(x=>x.classList.add('run'));sendFrame();labTimer=setInterval(sendFrame,900)}};$('#can-send').onclick=sendFrame;$('#can-reset').onclick=()=>{stopLab();packetCount=0;$('#can-run').textContent='Start stream';$$('.packet-link').forEach(x=>x.classList.remove('run'));$('#lab-result').textContent='No frames received yet.'};$('#speed-value').textContent=speed+' km/h';if(packetCount)sendFrame(false)}
else{root.innerHTML='<div class="lab-content"><div class="lab-demo"><h3>Mixed-criticality scheduler</h3><p>Increase simulated CPU load above 80% to observe how non-critical tasks pause.</p><label class="range-label" for="cpu"><span>CPU load</span><strong id="cpu-value"></strong></label><input type="range" id="cpu" min="0" max="100" value="'+cpu+'"><div class="task-list" id="tasks"></div><div class="lab-controls"><button id="normal-load">Normal load</button><button id="stress-load">Stress test · 99%</button></div></div>'+codePanel('safety_supervisor.c','// Illustrative scheduling policy\nif (cpu_load &gt; 80) {\n    critical_mode = true;\n    suspend_noncritical_tasks();\n} else {\n    critical_mode = false;\n    resume_noncritical_tasks();\n}\n\n// BrakeTask period: 50 ms','')+'</div>';$('#cpu').oninput=e=>{cpu=+e.target.value;rtosUpdate()};$('#normal-load').onclick=()=>{cpu=42;$('#cpu').value=cpu;rtosUpdate()};$('#stress-load').onclick=()=>{cpu=99;$('#cpu').value=cpu;rtosUpdate()};rtosUpdate()}
}
function gpioUpdate(){$$('[data-bit]').forEach(b=>{const on=(gpio>>+b.dataset.bit)&1;b.setAttribute('aria-pressed',!!on);b.querySelector('b').textContent=on});$('#bin').textContent=gpio.toString(2).padStart(8,'0');$('#hex').textContent='0x'+gpio.toString(16).toUpperCase().padStart(2,'0');$('#dec').textContent=gpio;$('#lab-result').textContent='GPIOA->ODR = 0x'+gpio.toString(16).toUpperCase().padStart(2,'0')+';'}
function sendFrame(increment=true){if(increment)packetCount++;const hex=(n)=>n.toString(16).toUpperCase().padStart(2,'0');$('#lab-result').textContent='RX frame #'+packetCount+'\nID: 0x100  DATA: '+hex(speed>>8)+' '+hex(speed&255)+'\n\n'+JSON.stringify({speed_kmh:speed,can_id:'0x100'},null,2)}
function rtosUpdate(){let critical=cpu>80;$('#cpu-value').textContent=cpu+'%';const tasks=[['BrakeTask','HIGH · READY'],['IRSensor','ABOVE NORMAL · READY'],['Monitor','NORMAL · READY'],['Logging',critical?'SUSPENDED':'LOW · READY']];$('#tasks').innerHTML=tasks.map(([n,s])=>'<div class="task-row '+(s==='SUSPENDED'?'suspended':'')+'"><span>'+n+'</span><span>'+s+'</span></div>').join('');$('#lab-result').textContent='CPU LOAD: '+cpu+'%\nMODE: '+(critical?'CRITICAL':'NORMAL')+'\nBRAKE TASK: ENABLED\nLOGGING: '+(critical?'SUSPENDED':'ENABLED')}
$$('[data-lab]').forEach(b=>b.onclick=()=>{$$('[data-lab]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-selected',String(x===b))});renderLab(b.dataset.lab)});renderLab('gpio');
$('.menu').onclick=()=>{let open=$('.navlinks').classList.toggle('open');$('.menu').setAttribute('aria-expanded',open)};$$('.navlinks a').forEach(a=>a.onclick=()=>{$('.navlinks').classList.remove('open');$('.menu').setAttribute('aria-expanded','false')});
$('#copy-email').onclick=async()=>{try{await navigator.clipboard.writeText('maheshkachave300@gmail.com');$('#copy-feedback').textContent='Email copied.'}catch{$('#copy-feedback').textContent='Email: maheshkachave300@gmail.com'}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if('IntersectionObserver' in window&&!reduced){
 const revealObserver=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){e.target.classList.add('visible');revealObserver.unobserve(e.target)}
 },{threshold:.03,rootMargin:'0px 0px 110px 0px'});
 function register(el,delay=0,kind='rise'){
  if(!el||el.dataset.reveal)return;
  el.dataset.reveal=kind;
  el.style.setProperty('--reveal-delay',Math.min(delay,180)+'ms');
  el.classList.add('reveal');revealObserver.observe(el);
 }
 $$('.section-head').forEach(el=>{register(el.querySelector('div'),0,'heading');register(el.querySelector('div + p'),75)});
 $$('.filters,.lab,.about > div:first-child,.contact > div:first-child,.edu').forEach(el=>register(el,0));
 $$('.skill').forEach((el,i)=>register(el,(i%3)*75,'card'));
 $$('.research article,.contact-links > a,.contact-links > button').forEach((el,i)=>register(el,(i%3)*65,'card'));
 function revealProjects(){$$('.project-card').forEach((el,i)=>register(el,(i%3)*85,'card'))}
 revealProjects();
 new MutationObserver(revealProjects).observe($('#project-grid'),{childList:true});
 $$('.hero-copy > *').forEach((el,i)=>{el.style.setProperty('--intro-delay',Math.min(i*65,325)+'ms');el.classList.add('intro-reveal')});
 $('.board-panel').classList.add('intro-board');
}
let scrollTick=false;
function updateScrollProgress(){
 const max=document.documentElement.scrollHeight-window.innerHeight;
 const fraction=max>0?Math.max(0,Math.min(1,window.scrollY/max)):0;
 $('.scroll-progress').style.transform='scaleX('+fraction+')';
 scrollTick=false;
}
function requestScrollProgress(){if(!scrollTick){scrollTick=true;requestAnimationFrame(updateScrollProgress)}}
window.addEventListener('scroll',requestScrollProgress,{passive:true});
window.addEventListener('resize',requestScrollProgress,{passive:true});
updateScrollProgress();
const navObs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$$('.navlinks a').forEach(a=>a.classList.toggle('current',a.getAttribute('href')==='#'+e.target.id))}}),{rootMargin:'-20% 0px -55% 0px'});$$('main section[id]').forEach(s=>navObs.observe(s));
$('#year').textContent=new Date().getFullYear();

})();

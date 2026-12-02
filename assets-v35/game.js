const initialEngagement=40;
const selectionExperienceBonus=10;
let candidateExperience=0;

const entry={at:[-.06,-10.92,2.16],look:[.13,10,2.13]};
const ba={at:[2.85,-4.35,1.68],look:[4.62,-3.14,1.65],mark:[4.62,-3.14,2.05]};
let phase=0,started=false,engagement=null,selected=-1,eye=entry.at.slice(),yaw=0,pitch=0,motion=null,redraw=null,failed=false;
const $=s=>document.querySelector(s),canvas=$('canvas'),stage=$('.scene'),markers=[$('#ba-marker')],dialog=$('#dialog'),settings=$('#settings'),media=JSON.parse(document.getElementById('dialogue-voices').textContent);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function angles(at,look){let [x,y,z]=look.map((v,i)=>v-at[i]);return [Math.atan2(x,y),Math.atan2(z,Math.hypot(x,y))]}
[yaw,pitch]=angles(entry.at,entry.look);
const held=new Set(),movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
let mousePosition=null,mouseYaw=0,mousePitch=0,lookPointer=null;
const touchMode=matchMedia('(pointer:coarse)');function updateInputMode(touch=touchMode.matches){document.body.classList.toggle('tap-mode',touch)}updateInputMode();document.addEventListener('pointerdown',e=>updateInputMode(e.pointerType!=='mouse'),{capture:true});
function resetMouse(){const id=lookPointer;lookPointer=null;mousePosition=null;mouseYaw=0;mousePitch=0;canvas.classList.remove('dragging');if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}
function blocked(){return !started||!dialog.hidden||!settings.hidden||chapterPicker.open||failed}
function stopMove(){held.clear();motion=null;resetMouse()}
const learningQuest='QUEST 02 · BEHIND THE GROWTH';
const tabletView={at:[3.78,-1.78,1.68],look:[4.53,-1.35,1.288]};
const tabletAssets=JSON.parse($('#tablet-assets').textContent);
const tabletHome='data:image/webp;base64,'+tabletAssets.home;
const tabletNotice='data:image/webp;base64,'+tabletAssets.notice;
const tabletMarker=$('#tablet-marker');
let learningStep=0;
const learningPenalty=15;
const learningComplete=8;
const pathsQuest='QUEST 03 · DEVELOPMENT PATHS';
let pathsStep=0;

function pathsUnlocked(){
 return phase>=2&&learningStep===learningComplete;
}

function resumePaths(){
 rememberScene('paths',pathsStep);
 if(pathsStep===0){
  learningDialogue('chloe','I’m starting on the shop floor as an OMT. What development paths are available at Sephora?',
   'Continue →',()=>{
    pathsStep=1;
    resumePaths();
   },'',pathsQuest,'Development Paths','paths-chloe');
 }else if(pathsStep===1){
  learningDialogue('advisor','We have three paths: Beauty Advisor, Operations Management Trainee, and Corporate Management Trainee.',
   'Continue →',()=>{
    pathsStep=2;
    resumePaths();
   },'',pathsQuest,'Development Paths');
 }else{
  showDialog(pathsQuest,'Development Paths',`
   <div class="cue"><p>Beauty Advisor · Operations Management Trainee · Corporate Management Trainee</p></div>`,true);
  action('Return to the store',closeDialog).focus();
 }
}


const tabletReadingFallbackDuration=2700;
let tabletReadingVideo=null;
let tabletReadingFrame=0;

function stopTabletReading(){
 cancelAnimationFrame(tabletReadingFrame);
 tabletReadingFrame=0;
 const video=tabletReadingVideo;
 tabletReadingVideo=null;
 if(video)video.pause();
}

function nearTablet(){
 return Math.hypot(eye[0]-tabletView.look[0],eye[1]-tabletView.look[1])<1.9;
}

function learningDialogue(speaker,text,next,advance,outcome='',quest=learningQuest,title='Discover Your Learning Opportunities',voiceKey=''){
 const turn=makeTalentTurn(1,speaker,text);
 const roleLine=turn.html.replace('Chloe · Candidate','Chloe · OMT');
 const html=outcome?roleLine.replace('</p>','</p>'+outcome):roleLine;
 showDialog(quest,title,`<div class="talent-convo single-turn">${html}</div>`);
 if(speaker==='advisor'){
  const portrait=dialog.querySelector('.talent-portrait[alt="Beauty Advisor"]');
  portrait.src=document.getElementById('advisor-explaining').textContent;
 }
 dialog.classList.add('talent-dialog','learning-dialog');
 action(next,advance,true).focus();
 if(voiceKey){playDialogueVoice(voiceKey);setChloeExpression(voiceKey);}
}

function resumeLearning(){
 if(learningStep<=1)rememberScene('learning',learningStep);
 if(learningStep===0){
  learningDialogue('chloe',"I’m starting my OMT programme on the shop floor. What opportunities do I have to grow?",'Continue →',()=>{
   learningStep=1;
   resumeLearning();
  },'',undefined,undefined,'learning-chloe');
 }else if(learningStep===1){
  learningDialogue('advisor',"At Sephora, development goes beyond your current role. You're encouraged to take ownership of your own career.",'View learning opportunities →',()=>{
   learningStep=2;
   showLearningScreen();
  },'',undefined,undefined,'learning-advisor');
 }else if(learningStep===2){
  showLearningScreen();
 }else if(learningStep===3){
  showTabletReading();
 }else if(learningStep===4){
  showLearningScreen(true);
 }else if(learningStep===5){
  showLearningReflection();
 }else if(learningStep===6){
  showLearningAccess();
 }else if(learningStep===7){
  showLearningPresentation();
 }
}

function showLearningScreen(interrupted=false){
 rememberScene(interrupted?'warning':'tablet');
 const image=interrupted?tabletNotice:tabletHome;
 const alt=interrupted?'Store notification. Customers are waiting for assistance.':'My Sephora Learning and Career Development Support. Choose courses at your own pace, view your development plan and check reimbursement options.';
 const hit=interrupted?'<button class="tablet-floor-hit" type="button" aria-label="Return to the floor"></button>':'';
 showDialog(learningQuest,interrupted?'Store notification':'My Sephora Learning',`
  <div class="tablet-device"><div class="tablet-display"><img src="${image}" alt="${alt}">${hit}</div></div>`);
 dialog.classList.add('tablet-dialog');
 if(interrupted){
  playSceneSound('tabletWarningAudio');
  const floor=$('.tablet-floor-hit');
  floor.onclick=()=>{
   if(learningStep!==4)return;
   engagement=Math.max(0,engagement-learningPenalty);
   learningStep=5;
   updateHUD();
   showLearningReflection();
  };
  floor.focus();
 }else {
  action('Continue My Journey →',()=>{
   if(learningStep!==2)return;
   learningStep=3;
   showTabletReading();
  },true).focus();
 }
}

function showTabletReading(){
 rememberScene('reading');
 const chloe=makeTalentTurn(1,'chloe','').html.match(/<img[^>]*alt="Chloe"[^>]*>/)[0];
 showDialog(learningQuest,'On the shop floor',`
  <div class="reading-shot">
   <div class="reading-chloe">
    ${chloe}
    <canvas class="reading-video-frame" width="480" height="720" aria-label="Chloe raises the tablet and starts reading"></canvas>
    <video class="reading-video" muted playsinline preload="auto" hidden></video>
   </div>
   <div class="reading-view">
    <div class="tablet-device"><div class="tablet-display"><img src="${tabletHome}" alt="Chloe opens My Sephora Learning."></div></div>
    <div class="reading-thought"><span class="eyebrow red">CHLOE · INNER MONOLOGUE</span>
     <p>It’s been busy all shift. Maybe I can squeeze in one short lesson.</p>
    </div>
   </div>
  </div>`);
 dialog.classList.add('tablet-dialog','tablet-reading');
 playSceneSound('tabletLearningAudio');
 const turn=$('.reading-shot');
 const video=$('.reading-video');
 const frame=$('.reading-video-frame');
 const ctx=frame.getContext('2d',{willReadFrequently:true});
 let elapsed=0, last=null, drawnTime=-1, fallback=!ctx;
 tabletReadingVideo=video;
 function active(){
  return tabletReadingVideo===video&&!dialog.hidden&&turn.isConnected&&learningStep===3;
 }
 function finish(){
  if(!active())return;
  learningStep=4;
  showLearningScreen(true);
  dialog.classList.add('tablet-interrupt');
 }
 function drawFrame(){
  if(!ctx||video.readyState<2||video.currentTime===drawnTime)return;
  drawnTime=video.currentTime;
  ctx.drawImage(video,0,0,frame.width,frame.height);
  const image=ctx.getImageData(0,0,frame.width,frame.height);
  const pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
   const neutral=Math.max(pixels[i],pixels[i+2]);
   const green=pixels[i+1]-neutral;
   if(green<=9)continue;
   pixels[i+3]=Math.round(255*Math.max(0,1-(green-9)/18));
   pixels[i+1]=neutral+9;
  }
  ctx.putImageData(image,0,0);
  turn.classList.add('reading-video-visible');
 }
 function advance(now){
  if(!active())return;
  if(last!==null&&!document.hidden&&!chapterPicker.open)elapsed+=Math.min(80,now-last);
  last=now;
  if(fallback){
   if(elapsed>=tabletReadingFallbackDuration){finish();return;}
   if(elapsed>=tabletReadingFallbackDuration-520)turn.classList.add('reading-interrupted');
  }else if(video.readyState>=2){
   drawFrame();
   if(Number.isFinite(video.duration)&&video.duration-video.currentTime<.35)turn.classList.add('reading-interrupted');
  }
  tabletReadingFrame=requestAnimationFrame(advance);
 }
 function useFallback(){
  if(!active()||fallback)return;
  fallback=true;
  elapsed=0;
  turn.classList.remove('reading-video-visible');
 }
 video.addEventListener('ended',finish,{once:true});
 video.addEventListener('error',useFallback,{once:true});
 if(!fallback){
  video.src=$('#tablet-reading-source').textContent.trim();
  video.play().catch(useFallback);
 }
 tabletReadingFrame=requestAnimationFrame(advance);
}

function showLearningReflection(){
 rememberScene('reflection');
 learningDialogue('chloe','There are so many opportunities to grow. But when can I actually make use of them? Every time I open a course, someone needs me back on the floor.',
  'Continue →',()=>{
   learningStep=6;
   showLearningAccess();
  },`<p class="engagement-change loss">(Employee Engagement −${learningPenalty} · Limited time for personal development)</p>`,undefined,undefined,'learning-reflection');
}

function showLearningAccess(){
 rememberScene('access');
 learningDialogue('chloe',"Many courses are only available in the U.S. Selective programmes have limited places, too.",
  'Continue →',()=>{
   learningStep=7;
   showLearningPresentation();
  },'',undefined,undefined,'learning-access');
}

function showLearningPresentation(){
 rememberScene('shop-floor');
 showDialog(learningQuest,'Back on the shop floor','',true);
 dialog.classList.add('learning-dialog');
 action('Ask about development paths →',()=>{
  learningStep=learningComplete;
  updateHUD();
  resumePaths();
 },true).focus();
}

function nearBA(){return Math.hypot(eye[0]-ba.mark[0],eye[1]-ba.mark[1])<2.4}
function aimBA(){if(blocked()||!redraw)return;stopMove();const target=phase>=2&&!pathsUnlocked()?tabletView:ba;eye=target.at.slice();[yaw,pitch]=angles(target.at,target.look);updatePrompt();canvas.focus()}
function updatePrompt(){
 const p=$('#prompt'),employed=phase>=2;
 p.hidden=blocked()||(employed&&!pathsUnlocked()?!nearTablet():!nearBA());
 $('#prompttext').textContent=pathsUnlocked()?'Talk to Beauty Advisor':['Talk to Beauty Advisor','Read application update','Open learning tablet'][phase];
}
function updateHUD(){const employed=phase>=2,paths=pathsUnlocked();$('#questnum').textContent=paths?'Quest 03 / 04':employed?'Quest 02 / 04':'Quest 01 / 04';$('#questtitle').textContent=paths?'Development Paths':employed?'Behind the Growth':'Behind the CV';$('#q3').classList.toggle('current',paths);$('#q2').classList.toggle('current',employed&&learningStep<learningComplete);$('#q2').classList.toggle('complete',employed&&learningStep===learningComplete);const names=['Complete Talent Selection','Receive your application result'];$('#objective').textContent=['Talk to the Beauty Advisor at the service counter.','Return to the Beauty Advisor for your application update.',(paths?'Ask the Beauty Advisor about development paths.':'Open the learning tablet on the Beauty Advisor counter.')][phase];$('#tasks').innerHTML=employed?'':names.map((s,i)=>`<div class="task ${i<phase?'done':i===phase?'active':''}"><span class="dot">${i<phase?'✓':i===phase?'◆':'◇'}</span>${s}</div>`).join('');$('#role').textContent=phase>=2?'OMT':phase>=1?'Applicant':'Candidate';$('#score').textContent=engagement===null?'—':engagement+' / 100';$('#meterfill').style.width=(engagement??0)+'%';const meter=$('.meter');if(engagement===null){meter.removeAttribute('aria-valuenow');meter.setAttribute('aria-valuetext','Not yet activated')}else{meter.setAttribute('aria-valuenow',engagement);meter.removeAttribute('aria-valuetext')}$('#scorehint').textContent=engagement===null?'Activates when you join the team.':'';$('#q1').className=phase>=2?'complete':'current';$('#guide').textContent=employed&&!paths?'Locate Learning Tablet ↗':'Locate Beauty Advisor ↗';updatePrompt()}
function action(label,fn,primary=false){const b=document.createElement('button');b.textContent=label;b.className=primary?'primary':'secondary';b.onclick=fn;$('#actions').append(b);return b}
function showDialog(speaker,title,html,center=false){stopSceneSounds();stopStoreGuide();stopFitPlayback();stopDialogueVoice();stopTabletReading();dialog.classList.remove('talent-dialog','offer-dialog','tablet-dialog','learning-dialog','tablet-reading','tablet-interrupt');music.volume=.22;stopMove();dialog.classList.toggle('hire',center);$('#speaker').textContent=speaker;$('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=html;$('#actions').replaceChildren();dialog.hidden=false;markers[0].hidden=true;tabletMarker.hidden=true;updatePrompt();$('#closeDialog').focus()}
function closeDialog(){stopSceneSounds();stopFitPlayback();stopDialogueVoice();stopTabletReading();dialog.classList.remove('talent-dialog','offer-dialog','tablet-dialog','learning-dialog','tablet-reading','tablet-interrupt');music.volume=.22;const v=dialog.querySelector('video');if(v)v.pause();dialog.hidden=true;dialog.classList.remove('hire');resetMouse();updatePrompt();canvas.focus()}
function interact(){
 if(blocked())return;
 if(pathsUnlocked()){
  if(nearBA())resumePaths();
 }else if(phase>=2){
  if(nearTablet())resumeLearning();
 }else if(nearBA()){
  if(phase===0)resumeRecruitment();
  else hireNotice();
 }
}
function intro(){rememberScene('guide');showDialog('Beauty Advisor','Discover Sephora’s talent needs',`<p>Discover what Sephora is looking for in its future employees.</p>`);action("Discover Sephora's Talent Needs →",talentPart1,true);action('Keep exploring',closeDialog)}
// Reusable click-to-advance dialogue player. Each turn has its own optional voice asset.
const dialogueAudio=new Audio(); dialogueAudio.preload='auto';
let dialogueSerial=0;
const chloePortraits=JSON.parse(document.getElementById('chloe-portraits').textContent);
const chloeExpressions={
 'part1-chloe':'wave',
 'part2-chloe':'curious',
 'part3-chloe':'focused',
 'learning-chloe':'hopeful',
 'learning-reflection':'disappointed',
 'learning-access':'thoughtful',
 'paths-chloe':'focused',
};
let clearChloeGesture=()=>{};

function setChloeExpression(voiceKey){
 const expression=chloeExpressions[voiceKey];
 if(!expression)return;
 const portrait=dialog.querySelector('.talent-portrait[alt="Chloe"]');
 if(!portrait)return;
 const listeningPortrait=portrait.src;
 portrait.src=chloePortraits[expression];
 if(expression!=='wave')return;

 // Keep the greeting gesture on screen for the first spoken beat only.
 function finishWave(){
  if(portrait.isConnected)portrait.src=listeningPortrait;
  clearChloeGesture();
 }
 function followVoice(){
  if(dialogueAudio.currentTime>=.65)finishWave();
 }
 const timer=setTimeout(finishWave,media[voiceKey]?1100:650);
 dialogueAudio.addEventListener('timeupdate',followVoice);
 clearChloeGesture=()=>{
  clearTimeout(timer);
  dialogueAudio.removeEventListener('timeupdate',followVoice);
  clearChloeGesture=()=>{};
 };
}

function stopDialogueVoice(){clearChloeGesture();dialogueSerial++;dialogueAudio.pause();dialogueAudio.removeAttribute('src');dialogueAudio.load();music.volume=.22;}
function playDialogueVoice(key){stopDialogueVoice();if(!media[key])return;const serial=dialogueSerial;dialogueAudio.src=media[key];music.volume=.07;dialogueAudio.play().catch(()=>{if(serial===dialogueSerial)music.volume=.22;});}
dialogueAudio.addEventListener('ended',()=>{music.volume=.22});dialogueAudio.addEventListener('error',()=>{music.volume=.22});
function playDialogueSequence(turns,onComplete,index=0,part=1){
 rememberScene('talent-'+part,index);
 const turn=turns[index];
 if (part===3 && turn.voice==='part3-advisor') {
  showFitExplainer(turn,onComplete);
  return;
 }
 showDialog('QUEST 01 · BEHIND THE CV / PART '+String(part).padStart(2,'0'),['Strategic Talent Needs','Candidate-as-Customer','Selecting the Right Talent'][part-1],`<div class="talent-convo single-turn" aria-live="polite">${turn.html}</div>`);
 dialog.classList.add('talent-dialog');
 const next=action('Continue →',()=>{stopDialogueVoice();if(index+1<turns.length)playDialogueSequence(turns,onComplete,index+1,part);else onComplete();},true);
 action('Replay dialogue',()=>playDialogueSequence(turns,onComplete,0,part));
 const progress=document.createElement('span');progress.className='turn-progress';progress.textContent=`${String(index+1).padStart(2,'0')} / ${String(turns.length).padStart(2,'0')}`;$('#actions').prepend(progress);
 const bubble=dialog.querySelector('.talent-bubble');bubble.tabIndex=0;bubble.setAttribute('role','button');bubble.setAttribute('aria-label',next.textContent);bubble.onclick=()=>next.click();bubble.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next.click()}};
 playDialogueVoice(turn.voice);setChloeExpression(turn.voice);next.focus();
}
const talentPart1Turns=[{voice:'part1-chloe',html:`<article class="talent-row"><img class="talent-portrait" alt="Chloe" src="assets-v35/2ed6914cc9e6aa38.webp"><div class="talent-bubble"><span class="talent-name">Chloe · Candidate</span><p>Hi! I'm interested in joining Sephora. What kind of people are you looking for?</p></div></article>`},{voice:'part1-advisor',html:`<article class="talent-row advisor"><div class="talent-bubble"><span class="talent-name">Beauty Advisor</span><p>At Sephora, we're looking for people who fit both our current business needs and future goals. I'll elaborate on that.</p></div><img class="talent-portrait" alt="Beauty Advisor" src="assets-v35/9768f42115b81136.webp"></article>`}];
// Reuse the original transparent sprites and dialogue markup for all parts.
function makeTalentTurn(part,speaker,text){
 const original=talentPart1Turns[speaker==='chloe'?0:1];
 return {voice:`part${part}-${speaker}`,html:original.html.replace(/<p>.*?<\/p>/,()=>`<p>${text}</p>`)};
}
const talentPart2Turns=[
 makeTalentTurn(2,'chloe',"Got it. So what’s it like being a candidate here?"),
 makeTalentTurn(2,'advisor',"Sephora believes candidates should be treated just like customers, providing them with a personalised and engaging recruitment experience.")
];
const fitDialogue="It's all about finding the right fit — with the job, the team, and our culture.";
function fitCaptionCount(time,videoDuration){
 if(!Number.isFinite(videoDuration)||videoDuration<=0)return 0;
 const duration=Math.max(videoDuration/2,videoDuration-1.5);
 const length=fitDialogue.length;
 const endOfJob=fitDialogue.indexOf('job,')+'job,'.length;
 const startOfCulture=fitDialogue.indexOf('our culture');
 const oldHoldStart=Math.max(.01,duration*endOfJob/length-.704);
 const oldHoldEnd=oldHoldStart+.25;
 const oldCultureStart=oldHoldEnd+(duration-oldHoldEnd)*(startOfCulture-endOfJob)/(length-endOfJob);
 const advance=Math.min(.25,Math.max(0,oldHoldStart-.01));
 const holdStart=oldHoldStart-advance;
 const holdEnd=oldHoldEnd-advance;
 const cultureStart=oldCultureStart-advance;
 if(time>=duration)return length;
 if(time<holdStart)return Math.min(endOfJob-1,Math.floor(endOfJob*time/holdStart));
 if(time<holdEnd)return endOfJob;
 if(time<cultureStart){
  return endOfJob+Math.floor((startOfCulture-endOfJob)*(time-holdEnd)/(cultureStart-holdEnd));
 }
 return startOfCulture+Math.floor((length-startOfCulture)*(time-cultureStart)/Math.max(.01,duration-cultureStart));
}

const talentPart3Turns=[
 makeTalentTurn(3,'chloe',"I see. So how do you select the right people to join?"),
 makeTalentTurn(3,'advisor',fitDialogue)
];

let stopFitPlayback = () => {};
function fitVideoURL(id) {
 return document.getElementById(id).textContent.trim();
}

function showFitExplainer(turn, onComplete) {
 rememberScene('fit');
 const sprite = turn.html.match(/<img[^>]*>/)[0];
 showDialog('QUEST 01 · BEHIND THE CV / PART 03','Selecting the Right Talent',`
  <div class="fit-media">
   <video class="fit-main" playsinline preload="auto" aria-label="Three dimensions of talent fit"></video>
   <div class="fit-presenter">
    ${sprite}
    <video class="fit-advisor" muted playsinline loop preload="auto" hidden></video>
    <canvas aria-label="Beauty Advisor presenting the three dimensions of fit" role="img"></canvas>
   </div>
  </div>
  <div class="talent-bubble fit-caption">
   <span class="talent-name">Beauty Advisor</span>
   <p aria-label="${fitDialogue}"><span class="fit-typed" aria-hidden="true"></span><span class="fit-rest" aria-hidden="true"></span></p>
  </div>
  <p class="small fit-status" role="status" hidden></p>`);
 dialog.classList.add('talent-dialog','fit-explainer');

 const main = $('.fit-main'), advisor = $('.fit-advisor'), presenter = $('.fit-presenter');
 const keyed = presenter.querySelector('canvas');
 const ctx = keyed.getContext('2d', {willReadFrequently:true});
 const typed = $('.fit-typed'), rest = $('.fit-rest'), status = $('.fit-status');
 const playback = action('Pause video', () => {
  if (main.paused) {
   if (main.ended) replay();
   else startPlayback();
  } else {
   main.pause();
  }
 });
 action('↻ Replay', replay);
 const next = action('Continue →', onComplete, true);
 next.disabled = true;

 let active = true, running = false, frame = 0, request = 0, lastAdvisorTime = -1, shown = -1;
 advisor.muted = true;
 advisor.defaultMuted = true;
 main.muted = false;

 function report(message) {
  status.textContent = message;
  status.hidden = !message;
 }

 function updateCaption() {
  const count=main.ended||main.error?fitDialogue.length:fitCaptionCount(main.currentTime,main.duration);
  if (count === shown) return;
  shown = count;
  typed.textContent = fitDialogue.slice(0,count);
  rest.textContent = fitDialogue.slice(count);
 }

 function drawAdvisor() {
  if (!ctx || advisor.readyState < 2 || advisor.currentTime === lastAdvisorTime) return;
  lastAdvisorTime = advisor.currentTime;
  // The presenter occupies the right side of the source. Exclude the product stand.
  const left = Math.round(advisor.videoWidth * .365);
  const sourceWidth = advisor.videoWidth - left;
  const width = 384, height = Math.round(width * advisor.videoHeight / sourceWidth);
  if (keyed.width !== width || keyed.height !== height) {
   keyed.width = width;
   keyed.height = height;
  }
  ctx.drawImage(advisor,left,0,sourceWidth,advisor.videoHeight,0,0,width,height);
  const pixels = ctx.getImageData(0,0,width,height);
  const data = pixels.data;
  for (let i=0;i<data.length;i+=4) {
   const neutral = Math.max(data[i],data[i+2]);
   const excess = data[i+1]-neutral;
   if (excess <= 7) continue;
   data[i+3] = 255 * Math.max(0,1-(excess-7)/14);
   data[i+1] = neutral+7;
  }
  ctx.putImageData(pixels,0,0);
  ctx.clearRect(0,height*.9,width*.022,height*.1);
  presenter.classList.add('has-frame');
 }

 function syncAdvisor(force = false) {
  if (!Number.isFinite(advisor.duration) || advisor.duration <= 0 || advisor.error) return;
  const target = main.currentTime % advisor.duration;
  const drift = Math.abs(target-advisor.currentTime);
  if (force || Math.min(drift,advisor.duration-drift) > .15) advisor.currentTime = target;
 }

 function paint() {
  frame = 0;
  if (!active) return;
  updateCaption();
  if (running) syncAdvisor();
  drawAdvisor();
  if (running) frame = requestAnimationFrame(paint);
 }

 function runAdvisor() {
  if (!active || !running || advisor.error || !advisor.paused) return;
  syncAdvisor(true);
  advisor.play().catch(() => {});
 }

 function freeze() {
  running = false;
  advisor.pause();
  cancelAnimationFrame(frame);
  frame = 0;
  updateCaption();
 }

 function startPlayback() {
  const attempt = ++request;
  main.play().catch(error => {
   if (!active || attempt !== request || error.name === 'AbortError' || main.error) return;
   playback.textContent = 'Play video';
   report('Select Play video to start playback.');
  });
 }

 function replay() {
  freeze();
  next.disabled = true;
  if (main.error) {
   main.load();
  } else {
   main.currentTime = 0;
  }
  if (Number.isFinite(advisor.duration)) advisor.currentTime = 0;
  updateCaption();
  startPlayback();
 }

 main.addEventListener('playing', () => {
  if (!active || main.paused) return;
  report('');
  running = true;
  playback.textContent = 'Pause video';
  music.volume = .07;
  runAdvisor();
  if (!frame) frame = requestAnimationFrame(paint);
 });
 main.addEventListener('waiting', freeze);
 main.addEventListener('seeking', () => {
  freeze();
  next.disabled = true;
  syncAdvisor(true);
 });
 main.addEventListener('seeked', () => {
  if (!active) return;
  updateCaption();
  syncAdvisor(true);
 });
 main.addEventListener('timeupdate', updateCaption);
 main.addEventListener('pause', () => {
  if (!active) return;
  freeze();
  playback.textContent = 'Play video';
  music.volume = .22;
 });
 main.addEventListener('ended', () => {
  if (!active) return;
  freeze();
  playback.textContent = 'Play video';
  next.disabled = false;
 });
 main.addEventListener('error', () => {
  if (!active) return;
  freeze();
  music.volume = .22;
  playback.textContent = 'Play video';
  report('The video couldn’t play. Replay to try again, or continue.');
  next.disabled = false;
 });
 advisor.addEventListener('loadeddata', () => {
  if (!active) return;
  runAdvisor();
  drawAdvisor();
 });
 advisor.addEventListener('seeked', () => { if (active) drawAdvisor(); });
 advisor.addEventListener('error', () => presenter.classList.remove('has-frame'));

 stopFitPlayback = () => {
  active = false;
  freeze();
  main.pause();
  // Remove the embedded media elements from ongoing decode even if the dialog was closed.
  for (const video of [main,advisor]) {
   video.removeAttribute('src');
   video.load();
  }
  dialog.classList.remove('fit-explainer');
  stopFitPlayback = () => {};
 };

 updateCaption();
 advisor.src = fitVideoURL('fit-advisor-source');
 main.src = fitVideoURL('fit-main-source');
 startPlayback();
 playback.focus();
}

let recruitmentPart=1, recruitmentPaused=false;
function talentPart1(){startTalentPart(1)}
function startTalentPart(part,index=0){
 recruitmentPart=part; recruitmentPaused=false;
 const turns=[talentPart1Turns,talentPart2Turns,talentPart3Turns][part-1];
 playDialogueSequence(turns,()=>recruitmentHandoff(part),index,part);
}
function recruitmentHandoff(part){
 rememberScene('follow-up',part);
 recruitmentPart=part; recruitmentPaused=true;
 const titles=['Working at Sephora','Applying to Sephora','Your application'];
 showDialog('Beauty Advisor',titles[part-1],'',true);
 if(part<3)action('Ask a follow-up question →',()=>startTalentPart(part+1),true);
 else action('Continue to application result →',completeTalentSelection,true);
 action('Replay dialogue',()=>startTalentPart(part));
}
function resumeRecruitment(){if(recruitmentPaused)recruitmentHandoff(recruitmentPart);else if(recruitmentPart>1)startTalentPart(recruitmentPart);else intro()}


function completeTalentSelection(){
 if(phase!==0||recruitmentPart!==3||!recruitmentPaused)return;
 recruitmentPaused=false;
 candidateExperience=selectionExperienceBonus;
 phase=1;
 updateHUD();
 hireNotice();
}
function hireNotice(){rememberScene('application');showDialog('Sephora Careers','Application successful.',`<div class="badge">✓</div><div class="eyebrow red">NEW ROLE UNLOCKED</div><h3 class="offer-role-title">OMT</h3><p class="offer-role-subtitle">Operations Management Trainee</p><p>Welcome to Sephora. Getting the right people in is only the beginning.</p><p class="engagement-change gain">(Candidate Experience +${candidateExperience} · A positive selection experience)</p>`,true);action('View your offer →',showQuestTwoOffer,true);action('Return to store',closeDialog)}
function showQuestTwoOffer(){
 rememberScene('offer');
 showDialog('Quest 02 · Behind the Growth','Your Sephora offer',`
  <div class="offer-stage">
   <div class="offer-shell" aria-hidden="true"></div>
   <article class="offer-letter" id="questOfferLetter" aria-hidden="true" aria-label="Sephora offer letter">
    <div class="brand">SEPHORA</div>
    <h3 class="offer-welcome">WELCOME TO SEPHORA</h3>
    <p>Dear Chloe, we’re delighted to offer you the role of</p>
    <strong class="offer-position">OMT</strong>
    <p class="offer-position-name">Operations Management Trainee</p>
    <p class="offer-motto">We Belong to Something Beautiful.</p>
   </article>
   <div class="offer-front" aria-hidden="true"></div>
   <div class="offer-flap" aria-hidden="true"></div>
   <div class="offer-ribbon" aria-hidden="true"></div>
   <div class="offer-closed-brand brand" aria-hidden="true">SEPHORA</div>
   <div class="offer-seal" aria-hidden="true">S</div>
   <button type="button" tabindex="-1" class="offer-hit" aria-label="Open offer envelope"></button>
  </div>`);
 dialog.classList.add('offer-dialog');
 const open=action('Open Offer →',()=>{
  if(open.hidden)return;
  $('.offer-stage').classList.add('offer-open');
  const opening=$('#offerOpenAudio');
  opening.currentTime=0;
  opening.play().catch(()=>{});
  $('#questOfferLetter').removeAttribute('aria-hidden');
  open.hidden=true;
  hit.hidden=true;
  accept.hidden=false;
  accept.focus();
 },true);
 const hit=$('.offer-hit');
 hit.onclick=()=>open.click();
 open.setAttribute('aria-controls','questOfferLetter');
 const accept=action('Accept Offer →',()=>{
  if(phase!==1||accept.hidden)return;
  phase=2;
  engagement=initialEngagement+candidateExperience;
  updateHUD();
  closeDialog();
  showToast('Quest 02 · Behind the Growth','Employee engagement '+engagement+'/100');
 },true);
 accept.hidden=true;
 open.focus();
}
function showToast(title,detail){const t=$('#toast');t.innerHTML=`<strong>${title}</strong><br>${detail}`;t.hidden=false;t.classList.add('flash');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>{t.hidden=true;t.classList.remove('flash')},3500)}
function showSettings(type){stopStoreGuide();stopMove();settings.hidden=false;markers[0].hidden=true;updatePrompt();$('#settingtag').textContent=type==='media'?'MEDIA SETUP':'PLAYER CONTROLS';const c=$('#settingsContent');if(type==='media'){c.replaceChildren();const heading=document.createElement('h2');heading.textContent='Dialogue voice-over · Parts 01–03';c.append(heading);for(const [key,label] of [['part1-chloe','Part 01 · Chloe'],['part1-advisor','Part 01 · Beauty Advisor'],['part2-chloe','Part 02 · Chloe'],['part2-advisor','Part 02 · Beauty Advisor'],['part3-chloe','Part 03 · Chloe'],['part3-advisor','Part 03 · Beauty Advisor']]){const row=document.createElement('div');row.className='assetrow';const info=document.createElement('div');const name=document.createElement('b');name.textContent=label;const status=document.createElement('p');status.textContent=media[key]?'Audio attached':'No audio attached';info.append(name,status);const input=document.createElement('input');input.type='file';input.accept='audio/*,.mp3,.wav,.m4a';input.setAttribute('aria-label',label+' voice-over');input.onchange=()=>{if(!input.files[0])return;if(media[key])URL.revokeObjectURL(media[key]);media[key]=URL.createObjectURL(input.files[0]);status.textContent=input.files[0].name};row.append(info,input);c.append(row)}}else{c.innerHTML='<h2>Explore the store</h2><p>WASD or the on-screen arrow pad: move freely.</p><p>Hold the left mouse button and drag to look around. Moving the mouse alone does not rotate the camera. On touchscreens, swipe the store to look around. Arrow keys also control the view.</p><p>Approach the Beauty Advisor and click or tap the pink marker or the interaction button. On desktop you can also press E. Use Locate Beauty Advisor to find the service counter.</p><p class="small">Esc closes the active panel. Your current progress remains intact.</p>'}$('#closeSettings').focus()}
function closeSettings(){settings.hidden=true;resetMouse();updatePrompt();canvas.focus()}
function resetGame(){clearTimeout(storeEntryTimer);storeEntryTimer=0;introExiting=false;currentScene=null;replayButton.disabled=true;stopSceneSounds();$('#offerOpenAudio').pause();stopStoreGuide();stopTabletReading();dialog.classList.remove('offer-dialog','tablet-dialog','learning-dialog','tablet-reading','tablet-interrupt');learningStep=0;pathsStep=0;tabletMarker.hidden=true;stopFitPlayback();stopDialogueVoice();stopChloe();music.pause();music.currentTime=0;chloePanel.hidden=true;stopMove();phase=0;recruitmentPart=1;recruitmentPaused=false;candidateExperience=0;engagement=null;started=false;eye=entry.at.slice();[yaw,pitch]=angles(entry.at,entry.look);dialog.hidden=true;settings.hidden=true;$('#hud').hidden=true;$('#startscreen').hidden=false;markers[0].hidden=true;$('#toast').hidden=true;updateHUD();$('#begin').focus()}

const chloeLines=["Hi, I'm Chloe, a recent graduate from the University of Nottingham Ningbo China, with a passion for beauty.","I'm looking for more than just a job. I want to grow, feel valued, and work somewhere my voice matters.","Could Sephora be the right place for me?","Let's find out."];
const chloePanel=$('#character'),voice=$('#chloeVoice'),music=$('#storeMusic');let introRAF=0,introStart=0,introRun=0,voiceURL='',musicURL='',introExiting=false;
const weights=chloeLines.map(x=>x.length+12),totalWeight=weights.reduce((a,b)=>a+b,0);
function drawChloe(progress){let remaining=Math.max(0,Math.min(1,progress))*totalWeight;let active=-1;const nodes=$('#chloeScript').children;for(let i=0;i<chloeLines.length;i++){let n=Math.min(chloeLines[i].length,Math.max(0,Math.floor(remaining)));if(n>0&&n<chloeLines[i].length)active=i;nodes[i].textContent=chloeLines[i].slice(0,n);const rest=document.createElement('span');rest.style.visibility='hidden';rest.textContent=chloeLines[i].slice(n);nodes[i].append(rest);remaining-=weights[i];nodes[i].classList.toggle('active',active===i)}$('#chloeProgress').style.width=Math.min(100,progress*100)+'%'}
const portrait=$('#chloePortrait');portrait.muted=true;
function stopChloe(){portrait.pause();introRun++;cancelAnimationFrame(introRAF);voice.pause();music.volume=.22}
function playChloe(){stopChloe();portrait.currentTime=0;if(!reduce)portrait.play().catch(()=>{});const token=introRun;introStart=performance.now();$('#chloeScript').replaceChildren(...chloeLines.map(()=>document.createElement('p')));drawChloe(0);let useVoice=!!voice.getAttribute('src');$('#chloeAudioNote').textContent=useVoice?'Chloe · English voice-over':'Chloe · Subtitles';if(useVoice){voice.currentTime=0;music.volume=.07;voice.play().catch(()=>{if(token===introRun){useVoice=false;music.volume=.22;introStart=performance.now();$('#chloeAudioNote').textContent='Audio unavailable · timed text preview'}})}function tick(now){if(token!==introRun||chloePanel.hidden)return;const progress=useVoice?(voice.ended?1:voice.duration>0&&Number.isFinite(voice.duration)?voice.currentTime/voice.duration:0):(now-introStart)/13000;drawChloe(progress);if(progress<1)introRAF=requestAnimationFrame(tick);else music.volume=.22}introRAF=requestAnimationFrame(tick)}
function openChloe(){rememberScene('prologue');$('#startscreen').hidden=true;chloePanel.hidden=false;chloePanel.classList.remove('chloe-exit');introExiting=false;playChloe();$('#chloeStart').focus()}
const storeGuideLine='I wonder what it’s like to work here. Let’s ask the Beauty Advisor.';
const storeGuideAudio=$('#storeGuideAudio'),storeGuideReplay=$('#storeGuideReplay');
let storeGuideTimer=0,storeGuideRun=0;

function stopStoreGuide(){
 storeGuideRun++;
 clearTimeout(storeGuideTimer);
 storeGuideTimer=0;
 const wasActive=!$('#storeGuideCaption').hidden;
 $('#storeGuideCaption').hidden=true;
 storeGuideReplay.hidden=true;
 storeGuideAudio.pause();
 if(wasActive)music.volume=.22;
}

function playStoreGuide(){
 stopStoreGuide();
 const run=storeGuideRun;
 $('#storeGuideText').textContent=storeGuideLine;
 $('#storeGuideCaption').hidden=false;
 storeGuideAudio.currentTime=0;
 music.volume=.07;
 storeGuideTimer=setTimeout(stopStoreGuide,6600);
 storeGuideAudio.play().catch(()=>{
  if(run!==storeGuideRun)return;
  clearTimeout(storeGuideTimer);
  storeGuideTimer=0;
  music.volume=.22;
  storeGuideReplay.hidden=false;
 });
}

storeGuideAudio.addEventListener('ended',()=>{
 if($('#storeGuideCaption').hidden)return;
 music.volume=.22;
 clearTimeout(storeGuideTimer);
 storeGuideTimer=setTimeout(stopStoreGuide,720);
});
storeGuideReplay.onclick=playStoreGuide;

const chapterPicker=$('#chapterPicker');
const chapterButton=$('#openChapters');
const replayButton=$('#replayScene');
const chapterGroups=[
 ['Arrival',[
  ['prologue','Meet Chloe'],['entry','Enter the store']
 ]],
 ['01 · Behind the CV',[
  ['talent-1','Working at Sephora'],['talent-2','Candidate experience'],
  ['talent-3','Selecting the right talent'],['fit','Three dimensions of fit'],
  ['application','Application result'],['offer','OMT offer']
 ]],
 ['02 · Behind the Growth',[
  ['learning','Learning opportunities'],['tablet','My Sephora Learning'],['reading','Chloe reads the tablet'],
  ['warning','Store notification'],['reflection','Chloe’s reflection'],['access','Course availability']
 ]],
 ['03 · Development Paths',[
  ['paths','BA · OMT · CMT']
 ]]
];
let currentScene=null;
let pausedForChapters=[];

function rememberScene(key,beat=0){
 currentScene={key,beat};
 replayButton.disabled=false;
}

function openChapterMenu(){
 stopMove();
 pausedForChapters=[voice,portrait,storeGuideAudio,dialogueAudio,$('#tabletLearningAudio'),...dialog.querySelectorAll('video')]
  .filter(player=>!player.paused&&!player.ended);
 pausedForChapters.forEach(player=>player.pause());
 chapterPicker.showModal();
}

function visitChapter(key,beat=0){
 if(!redraw)return;
 if(chapterPicker.open){
  pausedForChapters=[];
  chapterPicker.close();
 }
 resetGame();
 if(key==='prologue'){openChloe();return;}
 if(key==='entry'){enterStore();return;}

 started=true;
 $('#startscreen').hidden=true;
 $('#hud').hidden=false;
 if(key==='application'||key==='offer'){
  phase=1;
  candidateExperience=selectionExperienceBonus;
 }else if(['learning','tablet','reading','warning','reflection','access','shop-floor','paths'].includes(key)){
  phase=2;
  candidateExperience=selectionExperienceBonus;
  const steps={learning:beat,tablet:2,reading:3,warning:4,reflection:5,access:6,'shop-floor':7,paths:learningComplete};
  learningStep=steps[key];
  pathsStep=key==='paths'?beat:0;
  engagement=initialEngagement+candidateExperience-(learningStep>=5?learningPenalty:0);
 }
 const camera=phase===2&&!pathsUnlocked()?tabletView:ba;
 eye=camera.at.slice();
 [yaw,pitch]=angles(camera.at,camera.look);
 if(musicURL)music.play().catch(()=>{});
 updateHUD();
 if(key.startsWith('talent-')){
  startTalentPart(Number(key.at(-1)),beat);
 }else if(key==='guide'){
  intro();
 }else if(key==='fit'){
  recruitmentPart=3;
  showFitExplainer(talentPart3Turns[1],()=>recruitmentHandoff(3));
 }else if(key==='follow-up'){
  recruitmentHandoff(beat);
 }else if(key==='application'){
  hireNotice();
 }else if(key==='offer'){
  showQuestTwoOffer();
 }else if(key==='paths'){
  resumePaths();
 }else{
  resumeLearning();
 }
}

function installChapterNavigation(){
 const list=$('#chapterChoices');
 for(const [label,entries] of chapterGroups){
  const group=document.createElement('section');
  const heading=document.createElement('h3');
  heading.textContent=label;
  group.append(heading);
  for(const [key,name] of entries){
   const button=document.createElement('button');
   button.type='button';
   button.className='secondary';
   button.textContent=name;
   button.addEventListener('click',()=>visitChapter(key));
   group.append(button);
  }
  list.append(group);
 }
 chapterButton.onclick=openChapterMenu;
 replayButton.onclick=()=>{if(currentScene)visitChapter(currentScene.key,currentScene.beat);};
 $('#closeChapters').onclick=()=>chapterPicker.close();
 chapterPicker.addEventListener('close',()=>{
  const playback=pausedForChapters;
  pausedForChapters=[];
  playback.forEach(player=>player.play().catch(()=>{}));
 });
}

let storeEntryTimer=0;
function stopSceneSounds(){
 $('#tabletLearningAudio').pause();
 $('#tabletWarningAudio').pause();
}
function playSceneSound(id){
 const sound=$('#'+id);
 sound.currentTime=0;
 sound.play().catch(()=>{});
}
function enterStore(){if(introExiting)return;introExiting=true;rememberScene('entry');stopChloe();chloePanel.classList.add('chloe-exit');if(musicURL){music.volume=.22;music.play().catch(()=>{})}storeEntryTimer=setTimeout(()=>{storeEntryTimer=0;chloePanel.hidden=true;chloePanel.classList.remove('chloe-exit');started=true;$('#hud').hidden=false;updateHUD();canvas.focus();introExiting=false;playStoreGuide()},reduce?0:350)}
installChapterNavigation();
$('#chloeReplay').onclick=playChloe;$('#chloeSkip').onclick=()=>{stopChloe();drawChloe(1);$('#chloeAudioNote').textContent='Introduction skipped · ready to enter'};$('#chloeStart').onclick=()=>{if(!failed&&redraw)enterStore();};
$('#voiceFile').onchange=e=>{const f=e.target.files[0];if(!f)return;stopChloe();if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL=URL.createObjectURL(f);voice.src=voiceURL;playChloe()};$('#musicFile').onchange=e=>{const f=e.target.files[0];if(!f)return;music.pause();if(musicURL)URL.revokeObjectURL(musicURL);musicURL=URL.createObjectURL(f);music.src=musicURL;music.volume=voice.paused ? .22 : .07;music.play().catch(()=>{})};voice.addEventListener('ended',()=>music.volume=.22);voice.addEventListener('error',()=>{if(!chloePanel.hidden){stopChloe();drawChloe(1);$('#chloeAudioNote').textContent='Audio could not be played · full text shown'}});
$('#begin').onclick=openChloe;$('#restart').onclick=resetGame;$('#guide').onclick=aimBA;$('#help').onclick=()=>showSettings('help');$('#closeSettings').onclick=closeSettings;$('#closeDialog').onclick=closeDialog;$('#prompt').onclick=interact;markers[0].onclick=()=>{if(nearBA())interact();else showToast('Beauty Advisor','Walk closer or use Locate Beauty Advisor.')};
tabletMarker.onclick=()=>{if(nearTablet())interact();else showToast('Learning Tablet','Walk closer or use Locate Learning Tablet.')};
window.addEventListener('keydown',e=>{if(chapterPicker.open)return;if(e.code==='Escape'){if(!settings.hidden)closeSettings();else if(!dialog.hidden)closeDialog();return}if(blocked()||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)interact();return}if(movementKeys.has(e.code)){e.preventDefault();motion=null;held.add(e.code)}});
window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',stopMove);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMove()});
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;b.addEventListener('pointerdown',e=>{if(blocked())return;e.preventDefault();b.setPointerCapture(e.pointerId);held.add(k);motion=null});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held.delete(k))}
canvas.addEventListener('pointerdown',e=>{if(blocked()||!redraw||lookPointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();motion=null;lookPointer=e.pointerId;mousePosition=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging')});
canvas.addEventListener('pointermove',e=>{if(blocked()||!redraw||motion||e.pointerId!==lookPointer)return;if(e.pointerType==='mouse'&&(e.buttons&1)===0){resetMouse();return}const next=[e.clientX,e.clientY];if(mousePosition){mouseYaw+=(next[0]-mousePosition[0])*.003;mousePitch-=(next[1]-mousePosition[1])*.003}mousePosition=next});
function endLook(e){if(e.pointerId!==lookPointer)return;lookPointer=null;mousePosition=null;canvas.classList.remove('dragging');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,endLook);

function lookWithMouse(dt){const blend=1-Math.exp(-dt*28);const dx=Math.abs(mouseYaw)<.0001?mouseYaw:mouseYaw*blend,dy=Math.abs(mousePitch)<.0001?mousePitch:mousePitch*blend;yaw+=dx;pitch=Math.max(-1.02,Math.min(1.02,pitch+dy));mouseYaw-=dx;mousePitch-=dy}
// Plan-view collision boxes from the Blender layout, in metres.
const obstacles=[
 [-3.64,-1.13,-2.94,-1.34],[1.18,3.55,-1.98,-.43],
 [-3.49,-1.13,3.35,4.9],[1.13,3.49,3.88,5.44],
 [-3.49,-1.13,7.46,9.04],[1.13,3.49,7.85,9.4],
 [1.39,3.34,10.37,12.26],[-5.43,-2.66,10.9,12.5],
 [-5.96,-5.16,-2.95,13.7],[5.0,5.96,.38,13.7],
 [4.05,5.92,-2.87,.12],[4.75,5.8,-3.9,-3.43],
 [4.25,4.7,-3.39,-2.93]
];
function canWalk(x,y){
 const radius=.18;
 return x>-5.75&&x<5.75&&y>-11.5&&y<13.2&&!obstacles.some(([l,r,b,t])=>x>l-radius&&x<r+radius&&y>b-radius&&y<t+radius);
}
function walk(dt){
  const axis=(plus,minus)=>Number(held.has(plus))-Number(held.has(minus));
  yaw+=axis('ArrowRight','ArrowLeft')*1.7*dt;
  pitch=Math.max(-1.02,Math.min(1.02,pitch+axis('ArrowUp','ArrowDown')*1.45*dt));
  const f=axis('KeyW','KeyS'), r=axis('KeyD','KeyA');
  if(!f&&!r)return;
  const d=2.6*dt/Math.hypot(f,r);
  const x=eye[0]+d*(Math.sin(yaw)*f+Math.cos(yaw)*r);
  const y=eye[1]+d*(Math.cos(yaw)*f-Math.sin(yaw)*r);
  if(canWalk(x,eye[1]))eye[0]=x;
  if(canWalk(eye[0],y))eye[1]=y;
}
const vs=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 uv;
uniform mat4 model,viewProjection;
out vec3 n;out vec3 p;out vec2 st;
void main(){vec4 world=model*vec4(pos,1.);p=world.xyz;n=mat3(transpose(inverse(model)))*norm;st=uv;gl_Position=viewProjection*world;}`;
const fs=`#version 300 es
precision highp float;
in vec3 n;in vec3 p;in vec2 st;
uniform vec3 base;uniform float glow;uniform bool textured;uniform sampler2D tex;
out vec4 frag;
void main(){
vec3 N=normalize(gl_FrontFacing?n:-n);
vec3 c=textured?pow(texture(tex,st).rgb,vec3(2.2)):base;
float k=.71+.21*max(dot(N,normalize(vec3(.32,-.45,.84))),0.)+.19*max(N.z,0.);
float bounce=.06*max(dot(N,normalize(vec3(-.7,.3,.35))),0.);
vec3 col=c*(k+bounce)+c*min(glow,2.)*.65;
frag=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}`;
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const normalize=v=>{let n=Math.hypot(...v);return v.map(x=>x/n)};
function matrices(w,h){
  const f=[Math.sin(yaw)*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)];
  const r=[Math.cos(yaw),-Math.sin(yaw),0],u=[-f[2]*Math.sin(yaw),-f[2]*Math.cos(yaw),Math.cos(pitch)];
  const a=w/h,F=Math.min(2.33,1.23*a),z=.06,far=85;
  const v=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1];
  const p=[F/a,0,0,0,0,F,0,0,0,0,(far+z)/(z-far),-1,0,0,2*far*z/(z-far),0];
  const m=new Float32Array(16);
  for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)m[4*col+row]+=p[4*k+row]*v[4*col+k];
  return m;
}
function decode(s){if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a}
async function getStoreAsset(path){
 const response=await fetch(path,{signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error('Could not load '+path+' (HTTP '+response.status+').');
 return response;
}
async function loadMesh(path){
 const response=await getStoreAsset(path);
 const packed=await response.arrayBuffer();
 return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function start(){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
 if(!gl)throw Error('This browser does not support WebGL 2.');
 const meta=await getStoreAsset('assets-v35/store.json').then(response=>response.json());
 function shader(kind,source){const x=gl.createShader(kind);gl.shaderSource(x,source);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=Object.fromEntries(['model','viewProjection','base','glow','textured','tex'].map(k=>[k,gl.getUniformLocation(program,k)]));
 async function loadTexture(blob){
  const pixels=await createImageBitmap(blob,{imageOrientation:'flipY'});
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);pixels.close();
  return texture;
 }
 const meshes=Array(meta.entrance.items.length+meta.displays.items.length);
 const materialLoads=new Map();
 let sceneRevision=0, tablet=null;

 function getMaterial(index){
  if(!materialLoads.has(index)){
   const material=meta.materials[index];
   const load=material.t
    ? getStoreAsset(material.t).then(response=>response.blob()).then(loadTexture).then(texture=>({...material,texture}))
    : Promise.resolve(material);
   materialLoads.set(index,load);
  }
  return materialLoads.get(index);
 }

 function meshBuffer(vertices){
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for(let j=0;j<3;j++){
   gl.enableVertexAttribArray(j);
   gl.vertexAttribPointer(j,j===2?2:3,gl.FLOAT,false,32,[0,12,24][j]);
  }
  return vao;
 }

 async function addStoreLayer(layer){
  const ids=[...new Set(layer.items.map(([,material])=>material))];
  const [bytes,materials]=await Promise.all([
   loadMesh(layer.mesh),
   Promise.all(ids.map(async index=>[index,await getMaterial(index)]))
  ]);
  const byId=new Map(materials),buffers=new Map();
  for(const [slot,i,[offset,count],model] of layer.items){
   if(!buffers.has(offset))buffers.set(offset,meshBuffer(new Float32Array(bytes,offset,count*8)));
   meshes[slot]={vao:buffers.get(offset),count,model,m:byId.get(i)};
  }
  sceneRevision++;
 }

 async function addTablet(){
  const [bytes,body,home,notice]=await Promise.all([
   loadMesh('assets-v35/tablet-mesh.gz'),
   ...[tabletAssets.bodyTexture,tabletAssets.home,tabletAssets.notice].map(encoded=>loadTexture(new Blob([decode(encoded)])))
  ]);
  function part(offset,count,texture,g){
   const vao=meshBuffer(new Float32Array(bytes,offset,count*8));
   return {vao,count,model:tabletAssets.model,m:{c:[1,1,1],g,texture}};
  }
  const screen=part(tabletAssets.bodyCount*32,6,home,.22);
  tablet={screen,home,notice};
  meshes.push(part(0,tabletAssets.bodyCount,body,0),screen);
  sceneRevision++;
 }

 await addStoreLayer(meta.entrance);
 const white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.065,.055,.065,1);
 let lastFrame="", lastTime=null;
 redraw=function(now){
  const dt=lastTime===null?0:Math.min(.05,Math.max(0,(now-lastTime)/1000));
  lastTime=now;
  if(!blocked()&&held.size)walk(dt);
  if(!blocked()&&(mouseYaw||mousePitch))lookWithMouse(dt);
  if(motion){let t=Math.min(1,(now-motion.start)/1070);t=t*t*(3-2*t);
   const v=motion.from.map((k,i)=>k+(motion.to[i]-k)*t);eye=v.slice(0,3);yaw=v[3];pitch=v[4];if(t===1)motion=null}
  const rect=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.35),w=Math.max(1,Math.round(rect.width*d)),h=Math.max(1,Math.round(rect.height*d));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const frame=[sceneRevision,w,h,...eye,yaw,pitch,phase,learningStep,started,dialog.hidden,settings.hidden].join(",");if(frame===lastFrame){requestAnimationFrame(redraw);return}lastFrame=frame;
  const vp=matrices(w,h);
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(loc.viewProjection,false,vp);
  if(tablet)tablet.screen.m.texture=learningStep>=4&&learningStep<learningComplete?tablet.notice:tablet.home;
  for(const mesh of meshes){
   if(!mesh)continue;
   const {vao,count,model,m}=mesh;
   gl.bindVertexArray(vao);gl.uniformMatrix4fv(loc.model,false,model);gl.uniform3fv(loc.base,m.c);gl.uniform1f(loc.glow,m.g);gl.uniform1i(loc.textured,m.texture?1:0);gl.bindTexture(gl.TEXTURE_2D,m.texture||white);gl.drawArrays(gl.TRIANGLES,0,count)}
  for(let i=0;i<markers.length;i++){
   const [x,y,z]=ba.mark, W=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
   const X=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/W,Y=(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/W;
   const b=markers[i];b.hidden=!started||!dialog.hidden||(phase>=2&&!pathsUnlocked())||W<=.2||Math.abs(X)>.94||Math.abs(Y)>.88;
   if(!b.hidden){b.style.left=(50+50*X)+'%';b.style.top=(50-50*Y)+'%';b.classList.toggle('near',nearBA());b.querySelector('span').textContent=(phase===0||pathsUnlocked())?'Beauty Advisor':'Application update';}
  }
  const [tx,ty,tz]=tabletAssets.mark,tw=vp[3]*tx+vp[7]*ty+vp[11]*tz+vp[15];
  const sx=(vp[0]*tx+vp[4]*ty+vp[8]*tz+vp[12])/tw,sy=(vp[1]*tx+vp[5]*ty+vp[9]*tz+vp[13])/tw;
  tabletMarker.hidden=blocked()||phase<2||learningStep===learningComplete||tw<=.2||Math.abs(sx)>.94||Math.abs(sy)>.88;
  if(!tabletMarker.hidden){
   tabletMarker.style.left=(50+50*sx)+'%';
   tabletMarker.style.top=(50-50*sy)+'%';
   tabletMarker.classList.toggle('near',nearTablet());
  }
  updatePrompt();
  requestAnimationFrame(redraw);
 };
 stage.classList.add('ready');
 chapterButton.disabled=false;
 $('#storeLoadStatus').hidden=true;
 $('#chloeStart').disabled=false;
 requestAnimationFrame(redraw);
 Promise.allSettled([addStoreLayer(meta.displays),addTablet()]).then(results=>{
  for(const result of results)if(result.status==='rejected')console.error('Additional store assets could not load.',result.reason);
 });
}
window.addEventListener('DOMContentLoaded',()=>{
 const begin=$('#begin'), enter=$('#chloeStart'), status=$('#storeLoadStatus');
 start().catch(error=>{
  console.error(error);
  failed=true;
  status.textContent='The 3D store could not load. '+error.message;
  $('#error').hidden=false;
  $('#error').textContent=status.textContent;
  $('#reloadStore').hidden=false;
 });
 begin.disabled=false;
 begin.textContent='START YOUR JOURNEY  →';
 enter.disabled=true;
});

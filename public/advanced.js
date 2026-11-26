/* Reading, agreement and narrative reasoning. All content is bundled offline. */
const ADVANCED_MODES=['correction','context','story'];
const ADVANCED_LEVELS=['1 · Bază','2 · Dezvoltare','3 · Raționament','4 · Relații și acorduri','5 · Expert'];
function advancedPool(mode,level,group=settings.group){const data=mode==='correction'?CORRECTION_DATA:mode==='context'?CONTEXT_DATA:STORY_DATA;return data.filter(e=>e.level===level&&(group==='all'||e.group===group));}
function showAdvancedGames(){
  session=null;setView('home');app.className='sentence-menu advanced-menu';
  app.innerHTML=`<div class="back-row"><button class="round" onclick="showSentenceGames()" aria-label="Înapoi la propoziții">‹</button></div>`+heading('Limbaj avansat','')+`<section class="games">${tile('correction','✓','Corectare','#dff4ee')}${tile('context','?','Sensul potrivit','#fff0ce')}${tile('story','≡','Firul poveștii','#e9e2ff')}</section>`;
}
function nextAdvancedRound(){
  const list=advancedPool(session.mode,session.advancedLevel),available=list.filter(e=>!session.advancedUsed.includes(e.id));
  if(!available.length)session.advancedUsed=[];
  session.advancedEntry=sample(available.length?available:list,1)[0];session.advancedUsed.push(session.advancedEntry.id);renderAdvancedRound();
}
function advancedHeader(){return `<div class="advanced-toolbar"><span class="word-level" aria-label="Nivel ${session.advancedLevel} din 5">${'●'.repeat(session.advancedLevel)}<span aria-hidden="true">${'○'.repeat(5-session.advancedLevel)}</span></span></div>`;}
function renderAdvancedRound(){
  app.classList.add('advanced-screen');
  if(session.mode==='correction')renderCorrection();else if(session.mode==='context')renderContext();else renderStory();
}
function renderCorrection(){
  const e=session.advancedEntry;session.correctionWords=[...e.words];for(const error of e.errors)session.correctionWords[error.index]=error.wrong;
  session.correctedIndices=[];session.correctionSelected=-1;
  app.innerHTML=chrome(MODES[session.mode])+`<section class="advanced-game correction-game" aria-label="Corectare, nivel ${session.advancedLevel}">${advancedHeader()}<div class="correction-text" role="group" aria-label="Propoziția de corectat"></div><div class="correction-options" role="group" aria-label="Variante de înlocuire"></div><div class="correction-progress" aria-label="Corecturi realizate"></div></section>`+footer();updateCorrection();
}
function updateCorrection(){
  const entry=session.advancedEntry;
  $('.correction-text').innerHTML=session.correctionWords.map((word,i)=>`<button class="correction-word ${session.correctionSelected===i?'selected':''} ${session.correctedIndices.includes(i)?'solved':''}" data-correction-word="${i}" onclick="selectCorrectionWord(${i})" ${session.done||session.correctedIndices.includes(i)?'disabled':''} aria-label="Cuvântul ${i+1}: ${esc(word)}">${esc(word)}</button>`).join('')+'<span aria-hidden="true">.</span>';
  const error=entry.errors.find(e=>e.index===session.correctionSelected);
  $('.correction-options').innerHTML=error?session.correctionChoices.map(word=>`<button class="advanced-choice" data-correction-choice="${esc(word)}" onclick="answerCorrection(this.dataset.correctionChoice)" ${session.done?'disabled':''}>${esc(word)}</button>`).join(''):'<span class="correction-placeholder" aria-hidden="true">✎</span>';
  $('.correction-progress').innerHTML=`<span aria-label="${session.correctedIndices.length} din ${entry.errors.length} corecturi">${session.correctedIndices.length} / ${entry.errors.length}</span>`;
}
function selectCorrectionWord(index){
  if(!session||session.mode!=='correction'||session.done||session.blocked||session.correctedIndices.includes(index)||index<0||index>=session.correctionWords.length)return;
  const error=session.advancedEntry.errors.find(e=>e.index===index);session.attempts++;
  if(!error){session.roundAttempts++;wrongFeedback($(`[data-correction-word="${index}"]`));return;}
  session.correctionSelected=index;session.correctionChoices=sample(error.choices);updateCorrection();
}
function answerCorrection(word){
  if(!session||session.mode!=='correction'||session.done||session.blocked||session.correctionSelected<0)return;
  const index=session.correctionSelected,error=session.advancedEntry.errors.find(e=>e.index===index);if(!error||!error.choices.includes(word))return;
  session.attempts++;
  if(word!==session.advancedEntry.words[index]){session.roundAttempts++;wrongFeedback([...document.querySelectorAll('[data-correction-choice]')].find(e=>e.dataset.correctionChoice===word));return;}
  session.correctionWords[index]=word;session.correctedIndices.push(index);session.correctionSelected=-1;updateCorrection();
  if(session.correctedIndices.length===session.advancedEntry.errors.length){completeExtra($('.correction-text'));updateCorrection();}else correctFeedback($(`[data-correction-word="${index}"]`),false);
}
function renderContext(){
  const entry=session.advancedEntry;session.contextOptions=sample(entry.options);
  app.innerHTML=chrome(MODES[session.mode])+`<section class="advanced-game context-game" aria-label="Sensul potrivit, nivel ${session.advancedLevel}">${advancedHeader()}${entry.context?`<div class="context-text">${esc(entry.context)}</div>`:''}<div class="context-prompt">${esc(entry.prompt).replace('___','<span class="context-gap" aria-label="Cuvânt lipsă">…</span>')}</div><div class="context-options" role="group" aria-label="Variante de răspuns">${session.contextOptions.map(word=>`<button class="advanced-choice" data-context-choice="${esc(word)}" onclick="answerContext(this.dataset.contextChoice,this)">${esc(word)}</button>`).join('')}</div></section>`+footer();
}
function answerContext(value,button){
  if(!session||session.mode!=='context'||session.done||session.blocked||!session.contextOptions.includes(value))return;
  session.attempts++;const el=button||[...document.querySelectorAll('[data-context-choice]')].find(e=>e.dataset.contextChoice===value);
  if(value===session.advancedEntry.answer){el?.classList.add('correct');completeExtra(el);document.querySelectorAll('[data-context-choice]').forEach(b=>b.disabled=true);}else{session.roundAttempts++;wrongFeedback(el);}
}
function renderStory(){
  const entry=session.advancedEntry;session.storyPlaced=entry.steps.map(()=>null);session.storyMoves=[];session.storyActive=0;session.storyReviewIndex=0;session.storyPage=0;session.storyWrong=false;
  const extras=(entry.extras||['Un pește cântă în copac.','Pisica locuiește pe Lună.']).filter(s=>!entry.steps.includes(s));
  let values=sample([...entry.steps,...extras]);
  const solved=items=>items.some((_,i)=>entry.steps.every((s,j)=>items[i+j]===s));
  for(let tries=0;tries<32&&solved(values);tries++)values=sample([...entry.steps,...extras]);
  if(solved(values)){values=[];for(let i=0;i<Math.max(entry.steps.length,extras.length);i++){if(i<entry.steps.length)values.push(entry.steps[i]);if(i<extras.length)values.push(extras[i]);}}
  session.storyTiles=values.map((text,id)=>({text,id}));
  app.innerHTML=chrome(MODES[session.mode])+`<section class="advanced-game story-game" aria-label="Firul poveștii, nivel ${session.advancedLevel}">${advancedHeader()}<div class="story-slots" role="group" aria-label="Ordinea întâmplărilor"></div><div class="story-review" aria-live="polite"></div><div class="story-bank" role="group" aria-label="Întâmplări amestecate"></div><div class="story-pagination"></div><div class="story-tools"><button class="secondary" id="story-undo" onclick="undoStory()" aria-label="Retrage ultima întâmplare">↶</button><button class="secondary" id="story-reset" onclick="resetStory()" aria-label="Golește ordinea poveștii">↺</button></div></section>`+footer();updateStory();
}
function storyTextAt(index){return session.storyTiles.find(t=>t.id===session.storyPlaced[index])?.text||'';}
function updateStory(){
  const used=session.storyPlaced.filter(id=>id!==null),available=session.storyTiles.filter(t=>!used.includes(t.id)),pages=Math.ceil(available.length/2);session.storyPage=Math.max(0,Math.min(pages-1,session.storyPage));
  const start=Math.min(session.storyPage*2,Math.max(0,available.length-2));
  $('.story-slots').innerHTML=session.storyPlaced.map((id,i)=>`<button class="story-slot ${session.storyActive===i?'active':''} ${id!==null?'filled':''} ${session.storyWrong?'incorrect':''} ${session.done?'solved':''}" data-story-slot="${i}" onclick="chooseStorySlot(${i})" ${session.done?'disabled':''} aria-label="Poziția ${i+1}${id!==null?', completată':', goală'}" aria-pressed="${session.storyActive===i}">${i+1}${id!==null?'<span aria-hidden="true">✓</span>':''}</button>`).join('');
  const review=storyTextAt(session.storyReviewIndex);$('.story-review').innerHTML=review?`<span class="story-review-number" aria-hidden="true">${session.storyReviewIndex+1}</span><span>${esc(review)}</span>`:'<span class="story-review-empty" aria-hidden="true">…</span>';
  $('.story-bank').innerHTML=available.slice(start,start+2).map(t=>`<button class="story-piece" data-story-tile="${t.id}" onclick="pickStoryStep(${t.id})" ${session.done||used.includes(t.id)?'disabled':''}>${esc(t.text)}</button>`).join('');
  $('.story-pagination').innerHTML=`<button class="secondary" onclick="storyBankPage(${session.storyPage-1})" aria-label="Întâmplările anterioare" ${session.storyPage===0?'disabled':''}>‹</button><span>${session.storyPage+1} / ${pages}</span><button class="secondary" onclick="storyBankPage(${session.storyPage+1})" aria-label="Întâmplările următoare" ${session.storyPage===pages-1?'disabled':''}>›</button>`;
  $('#story-undo').disabled=session.done||!session.storyMoves.length;$('#story-reset').disabled=session.done||!used.length;
  bindStoryDrag();
}
function storyBankPage(page){if(!session||session.mode!=='story')return;session.storyPage=page;updateStory();}
function chooseStorySlot(index){if(!session||session.mode!=='story'||session.done||session.blocked||index<0||index>=session.storyPlaced.length)return;session.storyActive=index;session.storyReviewIndex=index;updateStory();}
function pickStoryStep(id,index=session?.storyActive){
  if(!session||session.mode!=='story'||session.done||session.blocked||!Number.isInteger(index)||index<0||index>=session.storyPlaced.length||session.storyPlaced.includes(id)||!session.storyTiles.some(t=>t.id===id))return;
  session.attempts++;session.storyPlaced[index]=id;session.storyMoves=session.storyMoves.filter(i=>i!==index);session.storyMoves.push(index);session.storyReviewIndex=index;session.storyActive=session.storyPlaced.findIndex(id=>id===null);session.storyWrong=false;updateStory();checkStory();
}
function checkStory(){
  if(session.storyPlaced.some(id=>id===null))return;
  if(session.advancedEntry.steps.every((text,i)=>storyTextAt(i)===text)){completeExtra($('.story-slots'));updateStory();}
  else{session.roundAttempts++;session.storyWrong=true;updateStory();wrongFeedback($('.story-slots'));}
}
function removeStoryStep(index){
  if(!session||session.mode!=='story'||session.done||session.blocked||index<0||index>=session.storyPlaced.length||session.storyPlaced[index]===null)return;
  const id=session.storyPlaced[index];session.storyPlaced[index]=null;session.storyMoves=session.storyMoves.filter(i=>i!==index);session.storyActive=index;session.storyReviewIndex=index;session.storyPage=Math.floor(session.storyTiles.filter(t=>!session.storyPlaced.includes(t.id)).findIndex(t=>t.id===id)/2);session.storyWrong=false;updateStory();
}
function undoStory(){if(!session||session.done||session.blocked)return;const i=session.storyMoves.at(-1);if(i!==undefined)removeStoryStep(i);}
function resetStory(){if(!session||session.mode!=='story'||session.done||session.blocked)return;session.storyPlaced.fill(null);session.storyMoves=[];session.storyActive=0;session.storyReviewIndex=0;session.storyPage=0;session.storyWrong=false;updateStory();}
function bindStoryDrag(){
  document.querySelectorAll('[data-story-tile]:not(:disabled)').forEach(el=>{
    let origin=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.button!==0||session?.done||session?.blocked)return;origin={x:e.clientX,y:e.clientY};moved=false;el.setPointerCapture(e.pointerId);});
    el.addEventListener('pointermove',e=>{if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8){moved=true;el.classList.add('dragging');}});
    el.addEventListener('pointerup',e=>{if(!origin)return;origin=null;el.classList.remove('dragging');if(!moved)return;el.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();},{once:true,capture:true});const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-story-slot]');if(target)pickStoryStep(Number(el.dataset.storyTile),Number(target.dataset.storySlot));});
    el.addEventListener('pointercancel',()=>{origin=null;moved=false;el.classList.remove('dragging');});
  });
}
document.addEventListener('keydown',e=>{if(session?.mode!=='story'||session.done||session.blocked||modal.open||e.target.matches('input,select,textarea'))return;if(e.key==='Backspace'){e.preventDefault();undoStory();}});

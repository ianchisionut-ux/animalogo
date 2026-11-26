/* Sentence building uses word-piece IDs, including repeated words. */
const SENTENCE_MODES=['sentence','sentenceMissing'];
const SENTENCE_LEVELS=[
  {label:'1 · Enunțuri scurte · 3 cuvinte',extras:2},
  {label:'2 · Propoziții · 4–5 cuvinte',extras:2},
  {label:'3 · Propoziții dezvoltate · 5–6 cuvinte',extras:2},
  {label:'4 · Detalii și legături · 7–8 cuvinte',extras:3},
  {label:'5 · Fraze · 9–10 cuvinte',extras:4}
];
function sentencePool(level,group=settings.group){return SENTENCE_DATA.filter(s=>s.level===level&&(group==='all'||s.group===group));}
function showSentenceGames(){
  session=null;setView('home');app.className='sentence-menu';
  app.innerHTML=`<div class="back-row"><button class="round" onclick="goHome()" aria-label="Înapoi la jocuri">‹</button></div>`+heading('Propoziții','')+`<section class="games">${tile('sentence','▤','Ordinea cuvintelor','#dff4ee')}${tile('sentenceMissing','…','Cuvinte lipsă','#efe5ff')}${tile('advanced','≡','Limbaj avansat','#e9e2ff')}</section>`;
}
function nextSentenceRound(){
  const list=sentencePool(session.sentenceLevel),used=session.sentenceUsed||[];
  const available=list.filter(s=>!used.includes(s.id));
  if(!available.length)session.sentenceUsed=[];
  session.sentenceEntry=sample(available.length?available:list,1)[0];
  session.sentenceUsed.push(session.sentenceEntry.id);renderSentence();
}
function normalizeSentenceWord(word){return word.normalize('NFC').toLocaleLowerCase('ro-RO');}
function sentenceSolutions(){return [session.sentenceEntry.words,...(session.sentenceEntry.variants||[])].map(words=>words.map(normalizeSentenceWord));}
function renderSentence(){
  const entry=session.sentenceEntry,level=session.sentenceLevel,words=entry.words.map(normalizeSentenceWord);
  session.sentenceWords=words;session.sentencePlaced=words.map(()=>null);session.sentenceMoves=[];session.sentencePage=0;session.sentenceWrong=false;
  const count=Math.min(words.length-1,Math.max(2,Math.ceil(words.length*(level<=2?.5:level===3?.6:level===4?.75:.85))));
  const holes=session.mode==='sentenceMissing'?sample(words.map((_,i)=>i),count):words.map((_,i)=>i);
  session.sentenceFixed=words.map((_,i)=>i).filter(i=>!holes.includes(i));
  const required=holes.map(i=>words[i]),extras=sample([...new Set(entry.extras.map(normalizeSentenceWord))].filter(w=>!words.includes(w)),SENTENCE_LEVELS[level-1].extras);
  let bank=sample([...required,...extras]);
  const solutions=[entry.words,...(entry.variants||[])].map(words=>words.map(normalizeSentenceWord));
  const revealsSolution=values=>solutions.some(solution=>values.some((_,offset)=>solution.every((word,i)=>values[offset+i]===word)));
  for(let attempt=0;attempt<32&&revealsSolution(bank);attempt++)bank=sample([...required,...extras]);
  if(revealsSolution(bank)){bank=[];for(let i=0;i<Math.max(required.length,extras.length);i++){if(i<required.length)bank.push(required[i]);if(i<extras.length)bank.push(extras[i]);}}
  session.sentenceTiles=bank.map((word,id)=>({word,id}));session.sentenceActive=Math.min(...holes);
  app.classList.add('sentence-screen');
  app.innerHTML=chrome(MODES[session.mode])+`<section class="sentence-game" data-level="${level}" aria-label="Joc de propoziții, nivel ${level}">
    <div class="sentence-toolbar"><span class="word-level" aria-label="Nivel ${level} din 5">${'●'.repeat(level)}<span aria-hidden="true">${'○'.repeat(5-level)}</span></span><button class="secondary" id="sentence-hint" onclick="hintSentenceWord()" aria-label="Indiciu: completează un cuvânt">✦</button></div>
    <div class="sentence-slots" role="group" aria-label="Propoziția de construit"></div>
    <div class="sentence-bank" role="group" aria-label="Cuvinte amestecate"></div>
    <div class="sentence-pagination"></div>
    <div class="sentence-tools"><button class="secondary" id="sentence-undo" onclick="undoSentenceWord()" aria-label="Retrage ultimul cuvânt">↶</button><button class="secondary" id="sentence-reset" onclick="resetSentenceWords()" aria-label="Golește cuvintele introduse">↺</button></div>
  </section>`+footer();updateSentenceBoard();
}
function sentenceWordAt(index){if(session.sentenceFixed.includes(index))return session.sentenceWords[index];return session.sentenceTiles.find(t=>t.id===session.sentencePlaced[index])?.word||'';}
function nextSentenceSlot(){return session.sentenceWords.findIndex((_,i)=>!session.sentenceFixed.includes(i)&&session.sentencePlaced[i]===null);}
function updateSentenceBoard(){
  const used=session.sentencePlaced.filter(id=>id!==null),pages=Math.ceil(session.sentenceTiles.length/6);
  session.sentencePage=Math.max(0,Math.min(pages-1,session.sentencePage));
  $('.sentence-slots').innerHTML=session.sentenceWords.map((_,i)=>{
    const fixed=session.sentenceFixed.includes(i),word=sentenceWordAt(i);
    return `<button class="sentence-slot ${fixed?'fixed':''} ${session.sentenceActive===i&&!session.done?'active':''} ${session.sentenceWrong?'incorrect':''} ${session.done?'solved':''}" data-sentence-slot="${i}" onclick="chooseSentenceSlot(${i})" ${fixed||session.done?'disabled':''} aria-label="Cuvântul ${i+1}${word?': '+esc(word):', gol'}"><span>${word?esc(word):`<span class="slot-number" aria-hidden="true">${i+1}</span>`}</span>${i===session.sentenceWords.length-1?'<span class="sentence-dot" aria-hidden="true">.</span>':''}</button>`;
  }).join('');
  $('.sentence-bank').innerHTML=session.sentenceTiles.slice(session.sentencePage*6,session.sentencePage*6+6).map(t=>`<button class="sentence-piece" data-sentence-word="${t.id}" onclick="pickSentenceWord(${t.id})" ${used.includes(t.id)||session.done?'disabled':''} aria-label="Cuvânt: ${esc(t.word)}">${esc(t.word)}</button>`).join('');
  $('.sentence-pagination').innerHTML=pages>1?`<button class="secondary" onclick="sentenceBankPage(${session.sentencePage-1})" aria-label="Cuvintele anterioare" ${session.sentencePage===0?'disabled':''}>‹</button><span aria-label="Pagina ${session.sentencePage+1} din ${pages}">${session.sentencePage+1} / ${pages}</span><button class="secondary" onclick="sentenceBankPage(${session.sentencePage+1})" aria-label="Cuvintele următoare" ${session.sentencePage===pages-1?'disabled':''}>›</button>`:'';
  $('#sentence-undo').disabled=session.done||!session.sentenceMoves.length;$('#sentence-reset').disabled=session.done||!used.length;$('#sentence-hint').disabled=session.done;bindSentenceDrag();
}
function sentenceBankPage(page){if(!session||!SENTENCE_MODES.includes(session.mode))return;session.sentencePage=page;updateSentenceBoard();}
function chooseSentenceSlot(index){
  if(!session||session.done||session.blocked||session.sentenceFixed.includes(index))return;
  if(session.sentencePlaced[index]!==null){removeSentenceWord(index);return;}session.sentenceActive=index;updateSentenceBoard();
}
function pickSentenceWord(id,slot=session?.sentenceActive){
  if(!session||!SENTENCE_MODES.includes(session.mode)||session.done||session.blocked||!Number.isInteger(slot)||slot<0||slot>=session.sentenceWords.length||session.sentenceFixed.includes(slot)||session.sentencePlaced.includes(id)||!session.sentenceTiles.some(t=>t.id===id))return;
  session.attempts++;session.sentencePlaced[slot]=id;session.sentenceMoves=session.sentenceMoves.filter(i=>i!==slot);session.sentenceMoves.push(slot);session.sentenceActive=nextSentenceSlot();session.sentenceWrong=false;updateSentenceBoard();checkSentence();
}
function checkSentence(){
  const words=session.sentenceWords.map((_,i)=>sentenceWordAt(i));if(words.some(w=>!w))return;
  if(sentenceSolutions().some(solution=>solution.every((word,i)=>word===words[i]))){session.sentenceActive=-1;completeExtra($('.sentence-slots'));updateSentenceBoard();}
  else{session.roundAttempts++;session.sentenceWrong=true;updateSentenceBoard();wrongFeedback($('.sentence-slots'));}
}
function removeSentenceWord(index){
  if(!session||session.done||session.blocked||session.sentenceFixed.includes(index)||session.sentencePlaced[index]===null)return;
  session.sentencePlaced[index]=null;session.sentenceMoves=session.sentenceMoves.filter(i=>i!==index);session.sentenceActive=index;session.sentenceWrong=false;updateSentenceBoard();
}
function undoSentenceWord(){if(!session||session.done||session.blocked)return;const index=session.sentenceMoves.at(-1);if(index!==undefined)removeSentenceWord(index);}
function resetSentenceWords(){if(!session||session.done||session.blocked)return;session.sentencePlaced.fill(null);session.sentenceMoves=[];session.sentenceActive=nextSentenceSlot();session.sentenceWrong=false;updateSentenceBoard();}
function hintSentenceWord(){
  if(!session||session.done||session.blocked)return;
  const solutions=sentenceSolutions().filter(solution=>session.sentenceFixed.every(i=>solution[i]===session.sentenceWords[i]));
  const score=solution=>solution.reduce((sum,word,i)=>sum+(word===sentenceWordAt(i)?1:0),0);
  solutions.sort((a,b)=>score(b)-score(a));const solution=solutions[0],index=solution.findIndex((word,i)=>word!==sentenceWordAt(i));if(index<0)return;
  session.roundAttempts++;session.attempts++;
  let tile=session.sentenceTiles.find(t=>t.word===solution[index]&&!session.sentencePlaced.includes(t.id));
  if(!tile){tile=session.sentenceTiles.find(t=>t.word===solution[index]&&session.sentencePlaced.indexOf(t.id)!==index);const old=session.sentencePlaced.indexOf(tile.id);session.sentencePlaced[old]=null;session.sentenceMoves=session.sentenceMoves.filter(i=>i!==old);}
  session.sentencePlaced[index]=tile.id;session.sentenceMoves=session.sentenceMoves.filter(i=>i!==index);session.sentenceMoves.push(index);session.sentenceActive=nextSentenceSlot();session.sentenceWrong=false;updateSentenceBoard();animate($(`[data-sentence-slot="${index}"]`),'matched-flash');checkSentence();
}
function bindSentenceDrag(){
  document.querySelectorAll('[data-sentence-word]:not(:disabled)').forEach(el=>{
    let origin=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.button!==0||session?.done||session?.blocked)return;origin={x:e.clientX,y:e.clientY};moved=false;el.setPointerCapture(e.pointerId);});
    el.addEventListener('pointermove',e=>{if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8){moved=true;el.classList.add('dragging');}});
    el.addEventListener('pointerup',e=>{if(!origin)return;origin=null;el.classList.remove('dragging');if(!moved)return;el.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();},{once:true,capture:true});const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sentence-slot]');if(target)pickSentenceWord(Number(el.dataset.sentenceWord),Number(target.dataset.sentenceSlot));});
    el.addEventListener('pointercancel',()=>{origin=null;moved=false;el.classList.remove('dragging');});
  });
}
document.addEventListener('keydown',e=>{if(!session||!SENTENCE_MODES.includes(session.mode)||session.done||session.blocked||modal.open||e.target.matches('input,select,textarea'))return;if(e.key==='Backspace'){e.preventDefault();undoSentenceWord();}});

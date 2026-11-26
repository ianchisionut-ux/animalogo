/* Romanian word games: stable tile identities preserve repeated letters. */
const WORD_MODES=['anagram','missing','audioAnagram'];
const WORD_GAMES=[['anagram','ABC','Anagrame','#ffedc4'],['missing','A_','Litere lipsă','#e3ddff'],['audioAnagram','♫','Anagrame audio','#d5f1fc']];
const WORD_LEVELS=[
  {min:3,max:4,extras:0,label:'1 · Primii pași · model și cuvinte scurte'},
  {min:4,max:5,extras:0,label:'2 · Ușor · 4–5 litere'},
  {min:5,max:7,extras:1,label:'3 · Mediu · 5–7 litere, o literă în plus'},
  {min:6,max:9,extras:2,label:'4 · Avansat · 6–9 litere, două în plus'},
  {min:8,max:20,extras:4,label:'5 · Expert · cuvinte lungi, patru în plus'}
];
function wordLetters(name){return [...name.normalize('NFC').toLocaleUpperCase('ro-RO')];}
function wordPool(mode,level,group=settings.group){
  const list=ANIMALS.filter(a=>group==='all'||a.group===group),rule=WORD_LEVELS[Math.max(0,Math.min(4,Number(level)-1))]||WORD_LEVELS[0];
  const fits=list.filter(a=>wordLetters(a.name).length>=rule.min&&wordLetters(a.name).length<=rule.max);
  if(fits.length)return fits;
  // Keep the chosen animal group even when it has no words in this length range.
  const distance=a=>{const n=wordLetters(a.name).length;return n<rule.min?rule.min-n:n-rule.max;};
  const nearest=Math.min(...list.map(distance));return list.filter(a=>distance(a)===nearest);
}
function renderAnagram(){
  const a=session.target,level=session.wordLevel,rule=WORD_LEVELS[level-1],letters=wordLetters(a.name);
  session.letters=letters;session.placed=letters.map(()=>null);session.wordMoves=[];session.wordHelp=false;
  const missingCount=Math.min(letters.length-1,level===1?1:level===2?2:Math.ceil(letters.length*(level===3?.5:level===4?.65:.8)));
  const holes=session.mode==='missing'?sample(letters.map((_,i)=>i),missingCount):letters.map((_,i)=>i);
  session.fixedSlots=letters.map((_,i)=>i).filter(i=>!holes.includes(i));
  const required=holes.map(i=>letters[i]),extras=sample([... 'ABCD EFGHIJKLMNOPRSTUVZĂÂÎȘȚ'.replace(/ /g,'')].filter(c=>!letters.includes(c)),rule.extras);
  let bank=sample([...required,...extras]);
  if(bank.length>1&&bank.slice(0,required.length).join('')===required.join(''))bank=[...bank.slice(1),bank[0]];
  session.letterTiles=bank.map((letter,id)=>({id,letter}));session.activeSlot=holes.slice().sort((a,b)=>a-b)[0];
  const audio=session.mode==='audioAnagram';
  app.classList.add('word-screen');
  app.innerHTML=chrome(MODES[session.mode])+`<section class="word-game" data-level="${level}" aria-label="Joc de cuvinte, nivel ${level}">
    <div class="word-clue"><div class="word-picture ${audio?'concealed':''}" style="${artStyle(a)}" role="img" aria-label="${audio?'Indiciu vizual ascuns':esc(a.name)}">${audio?'<span aria-hidden="true">♫</span>':''}</div>
      <div class="word-clue-controls"><span class="word-level" aria-label="Nivel ${level} din 5">${'●'.repeat(level)}<span aria-hidden="true">${'○'.repeat(5-level)}</span></span><button id="word-name" class="primary" onclick="listenWord()" aria-label="Ascultă numele animalului">♫ <span>Ascultă</span></button><button id="word-hint" class="secondary" onclick="hintLetter()" aria-label="Indiciu: completează o literă">✦</button></div></div>
    ${level===1?`<div class="word-model" aria-label="Model de cuvânt">${letters.join('')}</div>`:''}
    <div id="word-slots" class="word-slots" role="group" aria-label="Cuvântul de completat"></div>
    <div id="letter-bank" class="letter-bank" role="group" aria-label="Litere amestecate"></div>
    <div class="word-tools"><button class="secondary" id="word-undo" onclick="undoLetter()" aria-label="Retrage ultima literă">↶</button><button class="secondary" id="word-reset" onclick="resetLetters()" aria-label="Golește cuvântul">↺</button></div>
  </section>`+footer();
  updateWordBoard();
}
function listenWord(){if(!session||!WORD_MODES.includes(session.mode))return;stop();voice(session.target.name);}
function placedLetter(index){if(session.fixedSlots.includes(index))return session.letters[index];return session.letterTiles.find(t=>t.id===session.placed[index])?.letter||'';}
function nextWordSlot(){return session.letters.findIndex((_,i)=>!session.fixedSlots.includes(i)&&session.placed[i]===null);}
function updateWordBoard(){
  const full=session.letters.every((_,i)=>placedLetter(i)),used=session.placed.filter(v=>v!==null);
  $('#word-slots').innerHTML=session.letters.map((letter,i)=>{const fixed=session.fixedSlots.includes(i),value=placedLetter(i);return `<button class="letter-slot ${fixed?'fixed':''} ${session.activeSlot===i&&!session.done?'active':''} ${full&&value!==letter?'incorrect':''} ${session.done?'solved':''}" data-slot="${i}" onclick="chooseWordSlot(${i})" ${fixed||session.done?'disabled':''} aria-label="Poziția ${i+1}${value?': '+value:', goală'}" aria-pressed="${session.activeSlot===i}">${value||'<span aria-hidden="true">·</span>'}</button>`;}).join('');
  $('#letter-bank').innerHTML=session.letterTiles.map(t=>`<button class="letter-tile" data-letter="${t.id}" onclick="pickLetter(${t.id})" ${used.includes(t.id)||session.done?'disabled':''} aria-label="Litera ${t.letter}">${t.letter}</button>`).join('');
  $('#word-undo').disabled=session.done||!session.wordMoves.length;$('#word-reset').disabled=session.done||!used.length;$('#word-hint').disabled=session.done;
  bindWordDrag();
}
function chooseWordSlot(index){
  if(!session||!WORD_MODES.includes(session.mode)||session.done||session.blocked||session.fixedSlots.includes(index))return;
  if(session.placed[index]!==null){removeLetter(index);return;}session.activeSlot=index;updateWordBoard();
}
function pickLetter(id,slot=session?.activeSlot){
  if(!session||!WORD_MODES.includes(session.mode)||session.done||session.blocked||!Number.isInteger(slot)||slot<0||slot>=session.letters.length||session.fixedSlots.includes(slot)||session.placed.includes(id))return;
  const tile=session.letterTiles.find(t=>t.id===id);if(!tile)return;
  session.attempts++;
  if(session.wordLevel<=2&&tile.letter!==session.letters[slot]){session.roundAttempts++;wrongFeedback($(`[data-letter="${id}"]`));return;}
  session.placed[slot]=id;session.wordMoves=session.wordMoves.filter(i=>i!==slot);session.wordMoves.push(slot);session.activeSlot=nextWordSlot();
  updateWordBoard();checkWord();
}
function checkWord(){
  if(session.letters.some((_,i)=>!placedLetter(i)))return;
  if(session.letters.every((letter,i)=>placedLetter(i)===letter)){
    session.activeSlot=-1;completeExtra($('#word-slots'));updateWordBoard();
    const pic=$('.word-picture');pic.classList.remove('concealed');pic.textContent='';pic.setAttribute('aria-label',session.target.name);
  }else{session.roundAttempts++;wrongFeedback($('#word-slots'));}
}
function removeLetter(index){
  if(!session||session.done||session.blocked||session.fixedSlots.includes(index)||session.placed[index]===null)return;
  session.placed[index]=null;session.wordMoves=session.wordMoves.filter(i=>i!==index);session.activeSlot=index;updateWordBoard();
}
function undoLetter(){if(!session||session.done||session.blocked)return;const index=session.wordMoves.at(-1);if(index!==undefined)removeLetter(index);}
function resetLetters(){
  if(!session||session.done||session.blocked)return;
  session.placed.fill(null);session.wordMoves=[];session.activeSlot=nextWordSlot();updateWordBoard();
}
function hintLetter(){
  if(!session||session.done||session.blocked)return;
  const index=session.letters.findIndex((letter,i)=>placedLetter(i)!==letter);if(index<0)return;
  session.roundAttempts++;session.attempts++;session.wordHelp=true;
  const letter=session.letters[index];let tile=session.letterTiles.find(t=>t.letter===letter&&!session.placed.includes(t.id));
  if(!tile){tile=session.letterTiles.find(t=>t.letter===letter&&session.placed.indexOf(t.id)!==index);const old=session.placed.indexOf(tile.id);session.placed[old]=null;session.wordMoves=session.wordMoves.filter(i=>i!==old);}
  session.placed[index]=tile.id;session.wordMoves=session.wordMoves.filter(i=>i!==index);session.wordMoves.push(index);session.activeSlot=nextWordSlot();updateWordBoard();
  const pic=$('.word-picture');pic.classList.remove('concealed');pic.textContent='';pic.setAttribute('aria-label',session.target.name);
  animate($(`[data-slot="${index}"]`),'matched-flash');checkWord();
}
function bindWordDrag(){
  document.querySelectorAll('[data-letter]:not(:disabled)').forEach(el=>{
    let origin=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.button!==0||session?.done||session?.blocked)return;origin={x:e.clientX,y:e.clientY};moved=false;el.setPointerCapture(e.pointerId);});
    el.addEventListener('pointermove',e=>{if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8){moved=true;el.classList.add('dragging');}});
    el.addEventListener('pointerup',e=>{if(!origin)return;origin=null;el.classList.remove('dragging');if(!moved)return;el.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();},{once:true,capture:true});const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');if(target)pickLetter(Number(el.dataset.letter),Number(target.dataset.slot));});
    el.addEventListener('pointercancel',()=>{origin=null;moved=false;el.classList.remove('dragging');});
  });
}
document.addEventListener('keydown',e=>{
  if(!session||!WORD_MODES.includes(session.mode)||session.done||session.blocked||modal.open||e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Backspace'){e.preventDefault();undoLetter();return;}
  const letter=e.key.normalize('NFC').toLocaleUpperCase('ro-RO');if([...letter].length!==1)return;
  const tile=session.letterTiles.find(t=>t.letter===letter&&!session.placed.includes(t.id));if(tile){e.preventDefault();pickLetter(tile.id);}
});

function replaySession(mode,level){if(level){settings.wordLevel=level;save('settings',settings);}start(mode);}

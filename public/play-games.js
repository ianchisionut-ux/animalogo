/* Three distinct interaction models: tracing, sorting and syllable percussion. */
const PLAY_MODES=['wordSearch','baskets','syllableDrum'];
const PLAY_GAMES=[['wordSearch','▦','Cuvinte ascunse','#d8f3fa'],['baskets','∪','Coșuri de cuvinte','#e0f6e5'],['syllableDrum','◉','Toba silabelor','#ffedcd']];
const PLAY_LEVELS=['1 · Primii pași','2 · Ușor','3 · Mediu','4 · Avansat','5 · Expert'];
let drumEpoch=0;
function nextPlayRound(){
  if(session.mode==='wordSearch'){renderWordSearch();return;}
  if(session.mode==='syllableDrum'){renderDrum();return;}
  const list=SORTING_DATA.filter(e=>e.level===session.playLevel),available=list.filter(e=>!session.playUsed.includes(e.id));if(!available.length)session.playUsed=[];
  session.sortingEntry=sample(available.length?available:list,1)[0];session.playUsed.push(session.sortingEntry.id);renderBaskets();
}
function playLevelBadge(){return `<div class="play-level-badge" aria-label="Nivel ${session.playLevel} din 5">${'●'.repeat(session.playLevel)}<span aria-hidden="true">${'○'.repeat(5-session.playLevel)}</span></div>`;}
function renderBaskets(){
  session.sortingCards=sample(session.sortingEntry.items);session.sortingMatched=[];session.sortingSelected=null;session.sortingPage=0;session.sortingLast={};
  app.classList.add('sorting-screen');app.innerHTML=chrome(MODES[session.mode])+`<section class="sorting-game" aria-label="Sortare, nivel ${session.playLevel}">${playLevelBadge()}<div class="sorting-cards" role="group" aria-label="Cuvinte de sortat"></div><div class="sorting-pagination"></div><div class="sorting-bins" role="group" aria-label="Coșuri"></div></section>`+footer();updateSorting();
}
function updateSorting(){
  const available=session.sortingCards.filter(c=>!session.sortingMatched.includes(c.id)),pages=Math.max(1,Math.ceil(available.length/3));session.sortingPage=Math.max(0,Math.min(pages-1,session.sortingPage));
  $('.sorting-cards').innerHTML=available.slice(session.sortingPage*3,session.sortingPage*3+3).map(c=>`<button class="sorting-card ${session.sortingSelected===c.id?'selected':''}" data-sort-card="${c.id}" onclick="chooseSortingCard(this.dataset.sortCard)" ${session.done?'disabled':''} aria-pressed="${session.sortingSelected===c.id}">${esc(c.word)}</button>`).join('')||'<span class="sorting-finished" aria-hidden="true">✓</span>';
  $('.sorting-pagination').innerHTML=pages>1?`<button class="secondary" onclick="sortingPage(${session.sortingPage-1})" aria-label="Cuvintele anterioare" ${session.sortingPage===0?'disabled':''}>‹</button><span>${session.sortingPage+1} / ${pages}</span><button class="secondary" onclick="sortingPage(${session.sortingPage+1})" aria-label="Cuvintele următoare" ${session.sortingPage===pages-1?'disabled':''}>›</button>`:'<span aria-hidden="true">●</span>';
  $('.sorting-bins').innerHTML=session.sortingEntry.bins.map(bin=>`<button class="sorting-bin" data-sort-bin="${bin.id}" onclick="dropSortingCard(this.dataset.sortBin)" ${session.done?'disabled':''}><span class="basket-art" aria-hidden="true">${session.sortingMatched.filter(id=>session.sortingCards.find(c=>c.id===id).bin===bin.id).length||'∪'}</span><strong>${esc(bin.label)}</strong><span class="basket-last">${esc(session.sortingLast[bin.id]||'')}</span></button>`).join('');bindSortingDrag();
}
function sortingPage(page){if(!session||session.mode!=='baskets'||session.done)return;session.sortingPage=page;updateSorting();}
function chooseSortingCard(id){if(!session||session.mode!=='baskets'||session.done||session.blocked||session.sortingMatched.includes(id)||!session.sortingCards.some(c=>c.id===id))return;session.sortingSelected=id;document.querySelectorAll('[data-sort-card]').forEach(e=>{e.classList.toggle('selected',e.dataset.sortCard===id);e.setAttribute('aria-pressed',e.dataset.sortCard===id);});}
function dropSortingCard(binId){
  if(!session||session.mode!=='baskets'||session.done||session.blocked||!session.sortingSelected||!session.sortingEntry.bins.some(b=>b.id===binId))return;
  const card=session.sortingCards.find(c=>c.id===session.sortingSelected);if(!card||session.sortingMatched.includes(card.id))return;session.attempts++;
  if(card.bin!==binId){session.roundAttempts++;wrongFeedback($(`[data-sort-bin="${binId}"]`));return;}
  session.sortingMatched.push(card.id);session.sortingLast[binId]=card.word;session.sortingSelected=null;updateSorting();
  if(session.sortingMatched.length===session.sortingCards.length){completeExtra($('.sorting-bins'));updateSorting();}else correctFeedback($(`[data-sort-bin="${binId}"]`),false);
}
function bindSortingDrag(){
  document.querySelectorAll('[data-sort-card]').forEach(el=>{let origin=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.button!==0||session?.done||session?.blocked)return;chooseSortingCard(el.dataset.sortCard);origin={x:e.clientX,y:e.clientY};moved=false;el.setPointerCapture(e.pointerId);});
    el.addEventListener('pointermove',e=>{if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8){moved=true;el.classList.add('dragging');}document.querySelectorAll('[data-sort-bin]').forEach(b=>b.classList.remove('drop-hover'));document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sort-bin]')?.classList.add('drop-hover');});
    el.addEventListener('pointerup',e=>{if(!origin)return;origin=null;el.classList.remove('dragging');document.querySelectorAll('[data-sort-bin]').forEach(b=>b.classList.remove('drop-hover'));if(!moved)return;el.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();},{once:true,capture:true});const bin=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sort-bin]');if(bin)dropSortingCard(bin.dataset.sortBin);});
    el.addEventListener('pointercancel',()=>{origin=null;el.classList.remove('dragging');document.querySelectorAll('[data-sort-bin]').forEach(b=>b.classList.remove('drop-hover'));});
  });
}
function rhythmChoices(){
  const all=RHYTHM_WORDS.filter(w=>pool().some(a=>a.id===w.id)),level=session.playLevel,count=level<=2?1:level<=4?2:3;
  let candidates=all.filter(w=>level===1?w.syllables.length<=2:level===2?w.syllables.length>=2&&w.syllables.length<=3:level===3?w.syllables.length<=3:level===4?w.syllables.length>=3:w.syllables.length>=2);
  if(candidates.length<count)candidates=[...candidates,...sample(all.filter(w=>!candidates.includes(w)))].slice(0,Math.max(count,candidates.length));
  const fresh=sample(candidates.filter(w=>!session.playUsed.includes(w.id))),chosen=fresh.slice(0,count);
  if(chosen.length<count)chosen.push(...sample(candidates.filter(w=>!chosen.some(c=>c.id===w.id)),count-chosen.length));
  if(!fresh.length)session.playUsed=[];session.playUsed.push(...chosen.map(w=>w.id));return chosen;
}
function renderDrum(){
  session.rhythmWords=rhythmChoices();session.rhythmExpected=session.rhythmWords.reduce((sum,w)=>sum+w.syllables.length,0);session.drumCount=0;session.drumHeard=false;session.drumPlaying=false;
  app.classList.add('drum-screen');app.innerHTML=chrome(MODES[session.mode])+`<section class="drum-game" aria-label="Toba silabelor, nivel ${session.playLevel}">${playLevelBadge()}<div class="drum-audio"><button class="listen" id="drum-listen" onclick="listenDrum()" aria-label="Ascultă numele pentru silabe">♫ ▶</button><div class="drum-clips" aria-label="Fragmente audio">${session.rhythmWords.map((_,i)=>`<span data-drum-clip="${i}" aria-label="Fragment ${i+1}">●</span>`).join('')}</div></div><button id="drum-pad" class="drum-pad" onclick="tapDrum()" aria-label="Bate o silabă" disabled><span aria-hidden="true">●</span></button><div class="drum-beats" aria-live="polite" aria-label="Bătăi introduse"></div><div class="drum-tools"><button class="secondary" id="drum-undo" onclick="undoDrum()" aria-label="Retrage ultima bătaie">↶</button><button class="secondary" id="drum-reset" onclick="resetDrum()" aria-label="Golește bătăile">↺</button><button class="primary" id="drum-check" onclick="checkDrum()" aria-label="Verifică bătăile">✓</button></div></section>`+footer();updateDrum();
}
function updateDrum(){
  if(!$('#drum-pad'))return;
  $('#drum-pad').disabled=session.done||session.drumPlaying||!session.drumHeard||session.drumCount>=12;
  $('#drum-listen').disabled=session.done||session.drumPlaying;
  $('#drum-undo').disabled=session.done||session.drumPlaying||session.drumCount===0;
  $('#drum-reset').disabled=session.done||session.drumPlaying||session.drumCount===0;
  $('#drum-check').disabled=session.done||session.drumPlaying||!session.drumHeard||session.drumCount===0;
  $('.drum-beats').innerHTML=`<span class="drum-count" aria-label="${session.drumCount} bătăi">${session.drumCount}</span><span class="drum-beat-dots" aria-hidden="true">${'●'.repeat(session.drumCount)}</span>`;
}
function cancelDrum(){drumEpoch++;if(session?.drumPlaying){session.drumPlaying=false;session.drumHeard=false;document.querySelectorAll('[data-drum-clip]').forEach(e=>e.classList.remove('hearing'));updateDrum();}}
function waitDrumClip(player){return new Promise(resolve=>{let timer;const events=['ended','error','emptied','pause'];const done=()=>{clearTimeout(timer);for(const event of events)player?.removeEventListener(event,done);resolve();};for(const event of events)player?.addEventListener(event,done,{once:true});timer=setTimeout(done,4000);if(!player||player.ended)done();});}
async function listenDrum(){
  if(!session||session.mode!=='syllableDrum'||session.done||session.blocked||session.drumPlaying)return;
  if(settings.muted){toast('Activează sunetul din butonul ♫.');return;}
  stop();const current=session,epoch=drumEpoch;current.drumPlaying=true;current.drumHeard=false;updateDrum();
  try{for(let i=0;i<current.rhythmWords.length;i++){
    if(session!==current||drumEpoch!==epoch)return;
    const dot=$(`[data-drum-clip="${i}"]`);dot?.classList.add('hearing');const animal=ANIMALS.find(a=>a.id===current.rhythmWords[i].id);const ok=await AudioLibrary.speak(animal.name);
    if(session!==current||drumEpoch!==epoch){AudioLibrary.stop();return;}if(!ok)return;
    await waitDrumClip(AudioLibrary.player);if(session!==current||drumEpoch!==epoch)return;
    AudioLibrary.stop();dot?.classList.remove('hearing');await new Promise(r=>setTimeout(r,240));
  }if(session===current&&drumEpoch===epoch)current.drumHeard=true;}
  finally{if(session===current&&drumEpoch===epoch){current.drumPlaying=false;updateDrum();}}
}
function tapDrum(){
  if(!session||session.mode!=='syllableDrum'||session.done||session.blocked||session.drumPlaying||!session.drumHeard||session.drumCount>=12)return;
  session.drumCount++;AudioLibrary.unlock();if(!settings.muted){AudioLibrary.tone(185,0,.065,.09);AudioLibrary.tone(110,.025,.09,.07);}animate($('#drum-pad'),'drum-hit');updateDrum();
}
function undoDrum(){if(!session||session.mode!=='syllableDrum'||session.done||session.blocked||session.drumPlaying)return;session.drumCount=Math.max(0,session.drumCount-1);updateDrum();}
function resetDrum(){if(!session||session.mode!=='syllableDrum'||session.done||session.blocked||session.drumPlaying)return;session.drumCount=0;updateDrum();}
function checkDrum(){
  if(!session||session.mode!=='syllableDrum'||session.done||session.blocked||session.drumPlaying||!session.drumHeard||!session.drumCount)return;
  session.attempts++;if(session.drumCount===session.rhythmExpected){completeExtra($('#drum-pad'));updateDrum();}else{session.roundAttempts++;wrongFeedback($('.drum-beats'));}
}
document.addEventListener('keydown',e=>{if(session?.mode!=='syllableDrum'||modal.open||e.target.matches('input,select,textarea')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)tapDrum();}else if(e.key==='Backspace'){e.preventDefault();undoDrum();}});

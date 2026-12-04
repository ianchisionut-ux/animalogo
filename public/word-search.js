/* Trace straight lines through a Romanian letter grid to discover animal names. */
const SEARCH_LEVELS=[
  {size:5,count:2,maxLength:4,directions:[[0,1],[1,0]]},
  {size:6,count:2,maxLength:5,directions:[[0,1],[1,0]]},
  {size:7,count:3,maxLength:6,directions:[[0,1],[1,0],[1,1]]},
  {size:8,count:3,maxLength:7,directions:[[0,1],[1,0],[1,1],[1,-1],[0,-1],[-1,0]]},
  {size:10,count:4,maxLength:10,directions:[[0,1],[1,0],[1,1],[1,-1],[0,-1],[-1,0],[-1,-1],[-1,1]]}
];
const SEARCH_ALPHABET=[...'AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ'];
function searchTargets(rule){
  const all=pool(),wanted=Math.min(rule.count,all.length);
  let candidates=all.filter(a=>wordLetters(a.name).length<=rule.maxLength);
  if(candidates.length<wanted){const length=[...all].sort((a,b)=>wordLetters(a.name).length-wordLetters(b.name).length)[wanted-1];candidates=all.filter(a=>wordLetters(a.name).length<=wordLetters(length.name).length);}
  const used=session.playUsed||[],fresh=sample(candidates.filter(a=>!used.includes(a.id)));
  if(!fresh.length)session.playUsed=[];
  const chosen=[...fresh.slice(0,wanted)];
  if(chosen.length<wanted)chosen.push(...sample(candidates.filter(a=>!chosen.some(b=>b.id===a.id)),wanted-chosen.length));
  session.playUsed.push(...chosen.map(a=>a.id));
  return chosen.map(a=>({id:a.id,name:a.name,letters:wordLetters(a.name)}));
}
function buildSearchPuzzle(targets,rule){
  const minimum=Math.max(rule.size,...targets.map(t=>t.letters.length));
  function attempt(size){
    const grid=Array.from({length:size},()=>Array(size).fill('')),placements=[];
    for(const target of [...targets].sort((a,b)=>b.letters.length-a.letters.length)){
      const candidates=[];
      for(let r=0;r<size;r++)for(let c=0;c<size;c++)for(const [dr,dc] of rule.directions){
        const er=r+dr*(target.letters.length-1),ec=c+dc*(target.letters.length-1);
        if(er<0||er>=size||ec<0||ec>=size)continue;
        const indices=target.letters.map((_,i)=>(r+dr*i)*size+c+dc*i);
        if(indices.every((index,i)=>!grid[Math.floor(index/size)][index%size]||grid[Math.floor(index/size)][index%size]===target.letters[i]))candidates.push(indices);
      }
      if(!candidates.length)return null;
      const indices=sample(candidates,1)[0];indices.forEach((index,i)=>grid[Math.floor(index/size)][index%size]=target.letters[i]);placements.push({id:target.id,indices});
    }
    return {grid,placements,size};
  }
  let puzzle=null;
  for(let size=minimum;size<=12&&!puzzle;size++)for(let tries=0;tries<16&&!puzzle;tries++)puzzle=attempt(size);
  if(!puzzle){
    const size=Math.max(minimum,targets.length),grid=Array.from({length:size},()=>Array(size).fill('')),placements=[];
    const rows=sample(Array.from({length:size},(_,i)=>i),targets.length);
    targets.forEach((target,i)=>{const start=Math.floor(Math.random()*(size-target.letters.length+1)),indices=target.letters.map((letter,j)=>{grid[rows[i]][start+j]=letter;return rows[i]*size+start+j;});placements.push({id:target.id,indices});});
    puzzle={grid,placements,size};
  }
  for(const row of puzzle.grid)for(let i=0;i<row.length;i++)if(!row[i])row[i]=SEARCH_ALPHABET[Math.floor(Math.random()*SEARCH_ALPHABET.length)];
  return puzzle;
}
function renderWordSearch(){
  const level=Math.max(1,Math.min(5,session.playLevel||1)),rule=SEARCH_LEVELS[level-1],targets=searchTargets(rule),puzzle=buildSearchPuzzle(targets,rule);
  session.search={...puzzle,targets,found:[],foundPaths:[],preview:[],clickStart:null,pointer:null,suppressClickUntil:0};
  app.classList.add('search-screen');
  app.innerHTML=chrome(MODES.wordSearch||'Cuvinte ascunse')+`<section class="search-game" data-level="${level}" aria-label="Cuvinte ascunse, nivel ${level}"><div class="search-toolbar"><span class="word-level" aria-label="Nivel ${level} din 5">${'●'.repeat(level)}<span aria-hidden="true">${'○'.repeat(5-level)}</span></span><button class="secondary" id="search-clear" onclick="clearSearchSelection()" aria-label="Anulează selecția" disabled>↺</button></div><div class="search-targets" aria-label="Cuvintele de găsit">${targets.map(t=>`<span class="search-target" data-search-target="${t.id}">${esc(t.name)}</span>`).join('')}</div><div class="search-grid" style="--search-size:${puzzle.size}" role="group" aria-label="Grilă de litere; alege prima și ultima literă a cuvântului">${puzzle.grid.flat().map((letter,i)=>`<button class="search-cell" data-search-cell="${i}" aria-label="${letter}, rândul ${Math.floor(i/puzzle.size)+1}, coloana ${i%puzzle.size+1}" aria-pressed="false">${letter}</button>`).join('')}</div><div class="search-count" aria-label="Cuvinte găsite">0 / ${targets.length}</div></section>`+footer();
  bindSearchGrid();updateSearchSelection();
}
function activeWordSearch(){return session?.mode==='wordSearch'&&session.search&&!session.done;}
function searchLine(start,end,size=session.search.size){
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=size*size||end>=size*size)return [];
  const sr=Math.floor(start/size),sc=start%size,er=Math.floor(end/size),ec=end%size,dr=er-sr,dc=ec-sc;
  if(dr!==0&&dc!==0&&Math.abs(dr)!==Math.abs(dc))return [];
  const length=Math.max(Math.abs(dr),Math.abs(dc))+1,rr=Math.sign(dr),cc=Math.sign(dc);
  return Array.from({length},(_,i)=>(sr+rr*i)*size+sc+cc*i);
}
function selectSearchPath(start,end){if(!activeWordSearch()||session.blocked)return;commitSearchPath(searchLine(start,end));}
function commitSearchPath(indices){
  if(!activeWordSearch()||session.blocked)return;
  const s=session.search,straight=indices.length?searchLine(indices[0],indices.at(-1),s.size):[];
  const valid=indices.length===straight.length&&indices.every((n,i)=>n===straight[i]);
  const text=valid?indices.map(i=>s.grid[Math.floor(i/s.size)][i%s.size]).join(''):'';
  const target=s.targets.find(t=>t.letters.join('')===text||[...t.letters].reverse().join('')===text);
  s.preview=[];s.clickStart=null;s.pointer=null;updateSearchSelection();
  if(target&&s.found.includes(target.id))return;
  session.attempts++;
  if(!target){session.roundAttempts++;wrongFeedback(indices.length?$(`[data-search-cell="${indices.at(-1)}"]`):$('.search-grid'));return;}
  s.found.push(target.id);s.foundPaths.push(indices);updateSearchSelection();
  const chip=$(`[data-search-target="${target.id}"]`);
  if(s.found.length===s.targets.length){completeExtra(chip);updateSearchSelection();}else correctFeedback(chip,false);
}
function clearSearchSelection(){if(!activeWordSearch())return;session.search.clickStart=null;session.search.pointer=null;session.search.preview=[];updateSearchSelection();}
function updateSearchSelection(){
  const s=session?.search;if(!s||!$('.search-grid'))return;
  const found=new Set(s.foundPaths.flat()),preview=new Set(s.preview);
  document.querySelectorAll('[data-search-cell]').forEach(el=>{const index=Number(el.dataset.searchCell);el.classList.toggle('found',found.has(index));el.classList.toggle('tracing',preview.has(index));el.classList.toggle('anchor',s.clickStart===index);el.setAttribute('aria-pressed',String(preview.has(index)||found.has(index)));el.disabled=!!session.done;});
  document.querySelectorAll('[data-search-target]').forEach(el=>el.classList.toggle('found',s.found.includes(el.dataset.searchTarget)));
  $('.search-count').textContent=`${s.found.length} / ${s.targets.length}`;$('#search-clear').disabled=session.done||(!s.preview.length&&s.clickStart===null);
}
function clickSearchCell(index){
  if(!activeWordSearch()||session.blocked||performance.now()<session.search.suppressClickUntil)return;
  const s=session.search;if(s.clickStart===null){s.clickStart=index;s.preview=[index];updateSearchSelection();}else selectSearchPath(s.clickStart,index);
}
function bindSearchGrid(){
  document.querySelectorAll('[data-search-cell]').forEach(el=>{
    const index=Number(el.dataset.searchCell);
    el.addEventListener('click',()=>clickSearchCell(index));
    el.addEventListener('pointerdown',e=>{if(e.button!==0||!activeWordSearch()||session.blocked)return;session.search.pointer={start:index,x:e.clientX,y:e.clientY,moved:false,end:index};session.search.preview=[index];el.setPointerCapture(e.pointerId);updateSearchSelection();});
    el.addEventListener('pointermove',e=>{if(!activeWordSearch()||!session.search.pointer)return;const pointer=session.search.pointer;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5)pointer.moved=true;if(!pointer.moved)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-search-cell]');if(!target)return;pointer.end=Number(target.dataset.searchCell);session.search.preview=searchLine(pointer.start,pointer.end);updateSearchSelection();});
    el.addEventListener('pointerup',()=>{if(!activeWordSearch()||!session.search.pointer)return;const p=session.search.pointer;session.search.pointer=null;if(!p.moved)return;session.search.suppressClickUntil=performance.now()+180;selectSearchPath(p.start,p.end);});
    el.addEventListener('pointercancel',()=>clearSearchSelection());
    el.addEventListener('keydown',e=>{if(!session?.search||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const n=session.search.size,r=Math.floor(index/n),c=index%n,nr=r+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0),nc=c+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0);if(nr>=0&&nr<n&&nc>=0&&nc<n)$(`[data-search-cell="${nr*n+nc}"]`)?.focus();});
  });
}

const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('./browser.cjs');
const base=process.env.ANIMALOGO_URL||'http://127.0.0.1:3188';
const modes=['anagram','missing','audioAnagram'];
fs.mkdirSync('output',{recursive:true});
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  let checks=0;
  const check=(value,label)=>{assert(value,label);console.log('PASS',label);checks++;};
  page.on('pageerror',error=>errors.push(error.message));
  const force=async(mode,id,level=3)=>page.evaluate(({mode,id,level})=>{settings.wordLevel=level;settings.rounds=3;settings.group='all';settings.muted=false;start(mode);session.target=ANIMALS.find(a=>a.id===id);renderAnagram();},{mode,id,level});
  const solve=async()=>page.evaluate(()=>{for(let i=0;i<session.letters.length;i++){if(session.fixedSlots.includes(i)||session.placed[i]!==null)continue;const tile=session.letterTiles.find(t=>t.letter===session.letters[i]&&!session.placed.includes(t.id));if(!tile)throw Error('Missing usable tile for '+session.letters[i]);session.activeSlot=i;pickLetter(tile.id);}});
  const checkWordLayout=async(mode,width,height,label)=>{
    const layout=await page.evaluate(()=>{
      const root=document.querySelector('main'),bounds=root.getBoundingClientRect(),game=document.querySelector('.word-game').getBoundingClientRect(),heading=document.querySelector('.page-heading').getBoundingClientRect(),feedback=document.querySelector('#feedback').getBoundingClientRect();
      const visible=r=>r.width>0&&r.height>0;
      const outside=(r,b)=>r.left<b.left-2||r.right>b.right+2||r.top<b.top-2||r.bottom>b.bottom+2;
      const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
      const clipped=[...root.querySelectorAll('button,[data-slot]')].filter(e=>{const r=e.getBoundingClientRect();return visible(r)&&outside(r,bounds);}).map(e=>e.getAttribute('aria-label')||e.textContent);
      const panels=[...root.querySelectorAll('.word-clue,.word-model,.word-slots,.letter-bank,.word-tools')].map(e=>({selector:e.className,rect:e.getBoundingClientRect()})).filter(e=>visible(e.rect));
      const escaped=panels.filter(e=>outside(e.rect,game)).map(e=>({selector:e.selector,rect:e.rect.toJSON()}));
      const collisions=panels.filter(e=>overlaps(e.rect,heading)||overlaps(e.rect,feedback)).map(e=>e.selector);
      return {horizontal:document.documentElement.scrollWidth>innerWidth,overflow:root.scrollHeight>root.clientHeight+2,clipped,escaped,collisions,game:game.toJSON()};
    });
    if(layout.horizontal||layout.overflow||layout.clipped.length||layout.escaped.length||layout.collisions.length){await page.screenshot({path:'output/FAIL-'+mode+'-'+width+'x'+height+'.png'});throw Error(mode+' '+width+'x'+height+' '+JSON.stringify(layout));}
    check(true,label);
  };
  try{
    await page.goto(base);await page.evaluate(()=>AudioLibrary.ready);
    for(const mode of modes)for(let level=1;level<=5;level++){
      await force(mode,'vaca',level);
      const spoilers=await page.evaluate(()=>{const game=document.querySelector('.word-game'),name=session.target.name.normalize('NFC').toLocaleUpperCase('ro-RO');return {visual:game.querySelector('.word-model,.word-picture,img')!==null,attributes:[game,...game.querySelectorAll('*')].flatMap(e=>['aria-label','title','alt'].map(k=>e.getAttribute(k)||'')).some(value=>value.normalize('NFC').toLocaleUpperCase('ro-RO').includes(name)),background:[game,...game.querySelectorAll('*')].some(e=>getComputedStyle(e).backgroundImage.includes('animals.jpg'))};});
      check(!spoilers.visual&&!spoilers.attributes&&!spoilers.background,mode+' level '+level+' starts without a solved model, animal photo or accessible answer');
    }
    for(const mode of modes){
      await force(mode,'vaca',2);await page.locator('#word-hint').click();
      check(await page.locator('.word-game .word-picture,.word-game img,.word-game .word-model').count()===0,'Letter hint does not reveal an animal image or model: '+mode);
      await solve();
      check(await page.evaluate(()=>session.done)&&await page.locator('.word-game .word-picture,.word-game img').count()===0,'Completed word does not add an animal image: '+mode);
    }
    const missingChoices=await page.evaluate(()=>{
      const failures=[];let cases=0,states=0;settings.group='all';settings.muted=true;
      for(const animal of ANIMALS)for(let level=1;level<=5;level++){
        settings.wordLevel=level;start('missing');session.target=animal;renderAnagram();cases++;
        while(true){
          const holes=session.letters.map((_,i)=>i).filter(i=>!session.fixedSlots.includes(i)&&session.placed[i]===null),bank=session.letterTiles.filter(t=>!session.placed.includes(t.id));
          states++;const distinct=new Set(bank.map(t=>t.letter));
          if(distinct.size<3)failures.push(animal.id+' level '+level+' has '+distinct.size+' choices with '+holes.length+' holes');
          const counts={};for(const i of holes)counts[session.letters[i]]=(counts[session.letters[i]]||0)+1;
          for(const [letter,count]of Object.entries(counts))if(bank.filter(t=>t.letter===letter).length<count)failures.push(animal.id+' level '+level+' lacks '+letter+' tiles');
          if(holes.length<=1)break;
          const index=holes[0],tile=bank.find(t=>t.letter===session.letters[index]);if(!tile)break;session.activeSlot=index;pickLetter(tile.id);
        }
      }
      return {cases,states,failures};
    });
    check(missingChoices.cases===180&&missingChoices.states>180&&missingChoices.failures.length===0,'All 36 animals × 5 levels retain at least three distinct options and enough correct tiles through the final missing-letter choice: '+JSON.stringify(missingChoices.failures));
    await force('missing','vaca',1);
    const singleHole=await page.evaluate(()=>({holes:session.letters.map((_,i)=>i).filter(i=>!session.fixedSlots.includes(i)),bank:session.letterTiles.map(t=>({id:t.id,letter:t.letter})),active:session.activeSlot}));
    check(singleHole.holes.length===1&&new Set(singleHole.bank.map(t=>t.letter)).size>=3,'Simple missing-letter round offers alternatives for its single gap');
    const wrongId=await page.evaluate(()=>session.letterTiles.find(t=>t.letter!==session.letters[session.activeSlot]).id);
    await page.evaluate(()=>{window.lastAudioCue=null;});await page.locator('[data-letter="'+wrongId+'"]').click();
    check(await page.evaluate(before=>lastAudioCue==='wrong'&&!session.done&&session.placed.every(id=>id===null)&&JSON.stringify(session.letterTiles)===JSON.stringify(before),singleHole.bank),'Wrong alternative plays error feedback and retains all single-gap choices');
    await page.waitForTimeout(420);
    const correctId=await page.evaluate(()=>session.letterTiles.find(t=>t.letter===session.letters[session.activeSlot]).id);await page.locator('[data-letter="'+correctId+'"]').click();
    check(await page.evaluate(()=>session.done&&session.correct===1&&session.first===0),'Correct single-gap choice completes after an incorrect alternative');
    await page.waitForFunction(()=>session&&session.round===1);
    check(await page.evaluate(()=>session.mode==='missing'),'Single-gap completion automatically advances within missing-letter mode');
    const pools=await page.evaluate(()=>{const result=[];for(const mode of ['anagram','missing','audioAnagram'])for(let level=1;level<=5;level++)for(const group of ['all','d','s','i']){const p=wordPool(mode,level,group);result.push({mode,level,group,count:p.length,valid:p.every(a=>ANIMALS.includes(a)&&(group==='all'||a.group===group))});}return result;});
    check(pools.length===60&&pools.every(p=>p.count>0&&p.valid),'Every word mode, level and animal group has an eligible pool');
    for(const id of ['gasca','tantar','cocos','ciocanitoare']){
      await force('anagram',id,4);
      check(await page.evaluate(()=>session.letters.join('')===session.target.name.normalize('NFC').toLocaleUpperCase('ro-RO')),'Romanian diacritics preserved: '+id);
    }
    await force('anagram','vaca',2);
    await page.evaluate(()=>{session.target={...session.target,name:session.target.name.normalize('NFD')};renderAnagram();});
    check(await page.evaluate(()=>session.letters.join('')==='VACĂ'&&session.letters.length===4),'Decomposed Romanian letters normalize to individual NFC tiles');
    await force('anagram','cuc',2);
    const duplicate=await page.evaluate(()=>{const tile=session.letterTiles.find(t=>t.letter==='C');pickLetter(tile.id);const before=[...session.placed];pickLetter(tile.id);return {before,after:session.placed};});
    check(JSON.stringify(duplicate.before)===JSON.stringify(duplicate.after),'One repeated-letter tile cannot be consumed twice');
    await solve();check(await page.evaluate(()=>session.done),'Separate duplicate letter tiles complete CUC');
    await page.waitForFunction(()=>session&&session.round===1);
    check(await page.evaluate(()=>session.mode==='anagram'),'Correct final letter advances automatically within anagram mode');
    await force('anagram','vaca',2);
    const rejection=await page.evaluate(()=>{const blank=session.placed.findIndex((id,i)=>id===null&&!session.fixedSlots.includes(i));session.activeSlot=blank;const wrong=session.letterTiles.find(t=>t.letter!==session.letters[blank]);const before=[...session.placed];pickLetter(wrong.id);return {before,after:session.placed,cue:window.lastAudioCue,round:session.round,done:session.done};});
    check(JSON.stringify(rejection.before)===JSON.stringify(rejection.after)&&rejection.cue==='wrong'&&!rejection.done&&rejection.round===0,'Easy level rejects a wrong letter without consuming a slot or advancing');
    await page.waitForTimeout(420);
    await solve();check(await page.evaluate(()=>session.done),'Easy round recovers after a wrong letter');
    await force('anagram','vaca',4);
    await page.evaluate(()=>{const ids=sample(session.letterTiles);const letters=[session.letters[1],session.letters[0],...session.letters.slice(2)];for(let i=0;i<letters.length;i++){const tile=ids.find(t=>t.letter===letters[i]&&!session.placed.includes(t.id));session.activeSlot=i;pickLetter(tile.id);}});
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'&&session.placed.every(id=>id!==null)),'Advanced level checks the assembled word and retains an incorrect attempt for correction');
    await page.waitForTimeout(420);
    await page.evaluate(()=>{removeLetter(0);removeLetter(1);});await solve();
    check(await page.evaluate(()=>session.done),'Advanced wrong word can be corrected without restarting the round');
    await force('missing','maimuta',3);
    const initialFixed=await page.evaluate(()=>({indices:[...session.fixedSlots],placed:[...session.placed]}));
    check(initialFixed.indices.length>0&&initialFixed.indices.length<initialFixed.placed.length,'Missing-letter game starts with fixed clues and editable blanks');
    await page.evaluate(()=>{const slot=session.placed.findIndex((id,i)=>id===null&&!session.fixedSlots.includes(i));session.activeSlot=slot;const t=session.letterTiles.find(t=>t.letter===session.letters[slot]&&!session.placed.includes(t.id));pickLetter(t.id);undoLetter();});
    check(await page.evaluate(initial=>JSON.stringify(session.placed)===JSON.stringify(initial),initialFixed.placed),'Undo restores the chosen letter while keeping fixed clues');
    await page.evaluate(()=>{const slot=session.placed.findIndex((id,i)=>id===null&&!session.fixedSlots.includes(i));session.activeSlot=slot;pickLetter(session.letterTiles.find(t=>t.letter===session.letters[slot]&&!session.placed.includes(t.id)).id);resetLetters();});
    check(await page.evaluate(initial=>JSON.stringify(session.placed)===JSON.stringify(initial),initialFixed.placed),'Reset returns editable letters and preserves fixed missing-letter clues');
    await page.evaluate(()=>{for(const index of session.fixedSlots)removeLetter(index);});
    check(await page.evaluate(initial=>JSON.stringify(session.placed)===JSON.stringify(initial),initialFixed.placed),'Fixed clue letters cannot be removed');
    const hint=await page.evaluate(()=>{const before=session.placed.filter(id=>id!==null).length,attempts=session.roundAttempts;hintLetter();return {before,after:session.placed.filter(id=>id!==null).length,assisted:session.roundAttempts>attempts};});
    check(hint.after===hint.before+1&&hint.assisted,'Hint fills an unsolved slot and records assistance');
    await force('anagram','cuc',3);
    await page.evaluate(()=>{const c=session.letterTiles.filter(t=>t.letter==='C'),u=session.letterTiles.find(t=>t.letter==='U');pickLetter(u.id,0);pickLetter(c[0].id,1);pickLetter(c[1].id,2);});
    await page.waitForTimeout(420);await page.locator('#word-hint').click();
    check(await page.evaluate(()=>placedLetter(0)==='C'&&new Set(session.placed.filter(id=>id!==null)).size===session.placed.filter(id=>id!==null).length),'Hint reuses a misplaced repeated letter without duplicating its tile');
    await force('anagram','vaca',2);
    await page.keyboard.press('V');
    check(await page.evaluate(()=>placedLetter(0)==='V'),'Keyboard letter fills the active slot');
    await page.keyboard.press('Backspace');
    check(await page.evaluate(()=>session.placed.every(id=>id===null)),'Keyboard Backspace returns the last tile');
    const dragId=await page.evaluate(()=>session.letterTiles.find(t=>t.letter==='V').id);
    const dragFrom=await page.locator('[data-letter="'+dragId+'"]').boundingBox(),dragTo=await page.locator('[data-slot="0"]').boundingBox();
    await page.mouse.move(dragFrom.x+dragFrom.width/2,dragFrom.y+dragFrom.height/2);await page.mouse.down();await page.mouse.move(dragTo.x+dragTo.width/2,dragTo.y+dragTo.height/2,{steps:8});await page.mouse.up();
    check(await page.evaluate(()=>placedLetter(0)==='V'),'Pointer drag places a tile in its selected slot');
    await force('audioAnagram','pisica',3);
    check(await page.evaluate(()=>AudioLibrary.player===null),'Name pronunciation starts only on manual request');
    await page.locator('#word-name').click();
    await page.waitForFunction(()=>AudioLibrary.player&&AudioLibrary.player.src.includes('/names/'));
    check(await page.evaluate(()=>AudioLibrary.player.src.includes('/names/pisica.mp3')),'Word cue uses the bundled Romanian name recording');
    await page.getByRole('button',{name:'Oprește sunetul',exact:true}).click();
    check(await page.evaluate(()=>AudioLibrary.player===null),'Word pronunciation obeys the stop control');
    await page.evaluate(()=>{settings.wordLevel=5;});
    check(await page.evaluate(()=>session.wordLevel===3),'Word difficulty remains fixed within the session');
    for(const mode of modes){
      await page.evaluate(mode=>{settings.wordLevel=3;settings.rounds=3;settings.group='i';start(mode);},mode);
      const seen=[];
      for(let round=0;round<3;round++){seen.push(await page.evaluate(()=>session.target.id));await solve();check(await page.evaluate(()=>session.done),'Completed '+mode+' round '+(round+1));await page.evaluate(()=>nextRound());}
      check(new Set(seen).size===seen.length,'Session avoids repeated eligible animals: '+mode);
      check(await page.evaluate(mode=>session===null&&logs.at(-1).mode===mode&&logs.at(-1).wordLevel===3&&logs.at(-1).modes.every(m=>m===mode),mode),'Progress is stored for the selected word game: '+mode);
    }
    await page.evaluate(()=>{settings.wordLevel=1;});await page.getByRole('button',{name:'Repetă sesiunea',exact:true}).click();
    check(await page.evaluate(()=>session.mode==='audioAnagram'&&session.wordLevel===3),'Replay restores the saved game and word difficulty');
    await force('anagram','vaca',2);await solve();await page.evaluate(()=>goHome());await page.waitForTimeout(1600);
    check(await page.evaluate(()=>session===null&&view==='home'),'Leaving a completed round cancels automatic progression');
    await page.setViewportSize({width:320,height:568});
    for(const mode of modes)for(let level=1;level<=5;level++){
      const id=await page.evaluate(({mode,level})=>[...wordPool(mode,level,'all')].sort((a,b)=>wordLetters(b.name).length-wordLetters(a.name).length)[0].id,{mode,level});
      await force(mode,id,level);
      await checkWordLayout(mode,320,568,mode+' level '+level+' panels stay inside the game at 320×568');
    }
    for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,768],[844,390]]){
      await page.setViewportSize({width,height});
      for(const mode of modes){
        await force(mode,'ciocanitoare',5);
        await checkWordLayout(mode,width,height,`${mode} longest word fits ${width}×${height} without panel collisions`);
      }
    }
    check(errors.length===0,'No JavaScript errors: '+errors.join('; '));
    console.log(checks+' anagram checks passed.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exit(1);});

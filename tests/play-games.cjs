const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('./browser.cjs');
const base=process.env.ANIMALOGO_URL||'http://127.0.0.1:3188';
fs.mkdirSync('output',{recursive:true});

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));let count=0;
  const check=(value,label)=>{assert(value,label);console.log('PASS',label);count++;};
  const start=async(mode,level=3)=>page.evaluate(({mode,level})=>{settings.playLevel=level;settings.rounds=3;settings.group='all';settings.muted=false;start(mode);},{mode,level});
  const forceSingleDrumWord=async()=>page.evaluate(()=>{session.rhythmWords=[RHYTHM_WORDS.find(w=>w.id==='caine')];session.rhythmExpected=session.rhythmWords[0].syllables.length;session.drumHeard=false;session.drumCount=0;});
  const showSortingCard=async id=>{
    const pages=await page.evaluate(()=>Math.ceil(session.sortingCards.length/3)+1);
    for(let n=0;n<pages;n++){
      await page.evaluate(n=>sortingPage(n),n);
      if(await page.locator('[data-sort-card]').evaluateAll((els,id)=>els.some(e=>e.dataset.sortCard===String(id)&&!e.disabled),id))return;
    }
    throw Error('Sorting card is not reachable: '+id);
  };
  const solveBaskets=async()=>{
    const items=await page.evaluate(()=>session.sortingEntry.items.filter(item=>!session.sortingMatched.includes(item.id)));
    for(const item of items){await showSortingCard(item.id);await page.evaluate(item=>{chooseSortingCard(item.id);dropSortingCard(item.bin);},item);}
  };
  const solveDrum=async()=>page.evaluate(()=>{session.drumHeard=true;resetDrum();for(let i=0;i<session.rhythmExpected;i++)tapDrum();checkDrum();});
  const layout=async(label)=>{
    const result=await page.evaluate(()=>{
      const root=document.querySelector('main'),game=document.querySelector('.sorting-game,.drum-game'),heading=document.querySelector('.page-heading'),feedback=document.querySelector('#feedback');
      const visible=r=>r.width>0&&r.height>0,outside=(a,b)=>a.left<b.left-2||a.right>b.right+2||a.top<b.top-2||a.bottom>b.bottom+2,overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
      const r=root.getBoundingClientRect(),g=game.getBoundingClientRect(),h=heading.getBoundingClientRect(),f=feedback.getBoundingClientRect();
      const panels=[...game.children].filter(e=>visible(e.getBoundingClientRect())),buttons=[...root.querySelectorAll('button')].filter(e=>visible(e.getBoundingClientRect()));
      return {horizontal:document.documentElement.scrollWidth>innerWidth,overflow:root.scrollHeight>root.clientHeight+2,clipped:buttons.filter(e=>outside(e.getBoundingClientRect(),r)).map(e=>e.getAttribute('aria-label')||e.textContent),escaped:panels.filter(e=>outside(e.getBoundingClientRect(),g)).map(e=>e.className),collisions:panels.filter(e=>overlap(e.getBoundingClientRect(),h)||overlap(e.getBoundingClientRect(),f)).map(e=>e.className)};
    });
    if(result.horizontal||result.overflow||result.clipped.length||result.escaped.length||result.collisions.length){await page.screenshot({path:'output/FAIL-play-'+label.replace(/[^a-z0-9]/gi,'-')+'.png'});throw Error(label+' '+JSON.stringify(result));}
    check(true,label);
  };
  try{
    await page.goto(base);await page.evaluate(()=>AudioLibrary.ready);
    check(await page.evaluate(()=>['baskets','syllableDrum'].every(mode=>PLAY_MODES.includes(mode)&&GAME_TYPES.includes(mode))),'Sorting and syllable drum modes are registered');
    const data=await page.evaluate(()=>{
      const failures=[],ids=new Set();for(const e of SORTING_DATA){
        if(ids.has(e.id))failures.push('duplicate '+e.id);ids.add(e.id);
        if(![1,2,3,4,5].includes(e.level)||e.bins.length!==3||new Set(e.bins.map(b=>b.id)).size!==3)failures.push('bins '+e.id);
        if(e.items.length<3||new Set(e.items.map(i=>i.id)).size!==e.items.length)failures.push('items '+e.id);
        for(const item of e.items)if(!item.word.trim()||item.word!==item.word.normalize('NFC')||!e.bins.some(b=>b.id===item.bin))failures.push('item/bin '+e.id);
        if(e.bins.some(b=>!e.items.some(item=>item.bin===b.id)))failures.push('empty bin '+e.id);
      }
      for(let level=1;level<=5;level++)if(SORTING_DATA.filter(e=>e.level===level).length<3)failures.push('pool '+level);
      const rhythmIds=new Set();for(const word of RHYTHM_WORDS){const animal=ANIMALS.find(a=>a.id===word.id);if(!animal||rhythmIds.has(word.id)||word.syllables.length<1||word.syllables.length>6||word.syllables.some(s=>!s.trim())||word.syllables.join('').normalize('NFC').toLocaleLowerCase('ro-RO')!==animal.name.normalize('NFC').toLocaleLowerCase('ro-RO'))failures.push('syllable word '+word.id);rhythmIds.add(word.id);}
      return {failures,sorting:SORTING_DATA.length,rhythm:RHYTHM_WORDS.length};
    });
    check(data.sorting>=15&&data.rhythm>=24&&data.failures.length===0,'Sorting categories and bundled syllable words are valid: '+JSON.stringify(data.failures));

    await start('baskets',1);
    const item=await page.evaluate(()=>session.sortingEntry.items[0]);await showSortingCard(item.id);
    await page.locator('[data-sort-card]').evaluateAll((els,id)=>els.find(e=>e.dataset.sortCard===String(id)).click(),item.id);
    const wrongBin=await page.evaluate(item=>session.sortingEntry.bins.find(b=>b.id!==item.bin).id,item);
    await page.locator('[data-sort-bin]').evaluateAll((els,id)=>els.find(e=>e.dataset.sortBin===id).click(),wrongBin);
    check(await page.evaluate(()=>lastAudioCue==='wrong'&&session.sortingMatched.length===0&&!session.done),'Wrong basket plays mistake feedback and retains its word');
    await page.waitForTimeout(420);
    await page.locator('[data-sort-bin]').evaluateAll((els,id)=>els.find(e=>e.dataset.sortBin===id).click(),item.bin);
    check(await page.evaluate(item=>session.sortingMatched.includes(item.id)&&lastAudioCue==='match',item),'Correct basket accepts one word with partial feedback');
    const duplicate=await page.evaluate(item=>{const before=session.sortingMatched.length;chooseSortingCard(item.id);dropSortingCard(item.bin);return {before,after:session.sortingMatched.length};},item);
    check(duplicate.before===duplicate.after,'A sorted word cannot be counted twice');
    await solveBaskets();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'All sorted words complete the round with success feedback');
    await page.waitForFunction(()=>session&&session.round===1);check(await page.evaluate(()=>session.mode==='baskets'),'Completed sorting advances automatically within the same game');

    await start('baskets',3);
    const dragItem=await page.evaluate(()=>session.sortingEntry.items[0]);await showSortingCard(dragItem.id);
    const from=await page.locator('[data-sort-card]').evaluateAll((els,id)=>{const r=els.find(e=>e.dataset.sortCard===String(id)).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},dragItem.id);
    const to=await page.locator('[data-sort-bin]').evaluateAll((els,id)=>{const r=els.find(e=>e.dataset.sortBin===id).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},dragItem.bin);
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10});await page.mouse.up();
    check(await page.evaluate(id=>session.sortingMatched.includes(id),dragItem.id),'Pointer drag drops a word into its category basket');

    await start('syllableDrum',1);await forceSingleDrumWord();
    check(await page.evaluate(()=>!session.drumHeard&&AudioLibrary.player===null&&!session.done),'Drum round starts without automatic audio or a solved count');
    const hidden=await page.evaluate(()=>{const game=document.querySelector('.drum-game'),name=ANIMALS.find(a=>a.id===session.rhythmWords[0].id).name.toLocaleUpperCase('ro-RO');return {photo:!!game.querySelector('img,.word-picture,.detail-art'),targetNamed:game.textContent.toLocaleUpperCase('ro-RO').includes(name),model:!!game.querySelector('.syllable-model,.rhythm-answer'),beats:game.querySelector('.drum-beats').textContent.trim()};});
    check(!hidden.photo&&!hidden.targetNamed&&!hidden.model&&hidden.beats==='0','Drum target has no animal photo, written answer or syllable model');
    await page.evaluate(()=>{for(let i=0;i<session.rhythmExpected;i++)tapDrum();checkDrum();});
    check(await page.evaluate(()=>!session.done),'A drum count cannot be submitted before listening');
    await page.evaluate(()=>{settings.muted=true;resetDrum();});await page.locator('#drum-listen').click();
    check(await page.evaluate(()=>!session.drumHeard&&AudioLibrary.player===null&&!session.done),'Muted audio cannot mark the drum cue as heard');
    await page.evaluate(()=>{settings.muted=false;updateSoundToggle();});await page.locator('#drum-listen').click();
    await page.waitForFunction(()=>session.drumHeard,{},{timeout:20000});
    check(await page.evaluate(()=>session.drumHeard),'Manual drum cue plays the bundled Romanian animal name');
    await page.evaluate(()=>{resetDrum();tapDrum();checkDrum();});
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'&&session.drumCount===1),'Wrong syllable count gives feedback and remains editable');
    await page.waitForTimeout(420);await page.locator('#drum-reset').click();
    await page.keyboard.press('Space');check(await page.evaluate(()=>session.drumCount===1),'Space taps the drum after the cue has been heard');
    await page.locator('#drum-undo').click();check(await page.evaluate(()=>session.drumCount===0),'Drum undo removes one beat');
    await solveDrum();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'Matching the syllable count completes the drum round');
    await page.waitForFunction(()=>session&&session.round===1);check(await page.evaluate(()=>session.mode==='syllableDrum'),'Drum rounds advance automatically without switching games');

    await start('syllableDrum',5);
    await page.evaluate(()=>{const word=RHYTHM_WORDS.find(w=>w.id==='caine');session.rhythmWords=[word,word,word];session.rhythmExpected=word.syllables.length*3;session.drumHeard=false;});
    await page.locator('#drum-listen').click();await page.waitForFunction(()=>AudioLibrary.player);
    await page.getByRole('button',{name:'Oprește sunetul',exact:true}).click();await page.waitForTimeout(3200);
    check(await page.evaluate(()=>AudioLibrary.player===null&&!session.drumHeard&&!session.done),'Stopping a multiword drum cue cancels later name recordings');
    await page.locator('#drum-listen').click();await page.waitForFunction(()=>AudioLibrary.player);await page.evaluate(()=>goHome());await page.waitForTimeout(3200);
    check(await page.evaluate(()=>session===null&&AudioLibrary.player===null),'Leaving the drum cancels the queued audio chain');

    for(const mode of ['baskets','syllableDrum']){
      await start(mode,3);await page.evaluate(()=>{settings.playLevel=5;});
      check(await page.evaluate(()=>session.playLevel===3),'Difficulty stays fixed within '+mode+' session');
      const seen=[];
      for(let round=0;round<3;round++){
        if(mode==='baskets'){seen.push(await page.evaluate(()=>session.sortingEntry.id));await solveBaskets();}else await solveDrum();
        check(await page.evaluate(()=>session.done),'Completed '+mode+' session round '+(round+1));await page.evaluate(()=>nextRound());
      }
      if(mode==='baskets')check(new Set(seen).size===3,'Sorting avoids repeating an eligible set before exhaustion');
      check(await page.evaluate(mode=>session===null&&logs.at(-1).mode===mode&&logs.at(-1).playLevel===3&&logs.at(-1).modes.every(m=>m===mode),mode),'Progress stores '+mode+' and its play difficulty');
      await page.evaluate(()=>{settings.playLevel=1;});await page.getByRole('button',{name:'Repetă sesiunea',exact:true}).click();
      check(await page.evaluate(mode=>session.mode===mode&&session.playLevel===3,mode),'Replay restores '+mode+' difficulty');
    }
    await start('baskets',1);await solveBaskets();await page.evaluate(()=>goHome());await page.waitForTimeout(1600);
    check(await page.evaluate(()=>session===null&&view==='home'),'Leaving a solved play round cancels pending automatic progression');

    for(const [width,height]of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const mode of ['baskets','syllableDrum'])for(let level=1;level<=5;level++){
        await start(mode,level);
        if(mode==='baskets'){
          const pages=await page.evaluate(()=>Math.ceil(session.sortingCards.length/3));
          for(let n=0;n<pages;n++){await page.evaluate(n=>sortingPage(n),n);await layout(mode+' level '+level+' page '+(n+1)+' fits '+width+'x'+height);}
          await solveBaskets();
        }else{
          check(await page.evaluate(()=>session.rhythmWords.length===(session.playLevel<=2?1:session.playLevel<=4?2:3)&&session.rhythmExpected>0&&session.rhythmExpected<=12),'Drum cue complexity matches level '+level);
          await layout(mode+' level '+level+' fits '+width+'x'+height);await solveDrum();
        }
        await page.evaluate(()=>cancelAdvance());await page.waitForTimeout(620);await layout(mode+' solved level '+level+' fits '+width+'x'+height);
      }
    }
    check(errors.length===0,'No sorting/drum JavaScript errors: '+errors.join('; '));
    console.log(count+' play-game checks passed.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});

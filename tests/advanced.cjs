const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('./browser.cjs');
const base=process.env.ANIMALOGO_URL||'http://127.0.0.1:3188';
const modes=['correction','context','story'];
fs.mkdirSync('output',{recursive:true});
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));let count=0;
  const check=(value,label)=>{assert(value,label);console.log('PASS',label);count++;};
  const force=async(mode,level=3,entry=null)=>page.evaluate(({mode,level,entry})=>{settings.advancedLevel=level;settings.rounds=3;settings.group='all';settings.muted=false;start(mode);if(entry){session.advancedEntry=entry;renderAdvancedRound();}},{mode,level,entry});
  const solve=async()=>page.evaluate(()=>{
    if(session.mode==='correction')for(const error of session.advancedEntry.errors){if(session.correctedIndices.includes(error.index))continue;selectCorrectionWord(error.index);answerCorrection(session.advancedEntry.words[error.index]);}
    else if(session.mode==='context')answerContext(session.advancedEntry.answer,document.querySelector('[data-context-choice]'));
    else for(let i=0;i<session.advancedEntry.steps.length;i++){if(session.storyPlaced[i]!==null)continue;const tile=session.storyTiles.find(t=>t.text===session.advancedEntry.steps[i]&&!session.storyPlaced.includes(t.id));if(!tile)throw Error('No unused story tile for step '+i);pickStoryStep(tile.id,i);}
  });
  const layout=async(label)=>{
    const state=await page.evaluate(()=>{
      const root=document.querySelector('main'),game=document.querySelector('.advanced-game'),r=root.getBoundingClientRect(),g=game.getBoundingClientRect(),heading=document.querySelector('.page-heading').getBoundingClientRect(),feedback=document.querySelector('#feedback').getBoundingClientRect();
      const visible=b=>b.width>0&&b.height>0,outside=(a,b)=>a.left<b.left-2||a.right>b.right+2||a.top<b.top-2||a.bottom>b.bottom+2,overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
      const panels=[...new Set([...game.children,...game.querySelectorAll('.correction-text,.correction-options,.context-text,.context-prompt,.context-options,.story-slots,.story-bank,.story-review,.story-pagination,.story-tools,.advanced-toolbar')])].filter(e=>visible(e.getBoundingClientRect()));
      const buttons=[...root.querySelectorAll('button')].filter(e=>visible(e.getBoundingClientRect()));
      return {horizontal:document.documentElement.scrollWidth>innerWidth,overflow:root.scrollHeight>root.clientHeight+2,clipped:buttons.filter(e=>outside(e.getBoundingClientRect(),r)).map(e=>e.getAttribute('aria-label')||e.textContent),escaped:panels.filter(e=>outside(e.getBoundingClientRect(),g)).map(e=>e.className),collisions:panels.filter(e=>overlap(e.getBoundingClientRect(),heading)||overlap(e.getBoundingClientRect(),feedback)).map(e=>e.className)};
    });
    if(state.horizontal||state.overflow||state.clipped.length||state.escaped.length||state.collisions.length){await page.screenshot({path:'output/FAIL-advanced-'+label.replace(/[^a-z0-9]/gi,'-')+'.png'});throw Error(label+' '+JSON.stringify(state));}check(true,label);
  };
  try{
    await page.goto(base);await page.evaluate(()=>AudioLibrary.ready);
    check(await page.evaluate(()=>['correction','context','story'].every(mode=>ADVANCED_MODES.includes(mode))),'All three advanced language modes are registered');
    const corpus=await page.evaluate(()=>{
      const failures=[],sets=[['correction',CORRECTION_DATA],['context',CONTEXT_DATA],['story',STORY_DATA]];
      for(const [mode,entries]of sets){const ids=new Set();for(const entry of entries){
        if(ids.has(entry.id))failures.push(mode+' duplicate '+entry.id);ids.add(entry.id);
        if(![1,2,3,4,5].includes(entry.level)||!['d','s','i'].includes(entry.group))failures.push(mode+' level/group '+entry.id);
        if(mode==='correction'){
          if(entry.errors.length!==(entry.level<=2?1:entry.level<=4?2:3))failures.push('error count '+entry.id);
          if(new Set(entry.errors.map(e=>e.index)).size!==entry.errors.length)failures.push('duplicate error slot '+entry.id);
          for(const error of entry.errors)if(error.index<0||error.index>=entry.words.length||error.wrong===entry.words[error.index]||new Set(error.choices).size<3||!error.choices.includes(entry.words[error.index]))failures.push('correction choice '+entry.id);
        }else if(mode==='context'){
          if(entry.prompt.split('___').length!==2||new Set(entry.options).size<3||!entry.options.includes(entry.answer))failures.push('context choices '+entry.id);
        }else{if(entry.steps.length!==(entry.level<=2?3:entry.level<=4?4:5)||entry.steps.some(s=>!s.trim()))failures.push('story steps '+entry.id);if(!entry.extras||new Set(entry.extras).size<2||entry.extras.some(text=>entry.steps.includes(text)))failures.push('story alternatives '+entry.id);}
      }for(let level=1;level<=5;level++)for(const group of ['d','s','i'])if(!entries.some(e=>e.level===level&&e.group===group))failures.push(mode+' missing '+level+group);}
      return {failures,corrections:CORRECTION_DATA.length,contexts:CONTEXT_DATA.length,stories:STORY_DATA.length};
    });
    check(corpus.corrections>=25&&corpus.contexts>=25&&corpus.stories>=15&&corpus.failures.length===0,'Advanced corpus has nontrivial choices at every level and animal group: '+JSON.stringify(corpus.failures));
    check(await page.evaluate(()=>['correction','context','story'].every(mode=>[1,2,3,4,5].every(level=>['all','d','s','i'].every(group=>{const list=advancedPool(mode,level,group);return list.length>0&&list.every(e=>e.level===level&&(group==='all'||e.group===group));})))),'All advanced mode, level and group combinations have eligible rounds');
    for(const mode of modes)for(let level=1;level<=5;level++){
      await force(mode,level);
      const state=await page.evaluate(()=>{const game=document.querySelector('.advanced-game'),entry=session.advancedEntry,attrs=[game,...game.querySelectorAll('*')].flatMap(e=>['aria-label','alt','title'].map(k=>e.getAttribute(k)||''));let solution='';if(session.mode==='correction')solution=entry.words.join(' ');else if(session.mode==='context')solution=entry.prompt.replace('___',entry.answer);else solution=entry.steps.join(' ');return {visual:game.querySelector('img,.word-picture,.advanced-model,.sentence-model')!==null,answerAttr:attrs.some(s=>s.includes(solution)),orderedStory:session.mode==='story'&&session.storyTiles.map(t=>t.text).join('|')===entry.steps.join('|')};});
      check(!state.visual&&!state.answerAttr&&!state.orderedStory,mode+' level '+level+' starts without a solved model or suggestive photo');
    }
    await force('correction',5);
    const initial=await page.evaluate(()=>({entry:session.advancedEntry,words:[...session.correctionWords]}));
    check(initial.entry.errors.length===3&&initial.entry.errors.every(e=>initial.words[e.index]===e.wrong),'Expert correction starts with three independent grammatical errors');
    const correctIndex=initial.entry.words.findIndex((_,i)=>!initial.entry.errors.some(e=>e.index===i));
    assert(correctIndex>=0);await page.locator('[data-correction-word="'+correctIndex+'"]').click();
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'&&session.correctedIndices.length===0),'Selecting an already correct word gives error feedback without fixing or advancing');
    await page.waitForTimeout(420);
    const error=initial.entry.errors[0];await page.locator('[data-correction-word="'+error.index+'"]').click();
    check(await page.locator('[data-correction-choice]').count()>=3,'Correction shows at least three replacement alternatives');
    const wrong=error.choices.find(word=>word!==initial.entry.words[error.index]);
    await page.evaluate(word=>answerCorrection(word),wrong);
    check(await page.evaluate(index=>!session.done&&lastAudioCue==='wrong'&&!session.correctedIndices.includes(index),error.index),'Wrong grammatical replacement keeps the error unresolved');
    await page.waitForTimeout(420);await page.evaluate(({index,word})=>{selectCorrectionWord(index);answerCorrection(word);},{index:error.index,word:initial.entry.words[error.index]});
    check(await page.evaluate(index=>session.correctedIndices.includes(index)&&!session.done,error.index),'One correction cannot complete a round with several errors');
    await solve();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'Correcting every error completes the expert round');
    await page.waitForFunction(()=>session&&session.round===1);check(await page.evaluate(()=>session.mode==='correction'),'Correction advances automatically within the selected mode');
    await force('context',4);
    await page.evaluate(()=>{settings.advancedLevel=1;});check(await page.evaluate(()=>session.advancedLevel===4),'Advanced difficulty remains fixed while a round is active');
    const contextWrong=await page.evaluate(()=>session.advancedEntry.options.find(value=>value!==session.advancedEntry.answer));
    await page.evaluate(value=>answerContext(value,document.querySelector('[data-context-choice]')),contextWrong);
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'),'Wrong contextual choice gives feedback and keeps the same round');
    await page.waitForTimeout(420);await solve();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'Contextual meaning is completed only by the accepted answer');
    await force('story',3);
    const reuse=await page.evaluate(()=>{const id=session.storyTiles[0].id;pickStoryStep(id,0);const before=[...session.storyPlaced];pickStoryStep(id,1);return {before,after:session.storyPlaced};});
    check(JSON.stringify(reuse.before)===JSON.stringify(reuse.after),'A story piece cannot be reused in two positions');
    await page.locator('#story-undo').click();check(await page.evaluate(()=>session.storyPlaced.every(id=>id===null)),'Story undo restores a used piece');
    await page.evaluate(()=>{const id=session.storyTiles[0].id;pickStoryStep(id,0);resetStory();});
    check(await page.evaluate(()=>session.storyPlaced.every(id=>id===null)),'Story reset makes every piece available again');
    await page.evaluate(()=>{const target=[...session.advancedEntry.steps].reverse();for(let i=0;i<target.length;i++){const tile=session.storyTiles.find(t=>t.text===target[i]&&!session.storyPlaced.includes(t.id));pickStoryStep(tile.id,i);}});
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'&&session.storyPlaced.every(id=>id!==null)),'An incorrect full story remains editable instead of advancing');
    await page.waitForTimeout(420);await page.locator('#story-reset').click();await solve();
    check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'Correct causal story order gives success feedback');
    await force('story',5);
    const storyAlternatives=await page.evaluate(()=>{for(let i=0;i<session.advancedEntry.steps.length-1;i++){const tile=session.storyTiles.find(t=>t.text===session.advancedEntry.steps[i]&&!session.storyPlaced.includes(t.id));pickStoryStep(tile.id,i);}return session.storyTiles.filter(t=>!session.storyPlaced.includes(t.id)&&!session.advancedEntry.steps.includes(t.text)).length;});
    check(storyAlternatives>=2,'Two wrong story alternatives remain available for the last position');
    await force('story',1);
    const dragId=await page.evaluate(()=>session.storyTiles.find(t=>t.text===session.advancedEntry.steps[0]).id);
    const dragPages=await page.evaluate(()=>Math.ceil(session.storyTiles.length/2));for(let n=0;n<dragPages&&await page.locator('[data-story-tile="'+dragId+'"]').count()===0;n++)await page.evaluate(n=>storyBankPage(n),n);
    const from=await page.locator('[data-story-tile="'+dragId+'"]').boundingBox(),to=await page.locator('[data-story-slot="0"]').boundingBox();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await page.mouse.up();
    check(await page.evaluate(({id})=>session.storyPlaced[0]===id,{id:dragId}),'Pointer drag places a story card in the chosen position');
    for(const mode of modes){
      await page.evaluate(mode=>{settings.advancedLevel=3;settings.rounds=3;settings.group='all';start(mode);},mode);const seen=[];
      for(let round=0;round<3;round++){seen.push(await page.evaluate(()=>session.advancedEntry.id));await solve();check(await page.evaluate(()=>session.done),'Completed '+mode+' round '+(round+1));await page.evaluate(()=>nextRound());}
      check(new Set(seen).size===3,'Advanced rounds do not repeat eligible entries before pool exhaustion: '+mode);
      check(await page.evaluate(mode=>session===null&&logs.at(-1).mode===mode&&logs.at(-1).advancedLevel===3&&logs.at(-1).modes.every(m=>m===mode),mode),'Progress retains advanced game and difficulty: '+mode);
    }
    await page.evaluate(()=>{settings.advancedLevel=1;});await page.getByRole('button',{name:'Repetă sesiunea',exact:true}).click();
    check(await page.evaluate(()=>session.mode==='story'&&session.advancedLevel===3),'Replay restores the saved advanced difficulty');
    await force('context',1);await solve();await page.evaluate(()=>goHome());await page.waitForTimeout(1600);
    check(await page.evaluate(()=>session===null&&view==='home'),'Navigation cancels a pending advanced-round transition');
    for(const [width,height]of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const mode of modes)for(let level=1;level<=5;level++){
        const entry=await page.evaluate(({mode,level})=>[...advancedPool(mode,level,'all')].sort((a,b)=>JSON.stringify(b).length-JSON.stringify(a).length)[0],{mode,level});
        await force(mode,level,entry);
        if(mode==='correction'){await page.evaluate(()=>selectCorrectionWord(session.advancedEntry.errors[0].index));await layout(`${mode} choices level ${level} fit ${width}x${height}`);}
        else if(mode==='story'){const pages=await page.evaluate(()=>Math.ceil(session.storyTiles.length/2));for(let n=0;n<pages;n++){await page.evaluate(n=>storyBankPage(n),n);await layout(`${mode} page ${n+1} level ${level} fits ${width}x${height}`);}await page.evaluate(()=>{const target=session.advancedEntry.steps.reduce((best,text,i)=>text.length>session.advancedEntry.steps[best].length?i:best,0),tile=session.storyTiles.find(t=>t.text===session.advancedEntry.steps[target]);pickStoryStep(tile.id,target);chooseStorySlot(target);});await layout(`${mode} longest selected step level ${level} fits ${width}x${height}`);}
        else await layout(`${mode} level ${level} fits ${width}x${height}`);
        await solve();await page.evaluate(()=>cancelAdvance());await page.waitForTimeout(620);await layout(`${mode} solved level ${level} fits ${width}x${height}`);
      }
    }
    check(errors.length===0,'No advanced-game JavaScript errors: '+errors.join('; '));console.log(count+' advanced-language checks passed.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exit(1);});

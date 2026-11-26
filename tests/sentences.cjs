const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('./browser.cjs');
const base=process.env.ANIMALOGO_URL||'http://127.0.0.1:3188';
const modes=['sentence','sentenceMissing'];
fs.mkdirSync('output',{recursive:true});
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));let count=0;
  const check=(value,label)=>{assert(value,label);count++;console.log('PASS',label);};
  const force=async(mode,level=3,entry=null)=>page.evaluate(({mode,level,entry})=>{settings.sentenceLevel=level;settings.rounds=3;settings.group='all';settings.muted=false;start(mode);if(entry){session.sentenceEntry=entry;renderSentence();}},{mode,level,entry});
  const simple={id:'test-simple',level:1,group:'d',words:['pisica','bea','apă'],extras:['zboară','ferestre','verde','lângă','croiește']};
  const repeated={id:'test-repeated',level:4,group:'d',words:['pisica','și','câinele','se','joacă','și','aleargă'],variants:[['câinele','și','pisica','se','joacă','și','aleargă']],extras:['zburăm','verde','fereastră','dintre','acoperiș']};
  const solve=async(words=null)=>page.evaluate(words=>{const target=words||session.sentenceWords;for(let i=0;i<target.length;i++){if(session.sentenceFixed.includes(i)||session.sentencePlaced[i]!==null)continue;const tile=session.sentenceTiles.find(t=>t.word===target[i]&&!session.sentencePlaced.includes(t.id));if(!tile)throw Error('Missing tile for '+target[i]);pickSentenceWord(tile.id,i);}},words);
  const layout=async(label)=>{
    const result=await page.evaluate(()=>{const root=document.querySelector('main'),game=document.querySelector('.sentence-game'),b=root.getBoundingClientRect(),g=game.getBoundingClientRect(),heading=document.querySelector('.page-heading').getBoundingClientRect(),feedback=document.querySelector('#feedback').getBoundingClientRect();
      const visible=r=>r.width>0&&r.height>0,outside=(r,b)=>r.left<b.left-2||r.right>b.right+2||r.top<b.top-2||r.bottom>b.bottom+2,overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
      const buttons=[...root.querySelectorAll('button')].filter(e=>visible(e.getBoundingClientRect()));
      const panels=[...game.querySelectorAll('.sentence-slots,.sentence-bank,.sentence-toolbar,.sentence-pagination,.sentence-tools')].filter(e=>visible(e.getBoundingClientRect()));
      return {horizontal:document.documentElement.scrollWidth>innerWidth,overflow:root.scrollHeight>root.clientHeight+2,clipped:buttons.filter(e=>outside(e.getBoundingClientRect(),b)).map(e=>e.getAttribute('aria-label')||e.textContent),escaped:panels.filter(e=>outside(e.getBoundingClientRect(),g)).map(e=>e.className),collisions:panels.filter(e=>overlap(e.getBoundingClientRect(),heading)||overlap(e.getBoundingClientRect(),feedback)).map(e=>e.className)};});
    if(result.horizontal||result.overflow||result.clipped.length||result.escaped.length||result.collisions.length){await page.screenshot({path:'output/FAIL-sentence-'+label.replace(/[^a-z0-9]/gi,'-')+'.png'});throw Error(label+' '+JSON.stringify(result));}check(true,label);
  };
  try{
    await page.goto(base);await page.evaluate(()=>AudioLibrary.ready);
    check(await page.evaluate(()=>SENTENCE_MODES.includes('sentence')&&SENTENCE_MODES.includes('sentenceMissing')),'Both sentence game modes are registered');
    const corpus=await page.evaluate(()=>{const failures=[],ids=new Set(),range={1:[3,3],2:[4,5],3:[5,6],4:[7,8],5:[9,10]};for(const e of SENTENCE_DATA){if(ids.has(e.id))failures.push('duplicate '+e.id);ids.add(e.id);if(!range[e.level]||e.words.length<range[e.level][0]||e.words.length>range[e.level][1])failures.push('word count '+e.id);if(e.words.some(w=>w!==w.normalize('NFC')||/[.!?,;:]/.test(w)))failures.push('token '+e.id);if((e.extras||[]).filter(w=>!e.words.includes(w)).length<2)failures.push('alternatives '+e.id);for(const v of e.variants||[])if([...v].sort().join('|')!==[...e.words].sort().join('|'))failures.push('variant '+e.id);}for(let level=1;level<=5;level++)for(const group of ['d','s','i'])if(SENTENCE_DATA.filter(e=>e.level===level&&e.group===group).length<3)failures.push('pool '+level+group);return {count:SENTENCE_DATA.length,failures};});
    check(corpus.count>=45&&corpus.failures.length===0,'Romanian sentence corpus covers every difficulty and animal group: '+JSON.stringify(corpus.failures));
    const pools=await page.evaluate(()=>{const results=[];for(let level=1;level<=5;level++)for(const group of ['all','d','s','i']){const entries=sentencePool(level,group);results.push(entries.length>0&&entries.every(e=>e.level===level&&(group==='all'||e.group===group)));}return results;});
    check(pools.length===20&&pools.every(Boolean),'All sentence difficulties and animal groups have eligible sentences');
    for(const mode of modes)for(let level=1;level<=5;level++){
      await force(mode,level);
      const state=await page.evaluate(()=>{const game=document.querySelector('.sentence-game'),solution=session.sentenceWords.join(' '),allText=game.textContent.replace(/\s+/g,' ').trim(),attrs=[game,...game.querySelectorAll('*')].flatMap(e=>['aria-label','title','alt'].map(k=>e.getAttribute(k)||''));return {visual:game.querySelector('img,.sentence-model,.word-picture')!==null,solutionVisible:allText.includes(solution)||attrs.some(a=>a.includes(solution)),wrong:new Set(session.sentenceTiles.filter(t=>!session.sentenceWords.includes(t.word)).map(t=>t.word)).size};});
      check(!state.visual&&!state.solutionVisible&&state.wrong>=2,mode+' level '+level+' has no solved model/photo and offers real alternatives');
    }
    await force('sentence',1,simple);
    await page.evaluate(()=>{const reversed=[...session.sentenceWords].reverse();for(let i=0;i<reversed.length;i++){const t=session.sentenceTiles.find(t=>t.word===reversed[i]&&!session.sentencePlaced.includes(t.id));pickSentenceWord(t.id,i);}});
    check(await page.evaluate(()=>!session.done&&lastAudioCue==='wrong'&&session.sentencePlaced.every(id=>id!==null)),'An incorrect full sentence stays editable and plays mistake feedback');
    await page.waitForTimeout(420);await page.locator('#sentence-reset').click();
    check(await page.evaluate(()=>session.sentencePlaced.every(id=>id===null)),'Reset returns all selected sentence words');
    await solve();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'Correct sentence plays success feedback');
    await page.waitForFunction(()=>session&&session.round===1);check(await page.evaluate(()=>session.mode==='sentence'),'Correct sentence advances automatically without changing game');
    await force('sentence',4,repeated);
    const repeatResult=await page.evaluate(()=>{const t=session.sentenceTiles.find(t=>t.word==='și');pickSentenceWord(t.id,1);const first=[...session.sentencePlaced];pickSentenceWord(t.id,5);return {first,after:session.sentencePlaced};});
    check(JSON.stringify(repeatResult.first)===JSON.stringify(repeatResult.after),'A repeated-word tile cannot be reused twice');
    await solve();check(await page.evaluate(()=>session.done),'Separate repeated-word tiles complete a sentence');
    await force('sentence',4,repeated);await solve(repeated.variants[0]);
    check(await page.evaluate(()=>session.done),'An explicitly valid alternate Romanian word order is accepted');
    await force('sentenceMissing',3);
    check(await page.evaluate(()=>session.sentenceFixed.length>0&&session.sentenceFixed.length<session.sentenceWords.length),'Missing-word game starts with fixed clues and editable gaps');
    const before=await page.evaluate(()=>[...session.sentencePlaced]);
    await page.evaluate(()=>{const slot=session.sentencePlaced.findIndex((id,i)=>id===null&&!session.sentenceFixed.includes(i));const t=session.sentenceTiles.find(t=>t.word===session.sentenceWords[slot]);pickSentenceWord(t.id,slot);undoSentenceWord();});
    check(await page.evaluate(before=>JSON.stringify(session.sentencePlaced)===JSON.stringify(before),before),'Undo restores missing-word choices and keeps fixed clues');
    await page.evaluate(()=>{for(const i of session.sentenceFixed)removeSentenceWord(i);});
    check(await page.evaluate(before=>JSON.stringify(session.sentencePlaced)===JSON.stringify(before),before),'Fixed sentence words cannot be removed');
    await page.locator('#sentence-hint').click();
    check(await page.evaluate(()=>session.roundAttempts>0&&session.sentencePlaced.some(id=>id!==null)),'Sentence hint fills one word and records assistance');
    check(await page.locator('.sentence-game img,.sentence-model,.word-picture').count()===0,'Sentence hint does not reveal a photo or solved model');
    const alternativeAudit=await page.evaluate(()=>{const failures=[];let states=0;settings.muted=true;for(let level=1;level<=5;level++){settings.sentenceLevel=level;start('sentenceMissing');const entry=session.sentenceEntry;while(true){const gaps=session.sentenceWords.map((_,i)=>i).filter(i=>!session.sentenceFixed.includes(i)&&session.sentencePlaced[i]===null),available=session.sentenceTiles.filter(t=>!session.sentencePlaced.includes(t.id));states++;if(new Set(available.filter(t=>!session.sentenceWords.includes(t.word)).map(t=>t.word)).size<2)failures.push(level+' alternatives');if(!gaps.length)break;const i=gaps[0],tile=available.find(t=>t.word===session.sentenceWords[i]);if(!tile){failures.push(level+' missing '+i);break;}if(gaps.length===1)break;pickSentenceWord(tile.id,i);}}return {states,failures};});
    check(alternativeAudit.states>=5&&alternativeAudit.failures.length===0,'Wrong alternatives remain available through the final missing-word gap');
    await force('sentence',1,simple);
    const dragId=await page.evaluate(()=>session.sentenceTiles.find(t=>t.word==='pisica').id);
    for(let n=0;n<4&&await page.locator('[data-sentence-word="'+dragId+'"]').count()===0;n++)await page.evaluate(n=>sentenceBankPage(n),n);
    const from=await page.locator('[data-sentence-word="'+dragId+'"]').boundingBox(),to=await page.locator('[data-sentence-slot="0"]').boundingBox();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await page.mouse.up();
    check(await page.evaluate(()=>sentenceWordAt(0)==='pisica'),'Pointer drag places a word in the chosen sentence slot');
    for(const mode of modes){
      await page.evaluate(mode=>{settings.sentenceLevel=3;settings.rounds=3;settings.group='i';start(mode);},mode);const seen=[];
      for(let r=0;r<3;r++){seen.push(await page.evaluate(()=>session.sentenceEntry.id));await solve();check(await page.evaluate(()=>session.done),'Completed '+mode+' round '+(r+1));await page.evaluate(()=>nextRound());}
      check(new Set(seen).size===3,'Eligible sentences do not repeat before the pool is exhausted: '+mode);
      check(await page.evaluate(mode=>session===null&&logs.at(-1).mode===mode&&logs.at(-1).sentenceLevel===3&&logs.at(-1).modes.every(m=>m===mode),mode),'Progress retains sentence mode and difficulty: '+mode);
    }
    await page.evaluate(()=>{settings.sentenceLevel=1;});await page.getByRole('button',{name:'Repetă sesiunea',exact:true}).click();
    check(await page.evaluate(()=>session.mode==='sentenceMissing'&&session.sentenceLevel===3),'Replay restores the saved sentence difficulty');
    await force('sentence',1,simple);await solve();await page.evaluate(()=>goHome());await page.waitForTimeout(1600);
    check(await page.evaluate(()=>session===null&&view==='home'),'Leaving a solved sentence cancels pending automatic advancement');
    for(const [width,height]of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const mode of modes)for(let level=1;level<=5;level++){
        const entry=await page.evaluate(level=>[...sentencePool(level,'all')].sort((a,b)=>b.words.join(' ').length-a.words.join(' ').length)[0],level);
        await force(mode,level,entry);
        const pages=await page.evaluate(()=>Math.ceil(session.sentenceTiles.length/6));
        for(let n=0;n<pages;n++){await page.evaluate(n=>sentenceBankPage(n),n);await layout(`${mode} level ${level} page ${n+1} fits ${width}x${height}`);}
        await solve();await page.evaluate(()=>cancelAdvance());await page.waitForTimeout(620);await layout(`${mode} filled level ${level} fits ${width}x${height}`);
      }
    }
    check(errors.length===0,'No sentence-game JavaScript errors: '+errors.join('; '));console.log(count+' sentence checks passed.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1)});

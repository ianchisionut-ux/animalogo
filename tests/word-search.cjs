const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('./browser.cjs');
fs.mkdirSync('output',{recursive:true});
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];let checks=0;
  page.on('pageerror',e=>errors.push(e.message));const check=(value,label)=>{assert(value,label);checks++;console.log('PASS',label);};
  const force=async(level=1,group='all')=>page.evaluate(({level,group})=>{settings.playLevel=level;settings.group=group;settings.rounds=3;settings.muted=false;start('wordSearch');},{level,group});
  const solve=async()=>page.evaluate(()=>{for(const t of session.search.targets){if(session.search.found.includes(t.id))continue;const p=session.search.placements.find(p=>p.id===t.id);selectSearchPath(p.indices[0],p.indices.at(-1));}});
  try{
    await page.goto(process.env.ANIMALOGO_URL||'http://127.0.0.1:3188');await page.evaluate(()=>AudioLibrary.ready);
    const audit=await page.evaluate(()=>{const failures=[];for(const group of ['all','d','s','i'])for(let level=1;level<=5;level++)for(let trial=0;trial<4;trial++){
      settings.playLevel=level;settings.group=group;start('wordSearch');const s=session.search;
      if(s.targets.length<2||new Set(s.targets.map(t=>t.id)).size!==s.targets.length)failures.push(group+level+' targets');
      if(s.size>12||s.grid.length!==s.size||s.grid.some(row=>row.length!==s.size||row.some(c=>[...c].length!==1||c!==c.normalize('NFC'))))failures.push(group+level+' grid');
      for(const t of s.targets){if(t.letters.join('')!==t.name.normalize('NFC').toLocaleUpperCase('ro-RO'))failures.push(t.id+' diacritics');const p=s.placements.find(p=>p.id===t.id);if(!p||p.indices.map(i=>s.grid[Math.floor(i/s.size)][i%s.size]).join('')!==t.letters.join(''))failures.push(t.id+' placement');if(group!=='all'&&ANIMALS.find(a=>a.id===t.id).group!==group)failures.push(t.id+' group');}
    }return failures;});
    check(audit.length===0,'All levels and animal groups generate complete, unique Romanian word grids: '+JSON.stringify(audit));
    await force(2);const cycle=await page.evaluate(()=>{const first=session.search.targets.map(t=>t.id);renderWordSearch();return {first,second:session.search.targets.map(t=>t.id)};});check(!cycle.second.some(id=>cycle.first.includes(id)),'Fresh rounds avoid repeating eligible animals before the pool is exhausted');
    await force(1);await page.evaluate(()=>selectSearchPath(0,0));check(await page.evaluate(()=>lastAudioCue==='wrong'&&session.search.found.length===0&&!session.done),'Wrong traced path gives feedback and leaves the puzzle active');await page.waitForTimeout(420);
    const first=await page.evaluate(()=>session.search.placements[0]);await page.locator(`[data-search-cell="${first.indices[0]}"]`).click();await page.locator(`[data-search-cell="${first.indices.at(-1)}"]`).click();
    check(await page.evaluate(()=>session.search.found.length===1&&lastAudioCue==='match'),'Clicking both endpoints discovers a real word');check(await page.locator('.search-cell.found').count()>=3,'Found letters stay highlighted');
    const duplicate=await page.evaluate(p=>{const before=session.attempts;selectSearchPath(p.indices[0],p.indices.at(-1));return before===session.attempts&&session.search.found.length===1;},first);check(duplicate,'Already discovered words cannot be scored twice');
    await solve();check(await page.evaluate(()=>session.done&&lastAudioCue==='success'),'All discovered words complete the round');await page.waitForFunction(()=>session&&session.round===1);check(await page.evaluate(()=>session.mode==='wordSearch'),'The next round advances automatically in the same game');
    await force(3);await page.evaluate(()=>{const p=session.search.placements[0];selectSearchPath(p.indices.at(-1),p.indices[0]);});check(await page.evaluate(()=>session.search.found.length===1),'Tracing a target from either end is accepted');
    await page.evaluate(()=>commitSearchPath([0,1,session.search.size+1]));check(await page.evaluate(()=>lastAudioCue==='wrong'&&session.search.found.length===1),'A bent or fabricated path cannot count as a word');await page.waitForTimeout(420);
    await force(1);const drag=await page.evaluate(()=>session.search.placements[0]),from=await page.locator(`[data-search-cell="${drag.indices[0]}"]`).boundingBox(),to=await page.locator(`[data-search-cell="${drag.indices.at(-1)}"]`).boundingBox();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10});await page.mouse.up();check(await page.evaluate(()=>session.search.found.length===1),'Real pointer tracing discovers a word');
    await force(1);const key=await page.evaluate(()=>session.search.placements[0]);await page.locator(`[data-search-cell="${key.indices[0]}"]`).focus();await page.keyboard.press('Enter');await page.locator(`[data-search-cell="${key.indices.at(-1)}"]`).focus();await page.keyboard.press('Enter');check(await page.evaluate(()=>session.search.found.length===1),'Keyboard activation can choose both word endpoints');
    await page.locator('[data-search-cell="0"]').focus();await page.keyboard.press('ArrowRight');check(await page.evaluate(()=>document.activeElement.dataset.searchCell==='1'),'Arrow keys move through the grid without scrolling');
    await page.locator('[data-search-cell="0"]').click();await page.locator('#search-clear').click();check(await page.evaluate(()=>session.search.clickStart===null&&session.search.preview.length===0&&session.search.found.length===1),'Clear cancels the current selection while preserving found words');
    await force(1);for(let r=0;r<3;r++){await solve();await page.evaluate(()=>nextRound());}check(await page.evaluate(()=>session===null&&logs.at(-1).mode==='wordSearch'&&logs.at(-1).playLevel===1),'Completed search sessions save their game and difficulty');
    await page.evaluate(()=>{settings.playLevel=5;});await page.getByRole('button',{name:'Repetă sesiunea',exact:true}).click();check(await page.evaluate(()=>session.mode==='wordSearch'&&session.playLevel===1),'Replay restores the previous word-search difficulty');
    for(const [width,height]of [[320,568],[390,844],[768,1024],[1366,768],[844,390]]){
      await page.setViewportSize({width,height});for(let level=1;level<=5;level++){
        await force(level,level===1?'i':'all');
        const layout=await page.evaluate(()=>{const root=document.querySelector('main'),game=document.querySelector('.search-game'),g=game.getBoundingClientRect(),r=root.getBoundingClientRect(),grid=document.querySelector('.search-grid').getBoundingClientRect(),heading=document.querySelector('.page-heading').getBoundingClientRect(),feedback=document.querySelector('#feedback').getBoundingClientRect();const escaped=[...game.children].some(el=>{const b=el.getBoundingClientRect();return b.width>0&&(b.top<g.top-2||b.bottom>g.bottom+2||b.left<g.left-2||b.right>g.right+2||b.top<heading.bottom-2||b.bottom>feedback.top+2);});return {horizontal:document.documentElement.scrollWidth>innerWidth,overflow:root.scrollHeight>root.clientHeight+2,escaped,square:Math.abs(grid.width-grid.height)<2,buttons:[...root.querySelectorAll('button')].some(el=>{const b=el.getBoundingClientRect();return b.width>0&&(b.top<r.top-2||b.bottom>r.bottom+2||b.left<r.left-2||b.right>r.right+2);})};});
        if(layout.horizontal||layout.overflow||layout.escaped||!layout.square||layout.buttons){await page.screenshot({path:`output/FAIL-search-${width}-${level}.png`});throw Error(`${width}x${height} level ${level}: ${JSON.stringify(layout)}`);}check(true,`Square word grid and controls fit level ${level} at ${width}×${height}`);
      }
    }
    check(errors.length===0,'No word-search JavaScript errors: '+errors.join('; '));console.log(checks+' word-search checks passed.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});

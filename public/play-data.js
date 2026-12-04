/* Each basket has a distinct semantic or grammatical category. */
const SORTING_DATA=[];
function addSortingSet(level,id,bins,groups){SORTING_DATA.push({id,level,bins:bins.map((label,i)=>({id:String(i),label})),items:groups.flatMap((words,i)=>words.map((word,j)=>({id:`${id}-${i}-${j}`,word,bin:String(i)})))});}
addSortingSet(1,'sort-1-a',['Animale','Plante','Obiecte'],[['pisică','vacă'],['floare','copac'],['minge','masă']]);
addSortingSet(1,'sort-1-b',['Animale','Plante','Obiecte'],[['câine','oaie'],['iarbă','trandafir'],['scaun','creion']]);
addSortingSet(1,'sort-1-c',['Animale','Plante','Obiecte'],[['iepure','urs'],['brad','lalea'],['cană','carte']]);
addSortingSet(2,'sort-2-a',['Persoane','Animale','Plante'],[['medic','copil'],['vulpe','cerb'],['salcie','grâu']]);
addSortingSet(2,'sort-2-b',['Persoane','Animale','Plante'],[['profesor','bunic'],['delfin','focă'],['stejar','crin']]);
addSortingSet(2,'sort-2-c',['Persoane','Animale','Plante'],[['pompier','pictor'],['leu','tigru'],['mentă','mac']]);
addSortingSet(3,'sort-3-a',['Ființe','Acțiuni','Însușiri'],[['pisică','copil'],['aleargă','citește'],['mic','vesel']]);
addSortingSet(3,'sort-3-b',['Ființe','Acțiuni','Însușiri'],[['furnică','bunică'],['zboară','desenează'],['rapid','blând']]);
addSortingSet(3,'sort-3-c',['Ființe','Acțiuni','Însușiri'],[['câine','iepure'],['mănâncă','doarme'],['harnic','curajos']]);
addSortingSet(4,'sort-4-a',['Trecut','Prezent','Viitor'],[['a alergat','a citit'],['aleargă','citește'],['va alerga','va citi']]);
addSortingSet(4,'sort-4-b',['Trecut','Prezent','Viitor'],[['a zburat','a desenat'],['zboară','desenează'],['va zbura','va desena']]);
addSortingSet(4,'sort-4-c',['Trecut','Prezent','Viitor'],[['a cântat','a plecat'],['cântă','pleacă'],['va cânta','va pleca']]);
addSortingSet(5,'sort-5-a',['Cauză','Consecință','Contrast'],[['fiindcă','deoarece','pentru că'],['deci','așadar','prin urmare'],['dar','însă','totuși']]);
addSortingSet(5,'sort-5-b',['Cauză','Consecință','Contrast'],[['din cauză că','fiindcă','deoarece'],['în consecință','deci','așadar'],['cu toate acestea','însă','totuși']]);
addSortingSet(5,'sort-5-c',['Cauză','Consecință','Contrast'],[['pentru că','din cauză că','fiindcă'],['prin urmare','în consecință','deci'],['dar','cu toate acestea','însă']]);

/* Curated syllable groups for counting spoken beats, not a vowel-count heuristic.
 * Concatenating each entry preserves the animal's Romanian name exactly.
 * Normative guidance: https://doom.lingv.ro/studiu_introductiv/despartire_capat_rand
 * Checked hiatus/diphthong cases against dictionary pronunciation/DOOM entries:
 * https://dexonline.ro/definitie/vrabie (vra-bi-e, DOOM 3: -bi-e)
 * https://dexonline.ro/intrare/greier/23981 (gre-ier)
 * https://dexonline.ro/definitie/g%C4%83in%C4%83 (gă-i-nă)
 * Written groups support the rhythm game; they are not automatic pronunciation grading.
 */
const RHYTHM_WORDS=[
  {id:'caine',syllables:['câi','ne']},
  {id:'pisica',syllables:['pi','si','că']},
  {id:'vaca',syllables:['va','că']},
  {id:'oaie',syllables:['oa','ie']},
  {id:'capra',syllables:['ca','pră']},
  {id:'cal',syllables:['cal']},
  {id:'magar',syllables:['mă','gar']},
  {id:'porc',syllables:['porc']},
  {id:'cocos',syllables:['co','coș']},
  {id:'gaina',syllables:['gă','i','nă']},
  {id:'rata',syllables:['ra','ță']},
  {id:'gasca',syllables:['gâs','că']},
  {id:'lup',syllables:['lup']},
  {id:'vulpe',syllables:['vul','pe']},
  {id:'urs',syllables:['urs']},
  {id:'leu',syllables:['leu']},
  {id:'tigru',syllables:['ti','gru']},
  {id:'elefant',syllables:['e','le','fant']},
  {id:'maimuta',syllables:['mai','mu','ță']},
  {id:'broasca',syllables:['broas','că']},
  {id:'bufnita',syllables:['buf','ni','ță']},
  {id:'cioara',syllables:['cioa','ră']},
  {id:'cuc',syllables:['cuc']},
  {id:'porumbel',syllables:['po','rum','bel']},
  {id:'vrabie',syllables:['vra','bi','e']},
  {id:'ciocanitoare',syllables:['cio','că','ni','toa','re']},
  {id:'mistret',syllables:['mis','treț']},
  {id:'cerb',syllables:['cerb']},
  {id:'foca',syllables:['fo','că']},
  {id:'delfin',syllables:['del','fin']},
  {id:'albina',syllables:['al','bi','nă']},
  {id:'tantar',syllables:['țân','țar']},
  {id:'musca',syllables:['mus','că']},
  {id:'greier',syllables:['gre','ier']},
  {id:'cicada',syllables:['ci','ca','dă']},
  {id:'lacusta',syllables:['lă','cus','tă']}
];

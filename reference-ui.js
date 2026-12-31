'use strict';
const R=window.REFERENCE;
const bookLists={profiles:R.profiles,foods:R.foods,nutrients:R.nutrients,glossary:R.glossary};
const bookLabel={profiles:'herbal profiles',foods:'food entries',nutrients:'nutrient entries',glossary:'glossary terms'};
const bookKey=(type,item)=>type+':'+(item.id||item.term);
let bookType='profiles',bookLimit=12,bookOnlySaved=false,bookSaved=new Set(safeGet('pd-bookmarks-v1',[]));
const E=esc;
const citation=(url,label)=>'<a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">'+E(label||'Read source')+' ↗</a>';
const bookName=x=>x.name||x.term;
const profileOf=n=>R.profiles.find(x=>x.name.toLocaleLowerCase()===n.toLocaleLowerCase());
function bookLinks(type,names){return '<div class="book-link-row">'+names.map(n=>'<button class="ref-pill" data-find-book="'+type+'" data-find-name="'+E(n)+'">'+E(n)+'</button>').join('')+'</div>'}
function bookStatus(){ $('bookSaved').textContent=(bookOnlySaved?'Show all entries':'Saved entries')+' ('+bookSaved.size+')';$('bookSaved').setAttribute('aria-pressed',bookOnlySaved); }
function setBook(type,query='',saved=false){
 if(!bookLists[type])return;
 bookType=type;bookOnlySaved=saved;bookLimit=12;
 $('bookSearch').value=query; $('bookCategory').value=''; $('bookEvidence').value='';
 document.querySelectorAll('[data-book]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.book===type)});
 const categories=[...new Set(bookLists[type].map(x=>x.category).filter(Boolean))].sort();
 $('bookCategory').innerHTML=opts(categories,'All categories');$('bookCategory').disabled=!categories.length;
 $('evidenceControl').hidden=type!=='profiles';bookStatus();renderBook()
}
function bookMatches(x){
 const q=$('bookSearch').value.trim().toLowerCase(), cat=$('bookCategory').value,level=$('bookEvidence').value;
 return (!bookOnlySaved||bookSaved.has(bookKey(bookType,x)))&&(!cat||x.category===cat)&&(bookType!=='profiles'||!level||x.level===level)&&q.split(/\s+/).every(term=>Object.values(x).join(' ').toLowerCase().includes(term));
}
function renderBook(){
 const list=bookLists[bookType].filter(bookMatches).sort((a,b)=>bookName(a).localeCompare(bookName(b)));
 $('bookCount').textContent=list.length+' '+bookLabel[bookType]+' · '+Math.min(bookLimit,list.length)+' shown';
 $('bookMore').hidden=list.length<=bookLimit;
 $('bookGrid').innerHTML=list.slice(0,bookLimit).map(x=>{
 const key=bookKey(bookType,x),bookmarked=bookSaved.has(key);
 const heading=bookName(x),sub=bookType==='profiles'?x.latin:bookType==='foods'?x.category:bookType==='glossary'?x.category:'Nutrient';
 const summary=bookType==='profiles'?x.history:bookType==='glossary'?x.definition:x.role;
 const extra=bookType==='profiles'?'<span class="evidence-tag">'+E(x.level)+'</span>':bookType==='foods'?tags(x.nutrients):'';
 const visual=bookType==='profiles'&&x.art!==null?'<div class="book-art">'+art(x)+'</div>':'';
 return '<article class="book-card">'+visual+'<div class="book-card-content"><p class="book-kicker">'+E(sub)+'</p><h3>'+E(heading)+'</h3>'+extra+'<p>'+E(summary)+'</p><div class="book-card-actions"><button class="btn secondary compact" data-open-book="'+E(key)+'">Read entry</button><button class="bookmark" aria-label="'+(bookmarked?'Remove saved ':'Save ')+E(heading)+'" aria-pressed="'+bookmarked+'" data-save-book="'+E(key)+'">'+(bookmarked?'★':'☆')+'</button></div></div></article>';
 }).join('')||'<p class="empty">No entries match. Try another search or clear filters.</p>';
}
function locateEntry(key){const i=key.indexOf(':'),type=key.slice(0,i),id=key.slice(i+1);return [type,bookLists[type]?.find(x=>(x.id||x.term)===id)]}
function openBook(key){
 const [type,x]=locateEntry(key);if(!x)return;
 const head='<p class="eyebrow">MASTERBOOK · '+E(bookLabel[type])+'</p><h2>'+E(bookName(x))+'</h2>';
 let html='';
 if(type==='profiles')html='<div class="ref-profile-head">'+(x.art!==null?'<div class="ref-profile-art">'+art(x)+'</div>':'')+'<div><p><i>'+E(x.latin)+'</i> · '+E(x.part)+'</p><p>'+E(x.category)+'</p><span class="evidence-tag">'+E(x.level)+'</span><p>'+E(x.card?'White Belt illustrated card':'Masterbook reference; not yet a game card')+'</p></div></div><div class="ref-detail"><h3>History & traditional use</h3><p>'+E(x.history)+'</p><h3>Plant constituents</h3><p>'+E(x.compounds)+'</p><h3>Kitchen or study context</h3><p>'+E(x.use)+'</p><h3>What the research says</h3><p>'+E(x.evidence)+'</p><h3>Safety and interactions</h3><p class="care-note">'+E(x.safety)+'</p><p>'+citation(x.source,x.sourceLabel)+'</p><p class="fine">Plant compounds and traditional uses do not prove medical benefits. Review individual safety with a qualified professional before taking supplements.</p></div>';
 if(type==='foods')html='<p>'+E(x.category)+'</p><h3>Nutrient profile</h3>'+bookLinks('nutrients',x.nutrients)+'<p>'+E(x.role)+'</p><h3>In the kitchen</h3><p>'+E(x.use)+'</p><h3>Body study links</h3><div class="book-link-row">'+x.systems.map(n=>'<button class="ref-pill" data-body-jump="'+E(n)+'">'+E(n)+'</button>').join('')+'</div><p class="fine">Food contributes to the whole body, not just a selected organ. Amounts vary with variety, preparation and serving size. '+citation('https://fdc.nal.usda.gov/','USDA FoodData Central')+'</p>';
 if(type==='nutrients')html='<h3>What it does</h3><p>'+E(x.role)+'</p><h3>Food sources</h3><p>'+E(x.foods)+'</p>'+bookLinks('foods',R.foods.filter(f=>f.nutrients.includes(x.name)).map(f=>f.name))+'<p>'+citation(x.source,'Read the nutrition fact sheet')+'</p><p class="fine">Your individual needs depend on age, health and life stage. Use this information for education rather than supplement dosing.</p>';
 if(type==='glossary')html='<p class="eyebrow">'+E(x.category)+'</p><p class="definition">'+E(x.definition)+'</p><p>'+citation('https://medlineplus.gov/anatomy.html','MedlinePlus anatomy')+' · '+citation('https://www.nccih.nih.gov/health/herbsataglance','NCCIH botanical reference')+'</p>';
 $('modalContent').innerHTML=head+html+'<div class="actions"><button class="btn secondary" data-save-book="'+E(key)+'" aria-pressed="'+bookSaved.has(key)+'">'+(bookSaved.has(key)?'★ Saved':'☆ Save to my reference')+'</button></div>';
 if(!$('detailDialog').open)$('detailDialog').showModal();else $('detailDialog').scrollTop=0;
}
function findBook(type,name,open=false){setBook(type,name);const x=bookLists[type]?.find(a=>bookName(a).toLowerCase()===name.toLowerCase());if(open&&x){openBook(bookKey(type,x))}else{if($('detailDialog').open)$('detailDialog').close();location.hash='masterbook';$('masterbook').scrollIntoView?.({behavior:'smooth'})}}
function toggleBookmark(key){if(bookSaved.has(key))bookSaved.delete(key);else bookSaved.add(key);safeSet('pd-bookmarks-v1',[...bookSaved]);bookStatus();renderBook();if($('detailDialog').open){const b=$('modalContent').querySelector('[data-save-book]');if(b&&b.dataset.saveBook===key){b.setAttribute('aria-pressed',bookSaved.has(key));b.textContent=bookSaved.has(key)?'★ Saved':'☆ Save to my reference'}}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-book]');if(b)setBook(b.dataset.book);b=e.target.closest('[data-open-book]');if(b)openBook(b.dataset.openBook);b=e.target.closest('[data-save-book]');if(b)toggleBookmark(b.dataset.saveBook);b=e.target.closest('[data-find-book]');if(b)findBook(b.dataset.findBook,b.dataset.findName,true);b=e.target.closest('[data-book-link]');if(b)setBook(b.dataset.bookLink);b=e.target.closest('[data-body-jump]');if(b){const s=systems.find(s=>s.name===b.dataset.bodyJump);if(s){if($('detailDialog').open)$('detailDialog').close();selectSystem(s.id);location.hash='body-os'}}});
['bookSearch','bookCategory','bookEvidence'].forEach(id=>$(id).addEventListener(id==='bookSearch'?'input':'change',()=>{bookLimit=12;renderBook()}));
$('bookMore').onclick=()=>{bookLimit+=12;renderBook()}; $('bookClear').onclick=()=>setBook(bookType); $('bookSaved').onclick=()=>setBook(bookType,'',!bookOnlySaved);
setBook('profiles');
/* Atlas: one selected body chapter, research and food library links. */
$('atlasIndex').innerHTML=systems.map(s=>'<button class="atlas-index-btn" data-system="'+s.id+'">'+E(s.name)+'</button>').join('');
const baseSelect=selectSystem;
selectSystem=function(id){
 baseSelect(id);
 const b=R.body.find(x=>x.id===current.id);
 if(!b)return;
 $('bodyDetail').innerHTML='<div class="atlas-heading"><div><p class="eyebrow">'+E(b.headline)+'</p><h3>'+E(current.name)+'</h3></div><span class="tag">'+E(current.theme)+'</span></div><p class="atlas-summary">'+E(b.function)+'</p><div class="atlas-content"><div><h4>How nourishment fits</h4><p>'+E(b.practice)+'</p>'+bookLinks('nutrients',b.nutrients)+'</div><div><h4>Foods to study</h4>'+bookLinks('foods',b.foods)+'</div><div><h4>Botanical study links</h4><p>'+E(b.context)+'</p>'+bookLinks('profiles',b.herbs)+'</div><div class="care-note"><h4>When to seek care</h4><p>'+E(b.care)+'</p>'+citation(b.source,'Anatomy reference')+'</div></div><div class="actions"><a class="btn" href="#organ-menus">Open five recipes</a><a class="btn secondary" href="#journal">Write a reflection</a></div><p class="fine">Anatomical education, not a symptom checker or individualized treatment plan.</p>';
};
selectSystem(current.id);
/* A match uses a shared deck and rotating challenges. */
function shuffled(a){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
let arena=null;
function arenaDraw(){if(!arena.deck.length){arena.deck=shuffled(arena.discard);arena.discard=[]}return arena.deck.pop()||null}
function arenaRefill(p,n){while(p.hand.length<n){const h=arenaDraw();if(!h)break;p.hand.push(h)}}
function arenaNewChallenge(){if(!arena.challenges.length)arena.challenges=shuffled(challenges);return arena.challenges.pop()}
function arenaStart(){
 const n=Number($('arenaPlayers').value)||1;
 arena={players:Array.from({length:n},(_,i)=>({name:'Player '+(i+1),points:0,hand:[]})),deck:shuffled(herbs),discard:[],challenges:shuffled(challenges),turn:0,round:0,selected:new Set(),stage:'pass',challenge:null,result:''};
 arena.players.forEach(p=>arenaRefill(p,3));arenaPass()
}
function arenaPass(){arena.stage='pass';arena.selected.clear();arenaRender()}
function arenaBegin(){if(!arena||arena.stage!=='pass')return;arena.round++;const p=arena.players[arena.turn];arenaRefill(p,4);arena.challenge=arenaNewChallenge();arena.stage='play';arena.result='';arenaRender()}
function arenaRender(){
 const board=$('arenaBoard');
 if(!arena){board.innerHTML='<p class="soft-panel">Choose a table size and start a match. Solo training is available too.</p>';return}
 const p=arena.players[arena.turn], scores='<div class="arena-scores">'+arena.players.map((p,i)=>'<div class="'+(i===arena.turn?'current':'')+'"><small>'+E(p.name)+'</small><strong>'+p.points+' / 5</strong></div>').join('')+'</div>';
 if(arena.stage==='ended'){board.innerHTML=scores+'<div class="challenge"><h3>'+E(arena.result)+'</h3><p>Match complete. Start another match to try a different deck order or table size.</p></div>';return}
 if(arena.stage==='pass'){board.innerHTML=scores+'<div class="soft-panel"><h3>'+E(p.name)+'’s turn</h3><p>Pass the device to this player, then reveal their cards.</p><button class="btn" data-arena="begin">Reveal hand</button></div>';return}
 const c=arena.challenge;
 if(arena.stage==='result'){board.innerHTML=scores+'<div class="soft-panel"><h3>'+E(arena.result)+'</h3><p>'+E(c.goal)+'</p><button class="btn" data-arena="next">Continue</button></div>';return}
 const points=p.hand.filter(h=>arena.selected.has(h.id)&&h.tags.includes(c.tag)).reduce((n,h)=>n+h.power,0);
 board.innerHTML=scores+'<div class="challenge"><p class="eyebrow light">TURN '+arena.round+' · '+E(p.name)+'</p><h3>'+E(c.name)+'</h3><p>'+E(c.goal)+'</p><strong>Match '+E(c.tag)+' · Target '+c.target+' ★</strong></div><p class="fine">Select up to 3 cards. Matching stars: '+points+' / '+c.target+'.</p><div class="arena-hand">'+p.hand.map(h=>'<button class="play-card '+(arena.selected.has(h.id)?'active':'')+'" data-arena-card="'+h.id+'" aria-pressed="'+arena.selected.has(h.id)+'">'+art(h)+'<strong>'+E(h.name)+'</strong><small>★ '+h.power+' · '+E(h.tags.join(' / '))+'</small></button>').join('')+'</div><div class="actions"><button class="btn" data-arena="submit" '+(!arena.selected.size?'disabled':'')+'>Play cards</button><button class="btn secondary" data-arena="pass">Pass and discard one</button></div><p class="fine">This game is about matching fictional flavor tags, not treating medical symptoms.</p>';
}
function arenaSubmit(pass=false){
 if(!arena||arena.stage!=='play')return;
 const p=arena.players[arena.turn],c=arena.challenge;
 if(!pass&&!arena.selected.size)return;
 const played=pass?[]:p.hand.filter(h=>arena.selected.has(h.id));
 const points=played.filter(h=>h.tags.includes(c.tag)).reduce((v,h)=>v+h.power,0);
 p.hand=p.hand.filter(h=>!played.includes(h));arena.discard.push(...played);
 while(p.hand.length>3)arena.discard.push(p.hand.pop());arenaRefill(p,3);if(points>=c.target)p.points++;
 arena.result=points>=c.target?'Challenge cleared! +1 mastery point':pass?'Turn passed.':'Challenge not met: '+points+' / '+c.target+' ★';
 if(p.points>=5){arena.result=arena.players.length===1?'Solo mastery achieved!':p.name+' wins the match!';arena.stage='ended'}
 else if(arena.players.length===1&&arena.round>=10){arena.result='Solo session complete: '+p.points+' of 5 mastery points.';arena.stage='ended'}
 else arena.stage='result';arenaRender()
}
$('arenaStart').onclick=arenaStart;
$('arenaBoard').onclick=e=>{const b=e.target.closest('[data-arena-card]');if(b&&arena?.stage==='play'){const id=b.dataset.arenaCard;if(arena.selected.has(id))arena.selected.delete(id);else if(arena.selected.size<3)arena.selected.add(id);arenaRender();return}const action=e.target.closest('[data-arena]')?.dataset.arena;if(!action||!arena)return;if(action==='begin')arenaBegin();if(action==='submit')arenaSubmit();if(action==='pass')arenaSubmit(true);if(action==='next'&&arena.stage==='result'){arena.turn=(arena.turn+1)%arena.players.length;arenaPass()}};
arenaRender();
/* Quiz: 24 curated prompts, progress persisted separately from game score. */
const quizzes=[
['Which plant part is ginger?','Rhizome','Bark','Flower bud','Leaf','A rhizome is an underground stem.','profiles:H01'],
['What does vitamin C help the body absorb?','Nonheme iron','Vitamin B12','Sodium','Water','Vitamin C improves absorption of plant-source iron.','nutrients:N07'],
['What is the main role of the lungs?','Exchange oxygen and carbon dioxide','Store bile','Filter urine','Make insulin','Gas exchange occurs in structures in the lungs.',''],
['Why is concentrated peppermint oil not equivalent to mint tea?','Different preparation and dose','They have identical effects','Tea is a prescription drug','Mint has no compounds','Clinical evidence for one preparation cannot be assumed for another.','profiles:H03'],
['Which food supplies fiber and plant protein?','Lentils','Olive oil','Salt','Water','Legumes provide both fiber and plant protein.','foods:F06'],
['What does the liver produce to help digest fat?','Bile','Lymph','Urine','Oxygen','Bile participates in fat digestion.',''],
['What is a good reliable B12 source on a fully plant-based diet?','A food fortified with B12','Unfortified kale','Ordinary sea salt','Rosemary','Look for B12 fortification on the label or discuss an appropriate supplement.','nutrients:N09'],
['Which herb is strongly associated with important medicine interactions?','St. John’s Wort','Culinary basil','Ordinary parsley garnish','Onion','St. John’s wort can interfere with many important medicines.','profiles:B34'],
['What does a botanical’s traditional use establish?','A history of use, not proven effectiveness','That it cures disease','That every preparation is safe','That it replaces medication','Tradition and clinical evidence are distinct.','glossary:Traditional use'],
['What does the spleen help filter?','Blood','Air','Bile','Urine','The spleen is involved in blood filtration and immune function.',''],
['What is a source of beta-carotene?','Carrots','Olive oil','Water','Salt','Beta-carotene can be converted into vitamin A.','foods:F17'],
['What should you do for sudden severe breathing trouble?','Call emergency services','Try herbal steam first','Wait for tea to work','Play a game card','Severe breathing difficulty can be a medical emergency.',''],
['Which raw plant material can be toxic?','Unripe elderberries and stems','Food-grade lentils after cooking','Commercial oats','Ripe commercially prepared berries','Use only commercially prepared cooked elderberry foods.','profiles:H25'],
['What is a key job of the kidneys?','Regulate fluids and electrolytes','Pump oxygenated blood','Produce bile','Detect light','Kidneys filter blood and help maintain fluid/mineral balance.',''],
['Which food contains ALA omega-3?','Walnuts','Iodized salt','White rice','Cucumber','Walnuts provide a plant form of omega-3 fatty acid.','foods:F30'],
['What are phenolic compounds?','One broad group of plant chemicals','A guarantee of health benefits','A type of organ','A medical diagnosis','Chemical presence does not prove a medicinal effect.','glossary:Phytochemical'],
['What does an anticoagulant affect?','Blood clotting','Taste only','Vision only','Digestion only','Some herb extracts can alter bleeding risk; ask a pharmacist.',''],
['What is a clinical trial?','A research study involving people','A traditional recipe','A laboratory test tube only','An herbal label','Human research is one source of evidence; study quality matters.','glossary:Clinical trial'],
['What is the safest meaning of a Healing Hand star?','Fictional game value','Dose','Healing strength','Clinical recommendation','Game statistics are not health outcomes.',''],
['Which nutrient helps normal red blood cell production and nerves?','Vitamin B12','Vitamin K only','Salt','Water only','B12 supports the nervous system and blood formation.','nutrients:N09'],
['Which part of cinnamon is used as a spice?','Bark','Root','Flower','Seed','Cinnamon comes from dried tree bark.','profiles:H05'],
['What is fortification?','Adding nutrients to food','Removing all calories','Boiling herbs','Making a tincture','Fortified foods can help supply nutrients such as B12.','glossary:Fortification'],
['Which statement about liver detoxes is accurate?','Liver handles processing; cleanses are not established treatments','Juice cleanses cure liver disease','Turmeric replaces liver care','No food is needed during detox','Normal body processes do not require restrictive cleanses.','profiles:H18'],
['What is an infusion?','Steeping edible plant material in water','A diagnosis','A drug dose','A blood test','A culinary tea is an example; not all plant materials are safe to steep.','glossary:Infusion']
];
let quizState=safeGet('pd-quiz-v1',{index:0,correct:0,answered:0,choice:null});if(!quizState||!Number.isInteger(quizState.index)||quizState.index<0||quizState.index>=quizzes.length)quizState={index:0,correct:0,answered:0,choice:null};
let quizOrder=null;
function quizRender(){
 const q=quizzes[quizState.index];
 if(!quizOrder)quizOrder=shuffled([1,2,3,4]);
 $('quizStats').textContent='Question '+(quizState.index+1)+' of '+quizzes.length+' · '+quizState.correct+' correct · '+(quizState.correct>=18?'Mastery badge earned':quizState.correct>=10?'Apprentice badge earned':quizState.correct>=5?'Seedling badge earned':'Keep studying');
 const done=quizState.choice!==null;
 $('quizBoard').innerHTML='<h4>'+E(q[0])+'</h4><div class="quiz-options">'+quizOrder.map(i=>'<button class="quiz-answer '+(done&&i===1?'right':done&&quizState.choice===i?'wrong':'')+'" data-quiz="'+i+'" '+(done?'disabled':'')+'>'+E(q[i])+'</button>').join('')+'</div>'+(done?'<div class="soft-panel"><strong>'+(quizState.choice===1?'Correct!':'Not quite.')+'</strong><p>'+E(q[5])+'</p>'+(q[6]?'<button class="btn secondary compact" data-open-book="'+E(q[6])+'">Review reference</button>':'')+'</div>':'');
 $('quizNext').disabled=!done||quizState.index===quizzes.length-1;$('quizNext').textContent=quizState.index===quizzes.length-1?'Quiz complete':'Next question';
}
$('quizBoard').onclick=e=>{const b=e.target.closest('[data-quiz]');if(!b||quizState.choice!==null)return;quizState.choice=Number(b.dataset.quiz);quizState.answered++;if(quizState.choice===1)quizState.correct++;safeSet('pd-quiz-v1',quizState);quizRender()};
$('quizNext').onclick=()=>{if(quizState.choice===null||quizState.index>=quizzes.length-1)return;quizState.index++;quizState.choice=null;quizOrder=null;safeSet('pd-quiz-v1',quizState);quizRender()};
$('quizReset').onclick=()=>{quizState={index:0,correct:0,answered:0,choice:null};quizOrder=null;safeSet('pd-quiz-v1',quizState);quizRender()};quizRender();
/* Find library entries from any recipe ingredient list. */
const baseRecipeOpen=openRecipe;
openRecipe=function(id){
 baseRecipeOpen(id);
 const r=recipeRows.find(x=>x.id===id);if(!r)return;
 const hay=r.ingredients.join(' ').toLowerCase();
 const names=(list)=>list.filter(x=>hay.includes(x.name.toLowerCase())||hay.includes(x.name.toLowerCase().replace(/s$/,''))).map(x=>x.name).slice(0,9);
 const f=names(R.foods),h=names(R.profiles.filter(x=>x.category==='Kitchen herb'));
 if(!f.length&&!h.length)return;
 const block=document.createElement('div');block.className='modal-box';block.innerHTML='<h3>Study ingredients in the Masterbook</h3>'+(f.length?'<p>Foods</p>'+bookLinks('foods',f):'')+(h.length?'<p>Herbs and spices</p>'+bookLinks('profiles',h):'');
 $('modalContent').append(block);
};
const selectedSystem=new URLSearchParams(location.search).get('system');
if(selectedSystem&&systems.some(s=>s.id===selectedSystem))selectSystem(selectedSystem);

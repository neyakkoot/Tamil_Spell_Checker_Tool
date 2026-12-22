const $=s=>document.querySelector(s);
let dictionary=new Set(),sentenceLexicon={},custom=new Set(JSON.parse(localStorage.getItem('tamilCustom')||'[]')),ignored=new Set(),currentIssues=[],fixedText='',lastChecked=false;
const knownFixes={'அகட்சி':['அக்கட்சி'],'வறி':['வரி'],'சுவறில்':['சுவரில்'],'விழுந்திருச்சு':['விழுந்துவிட்டது'],'அடிச்சுக்கிட்டு':['அடித்துக்கொண்டு']};
fetch('dictionary.json').then(r=>{if(!r.ok)throw Error('dictionary');return r.json()}).then(a=>{dictionary=new Set(a);$('#dictStatus').textContent=`${a.length.toLocaleString('ta-IN')} சொற்கள் கொண்ட அகராதி தயார்` ;$('#dictDot').classList.add('ready')}).catch(()=>{$('#dictStatus').textContent='அகராதியை ஏற்ற முடியவில்லை';});
const words=s=>s.match(/[\u0B80-\u0BFF]+/g)||[];
fetch('sentence_patterns.json').then(r=>{if(!r.ok)throw Error('patterns');return r.json()}).then(d=>{sentenceLexicon=d}).catch(()=>{sentenceLexicon={}});

function distance(a,b){if(Math.abs(a.length-b.length)>2)return 3;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let q=[i],min=i;for(let j=1;j<=b.length;j++){q[j]=Math.min(q[j-1]+1,p[j]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));min=Math.min(min,q[j])}if(min>2)return 3;p=q}return p[b.length]}
function suggest(w){if(knownFixes[w])return knownFixes[w];let out=[],lim=w.length<5?1:2;for(const x of dictionary){if(x===w||Math.abs(x.length-w.length)>lim||x[0]!==w[0])continue;if(distance(w,x)<=lim){out.push(x);if(out.length===5)break}}return out}
function updateCounts(){let s=$('#editor').value;$('#counts').textContent=`${words(s).length.toLocaleString('ta-IN')} சொற்கள்` ;$('#chars').textContent=`${s.length.toLocaleString('ta-IN')} எழுத்துகள்`}
$('#editor').addEventListener('input',()=>{updateCounts();lastChecked=false});
$('#sampleBtn').onclick=()=>{$('#editor').value='தமிழ் மொழி மிகவும் அழகான மொழியாகும். நாம் தமிழை பாதுகாப்போம். எடுத்துக்கொள்ள வேண்டிய குறிப்புகளை கவனமாக எழுத வேண்டும். சுவறில் ஓவியம் வரையப்பட்டுள்ளது.';updateCounts()};
$('#clearBtn').onclick=()=>{$('#editor').value='';$('#results').classList.add('hidden');ignored.clear();lastChecked=false;updateCounts();$('#score').textContent='—';$('#scoreTitle').textContent='தொடங்கத் தயார்';$('#scoreText').textContent='உரையைச் சரிபார்த்ததும் உங்கள் எழுத்தின் நிலை இங்கே தோன்றும்.';$('#scoreRing').style.background='conic-gradient(#75ad7b 0deg,#e9efeb 0deg)';$('#sideErrors').textContent='0';$('#sideGood').textContent='0'};
$('#openBtn').onclick=()=>$('#fileInput').click();
$('#fileInput').onchange=async e=>{let f=e.target.files[0];if(f){$('#editor').value=await f.text();updateCounts();e.target.value=''}};
function escapeHTML(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const grammarRules=[
 {pattern:/எனக்கு தெரியும்/g, replacement:'எனக்குத் தெரியும்', note:'வேற்றுமை உருபுக்குப் பின் வரும் ஒலிப்பிணைப்பைச் சரிபார்க்கவும்.', category:'சந்தி / சொற்றொடர்'},
 {pattern:/எனக்கு புரிகிறது/g, replacement:'எனக்குப் புரிகிறது', note:'சொற்கள் இணையும் இடத்தில் புணர்ச்சி தேவைப்படுகிறதா எனப் பாருங்கள்.', category:'சந்தி / சொற்றொடர்'},
 {pattern:/அவள் வந்தான்/g, replacement:'அவள் வந்தாள்', note:'எழுவாயின் பால் மற்றும் வினைமுற்றின் பொருத்தத்தைச் சரிபார்க்கவும்.', category:'எழுவாய்–பயனிலை'},
 {pattern:/அவன் வந்தாள்/g, replacement:'அவன் வந்தான்', note:'எழுவாயின் பால் மற்றும் வினைமுற்றின் பொருத்தத்தைச் சரிபார்க்கவும்.', category:'எழுவாய்–பயனிலை'},
 {pattern:/அவர் வந்தான்/g, replacement:'அவர் வந்தார்', note:'மரியாதைப் பன்மை / உயர்திணை எழுவாய்க்கு ஏற்ற வினைமுற்றைப் பயன்படுத்தவும்.', category:'எழுவாய்–பயனிலை'},
 {pattern:/அவர்கள் வந்தான்/g, replacement:'அவர்கள் வந்தார்கள்', note:'பன்மை எழுவாய்க்கு ஏற்ற வினைமுற்றைப் பயன்படுத்தவும்.', category:'எழுவாய்–பயனிலை'}
];
function analyze(){let text=$('#editor').value;if(!text.trim()){alert('முதலில் உரையை உள்ளிடுங்கள்.');return}if(!dictionary.size){alert('அகராதி இன்னும் ஏற்றப்படுகிறது. சிறிது நேரம் கழித்து முயற்சிக்கவும்.');return}
 let issues=[];let unique=[...new Set(words(text))];unique.forEach(w=>{if(dictionary.has(w)||custom.has(w)||ignored.has(w))return;issues.push({word:w,suggestions:suggest(w),category:'எழுத்துப்பிழை',note:'இந்தச் சொல் அகராதியில் இல்லை. பெயர், புதிய சொல் அல்லது தொழில்நுட்பச் சொல்லாகவும் இருக்கலாம்; சூழலுடன் சரிபார்க்கவும்.'})});
 grammarRules.forEach(rule=>{rule.pattern.lastIndex=0;let match;while((match=rule.pattern.exec(text))!==null){if(!ignored.has(match[0]))issues.push({word:match[0],suggestions:[rule.replacement],category:rule.category,note:rule.note});if(!match[0].length)rule.pattern.lastIndex++}});
 currentIssues=issues;fixedText=text;lastChecked=true;render();analyzeSentencePatterns(text);analyzeTolkappiyam(text);analyzeNoonmarabu(text);analyzeMeiMayakkam(text);$('#results').classList.remove('hidden');$('#results').scrollIntoView({behavior:'smooth',block:'start'})}

function render(){let html=escapeHTML(fixedText);for(let issue of currentIssues){let w=issue.word,re=new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g');html=html.replace(re,`<span class="word-error" data-word="${escapeHTML(w)}" title="பரிந்துரைகளைக் காண்க">${escapeHTML(w)}</span>`)}$('#preview').innerHTML=html;let unique=new Set(words(fixedText)).size,good=Math.max(0,unique-currentIssues.length),score=unique?Math.max(0,Math.round(good/unique*100)):100;$('#errorCount').textContent=currentIssues.length;$('#sideErrors').textContent=currentIssues.length;$('#sideGood').textContent=good;$('#issueBadge').textContent=currentIssues.length;$('#score').textContent=score;$('#scoreRing').style.background=`conic-gradient(#75ad7b ${score*3.6}deg,#e9efeb 0deg)`;$('#scoreTitle').textContent=currentIssues.length?'சில சொற்களைச் சரிபார்க்கவும்':'நன்றாக உள்ளது!';$('#scoreText').textContent=currentIssues.length?`${currentIssues.length} சொற்களுக்கு உங்கள் கவனம் தேவை.`:'கண்டறியப்பட்ட எழுத்துப்பிழைகள் இல்லை.';$('#resultNote').textContent=currentIssues.length?`${currentIssues.length} சொற்கள் அகராதியில் இல்லை. பரிந்துரைகளைப் பரிசீலிக்கவும்.`:'அகராதியில் இல்லாத சொற்கள் எதுவும் கண்டறியப்படவில்லை.';let host=$('#issues');host.innerHTML='';if(!currentIssues.length){host.innerHTML='<p class="empty">அருமை! கவனிக்க வேண்டிய சொற்கள் இல்லை.</p>';return}currentIssues.forEach(issue=>{let {word,suggestions}=issue;let div=document.createElement('div');div.className='issue';let choices=suggestions.length?suggestions.map(s=>`<button class="choice" data-replace="${escapeHTML(s)}">${escapeHTML(s)}</button>`).join(''):'<small>பரிந்துரை கிடைக்கவில்லை</small>';div.innerHTML=`<strong>${escapeHTML(word)}</strong><small>${escapeHTML(issue.category||'எழுத்துப்பிழை')} · ${escapeHTML(issue.note||'பரிந்துரையைத் தேர்ந்தெடுக்கவும்')}</small><div class="choices">${choices}<button class="ignore">பிழை இல்லை</button></div>`;div.querySelectorAll('[data-replace]').forEach(b=>b.onclick=()=>replaceWord(word,b.dataset.replace));div.querySelector('.ignore').onclick=()=>{ignored.add(word);currentIssues=currentIssues.filter(x=>x.word!==word);render()};host.append(div)})}
function replaceWord(old,w){fixedText=fixedText.replaceAll(old,w);$('#editor').value=fixedText;currentIssues=currentIssues.filter(x=>x.word!==old);render();updateCounts()}
$('#checkBtn').onclick=analyze;
$('#preview').onclick=e=>{let w=e.target.dataset.word;if(w){let el=[...$('#issues').children].find(x=>x.querySelector('strong')?.textContent===w);el?.scrollIntoView({behavior:'smooth',block:'nearest'})}};
$('#copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText(fixedText);$('#copyBtn').textContent='✓ நகலெடுக்கப்பட்டது';setTimeout(()=>$('#copyBtn').textContent='▣ உரையை நகலெடு',1600)}catch{alert('நகலெடுக்க முடியவில்லை. உரையைத் தேர்ந்தெடுத்து நகலெடுக்கவும்.')}};
$('#downloadBtn').onclick=()=>{let a=document.createElement('a'),url=URL.createObjectURL(new Blob([fixedText],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='tamil-semmai-corrected.txt';a.click();URL.revokeObjectURL(url)};
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');let dark=document.body.classList.contains('dark');$('#themeBtn').textContent=dark?'☀':'☾';localStorage.setItem('tamilTheme',dark?'dark':'light')};
if(localStorage.getItem('tamilTheme')==='dark'){document.body.classList.add('dark');$('#themeBtn').textContent='☀'}
updateCounts();


function analyzeSentencePatterns(text){
 const panel=$('#sentenceAnalysis'), summary=$('#patternSummary'), findings=$('#patternFindings');
 if(!panel||!summary||!findings)return;
 const sentences=text.split(/[.!?।\n]+/).map(s=>s.trim()).filter(Boolean);
 const known=[];
 sentences.forEach((sentence,index)=>{
   const toks=words(sentence);
   const tagged=toks.map(w=>({word:w,info:sentenceLexicon[w]})).filter(x=>x.info);
   const tags=tagged.map(x=>x.info.tags?.[0]?.[0]).filter(Boolean);
   const finite=tags.filter(t=>['VB','VBD','VBP','VBZ'].includes(t));
   const conjunction=tags.includes('CC');
   const nouns=tags.filter(t=>['NN','NNS','NNP','PRP'].includes(t));
   known.push({sentence,index,tagged,tags,finite,nouns,conjunction});
 });
 const mapped=known.reduce((n,x)=>n+x.tagged.length,0);
 const findingsList=[];
 known.forEach(x=>{
   if(!x.tagged.length)return;
   if(x.nouns.length>0 && x.finite.length===0){
     findingsList.push({kind:'warn',title:`வாக்கியம் ${x.index+1}: வினைச்சொல் உறுதிப்படுத்தப்படவில்லை`,body:'தரவுத்தளத்தில் அடையாளம் காணப்பட்ட பெயர்ச்சொல் / சுட்டுப்பெயர் உள்ளது; ஆனால் உறுதியான வினைச்சொல் வகை கண்டறியப்படவில்லை. வாக்கியத்தில் பயனிலை உள்ளதா எனச் சரிபார்க்கவும்.',sentence:x.sentence,tags:x.tags});
   }else if(x.finite.length>1 && !x.conjunction){
     findingsList.push({kind:'warn',title:`வாக்கியம் ${x.index+1}: ஒன்றுக்கு மேற்பட்ட வினைச்சொற்கள்`,body:'ஒரே வாக்கியத்தில் ஒன்றுக்கு மேற்பட்ட வினைச்சொல் வடிவங்கள் கண்டறியப்பட்டுள்ளன. இணைப்புச் சொல் அல்லது துணைவாக்கிய அமைப்பு தேவையா எனப் பரிசீலிக்கவும்.',sentence:x.sentence,tags:x.tags});
   }else{
     findingsList.push({kind:'good',title:`வாக்கியம் ${x.index+1}: அடிப்படை சொல் வகைகள் கண்டறியப்பட்டன`,body:`அடையாளம் காணப்பட்ட சொற்கள்: ${x.tagged.length}. பெயர்ச்சொல் / சுட்டுப்பெயர்: ${x.nouns.length}; வினைச்சொல்: ${x.finite.length}.`,sentence:x.sentence,tags:x.tags});
   }
 });
 summary.innerHTML=`<div class="pattern-stat"><strong>${sentences.length}</strong><small>வாக்கியங்கள்</small></div><div class="pattern-stat"><strong>${mapped}</strong><small>இலக்கண வகை கண்டறியப்பட்ட சொற்கள்</small></div><div class="pattern-stat"><strong>${findingsList.filter(x=>x.kind==='warn').length}</strong><small>மேலும் சரிபார்க்க வேண்டியவை</small></div>`;
 findings.innerHTML='';
 if(!findingsList.length){findings.innerHTML='<div class="pattern-item"><strong>போதுமான தரவு கிடைக்கவில்லை</strong><p>இந்த உரையில் SentencePattern அகராதியுடன் பொருந்தும் சொற்கள் இல்லை.</p></div>'}
 findingsList.forEach(f=>{
   const el=document.createElement('article');el.className='pattern-item '+(f.kind==='good'?'good':'');
   const tags=[...new Set(f.tags)].join(' · ');
   el.innerHTML=`<strong>${f.kind==='good'?'✓ ':'△ '}${f.title}</strong><p>${f.body}</p><p><b>வாக்கியம்:</b> ${escapeHTML(f.sentence)}</p><p><b>கண்டறியப்பட்ட POS குறிச்சொற்கள்:</b> ${escapeHTML(tags||'—')}</p>`;
   findings.append(el);
 });
 panel.classList.remove('hidden');
}


/* தொல்காப்பிய எழுத்ததிகார ஆதார வழிகாட்டி
   குறிப்பு: இது நூற்பா வரம்புகளைக் காட்டும் ஆதார அட்டவணை மட்டுமே.
   உரை/நூற்பா சரிபார்க்கப்படாத விதிகளை தானியங்கி திருத்தமாகப் பயன்படுத்தாது. */
fetch('tolkappiyam_reference.json')
 .then(r=>{if(!r.ok)throw new Error('tolkappiyam_reference');return r.json()})
 .then(data=>{
   const host=$('#tolkappiyamSections');
   if(!host)return;
   host.innerHTML='';
   data.sections.forEach(section=>{
     const card=document.createElement('article');
     card.className='tolkappiyam-section';
     const title=document.createElement('strong');title.textContent=section.name;
     const range=document.createElement('span');range.className='sutra-range';range.textContent=`சூத்திரங்கள் ${section.sutras}`;
     const desc=document.createElement('p');desc.textContent=section.focus;
     card.append(title,range,desc);host.append(card);
   });
 })
 .catch(()=>{
   const host=$('#tolkappiyamSections');
   if(host)host.innerHTML='<p class="empty">தொல்காப்பிய ஆதாரக் கோப்பை ஏற்ற முடியவில்லை.</p>';
 });


/* தொல்காப்பியம் – எழுத்ததிகாரம் பாகம் 2: ஆதார நூற்பா/உரை தேடல்.
   இத்தரவுகள் வாசிப்பு மற்றும் ஆய்வுக்கானவை; தானியங்கி திருத்த விதிகள் அல்ல. */
Promise.all([
 fetch('tolkappiyam_part2.json').then(r=>{if(!r.ok)throw new Error('part2');return r.json()}),
 fetch('tolkappiyam_part1.json').then(r=>{if(!r.ok)throw new Error('part1');return r.json()})
]).then(([data,part1])=>{
 const search=$('#tolkappiyamSearch'),filter=$('#tolkappiyamSectionFilter');
 const host=$('#tolkappiyamPart2Results'),status=$('#tolkappiyamPart2Status');
 if(!search||!filter||!host||!status)return;
 const sectionList=[
  {name:'நூன்மரபு',range:'1–33',part:1},
  {name:'மொழிமரபு',range:'34–82',part:1},
  {name:'பிறப்பியல்',range:'83–102',part:1},
  {name:'புணரியல்',range:'103–142',part:1},
  {name:'தொகை மரபு',range:'143–172',part:1},
  {name:'உருபியல்',range:'173–202',part:1},
  {name:'உயிர்மயங்கியல்',range:'203–295',part:2},
  {name:'புள்ளிமயங்கியல்',range:'296–405',part:2},
  {name:'குற்றியலுகரப் புணரியல்',range:'406–483',part:2}
 ];
 sectionList.forEach(s=>{
  const o=document.createElement('option');o.value=s.name;
  o.textContent=`${s.name} (${s.range})`;filter.append(o);
 });
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const p1lines=String(part1.source_text||'').split(/\r?\n/);
 const sectionStarts=sectionList.slice(0,6).map((s,i)=>{
  const sectionPattern=i===4?'தொகை\\s*மரபு':s.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const re=new RegExp('^\\s*'+(i+1)+'\\.\\s*'+sectionPattern);
  let found=-1;
  p1lines.forEach((line,k)=>{if(re.test(line))found=k});
  return found;
 });
 function showPart1(section,q){
  const ix=sectionList.findIndex(s=>s.name===section);
  const from=sectionStarts[ix],to=ix===5?p1lines.length:sectionStarts[ix+1];
  if(from<0){status.textContent='இந்தப் பகுதியின் தலைப்பை மூலக் கோப்பில் கண்டறிய முடியவில்லை.';return}
  const lines=p1lines.slice(from,to>from?to:p1lines.length);
  const matches=[];
  if(q){
   for(let i=0;i<lines.length;i++){
    if(lines[i].toLocaleLowerCase('ta').includes(q)){
     matches.push({line:from+i+1,text:lines.slice(Math.max(0,i-1),Math.min(lines.length,i+2)).join('\n')});
     if(matches.length>=50)break;
    }
   }
  }
  host.innerHTML='';
  if(q){
   status.textContent=`${section}: ${matches.length} பொருத்தங்கள் (அதிகபட்சம் 50).`;
   if(!matches.length){host.innerHTML='<p class="empty">இந்த இயல்பகுதியில் பொருத்தமான உரை கிடைக்கவில்லை.</p>';return}
   matches.forEach(m=>{
    const d=document.createElement('details');d.className='part2-sutra';
    const s=document.createElement('summary');s.innerHTML=`<span class="part2-number">வரி ${m.line}</span><span class="part2-sutra-title">${esc(section)} – பொருத்தமான உரை</span><span class="part2-chevron">＋</span>`;
    const b=document.createElement('div');b.className='part2-sutra-body';
    const pre=document.createElement('pre');pre.className='part2-commentary';pre.textContent=m.text;
    b.append(pre);d.append(s,b);host.append(d);
   });
  }else{
   status.textContent=`${section} · நூற்பா ${sectionList[ix].range} · பாகம் 1 மூல உரை`;
   const d=document.createElement('details');d.className='part2-sutra';d.open=true;
   const s=document.createElement('summary');s.innerHTML=`<span class="part2-number">${sectionList[ix].range}</span><span class="part2-sutra-title">${esc(section)} – மூல உரை</span>`;
   const b=document.createElement('div');b.className='part2-sutra-body';
   const pre=document.createElement('pre');pre.className='part2-commentary';pre.textContent=lines.join('\n');
   b.append(pre);d.append(s,b);host.append(d);
  }
 }
 function render(){
  const q=search.value.trim().toLocaleLowerCase('ta'),sec=filter.value;
  if(sec&&sectionList.find(s=>s.name===sec)?.part===1){showPart1(sec,q);return}
  const results=data.sutras.filter(x=>(!sec||String(x.section||'').startsWith(sec))&&(!q||`${x.number} ${x.section} ${x.subsection} ${x.sutra} ${x.commentary}`.toLocaleLowerCase('ta').includes(q)));
  status.textContent=`${results.length} / ${data.sutras.length} நூற்பாக்கள் · பாகம் 2`;
  host.innerHTML='';
  if(!results.length){host.innerHTML='<p class="empty">பொருத்தமான நூற்பா கிடைக்கவில்லை. வேறு சொல்லை முயற்சிக்கவும்.</p>';return}
  results.slice(0,60).forEach(x=>{
   const article=document.createElement('details');article.className='part2-sutra';
   const summary=document.createElement('summary');
   summary.innerHTML=`<span class="part2-number">நூற்பா ${x.number}</span><span class="part2-sutra-title">${esc(x.sutra.split('\n')[0]||x.subsection||'நூற்பா')}</span><span class="part2-chevron">＋</span>`;
   const body=document.createElement('div');body.className='part2-sutra-body';
   const section=document.createElement('p');section.className='part2-section-name';section.textContent=[x.section,x.subsection].filter(Boolean).join(' · ');
   const verse=document.createElement('pre');verse.className='part2-verse';verse.textContent=x.sutra;
   const commentary=document.createElement('div');commentary.className='part2-commentary';commentary.textContent=x.commentary||'இந்த நூற்பாவுக்கான உரைத் துணுக்கு தனியாகக் கிடைக்கவில்லை.';
   body.append(section,verse,commentary);article.append(summary,body);host.append(article);
  });
  if(results.length>60){const note=document.createElement('p');note.className='part2-status';note.textContent='முதல் 60 முடிவுகள் மட்டும் காட்டப்படுகின்றன. தேடலை மேலும் குறுக்கவும்.';host.append(note)}
 }
 search.addEventListener('input',render);filter.addEventListener('change',render);
 status.textContent='எழுத்ததிகாரத்தின் 9 இயல்பகுதிகளும் ஏற்றப்பட்டன.';render();
}).catch(()=>{
 const status=$('#tolkappiyamPart2Status');
 if(status)status.textContent='பாகம் 1 அல்லது பாகம் 2 ஆதாரக் கோப்பை ஏற்ற முடியவில்லை. இரு JSON கோப்புகளும் ஒரே கோப்புறையில் உள்ளனவா எனச் சரிபார்க்கவும்.';
});

/* தொல்காப்பியம் பாகம் 1: முழு மூல உரையில் தேடல். */
fetch('tolkappiyam_part1.json')
 .then(r=>{if(!r.ok)throw new Error('tolkappiyam_part1');return r.json()})
 .then(data=>{
   const search=$('#tolkappiyamPart1Search'),host=$('#tolkappiyamPart1Results'),status=$('#tolkappiyamPart1Status');
   if(!search||!host||!status)return;
   const lines=String(data.source_text||'').split(/\r?\n/);
   status.textContent=`பாகம் 1 முழு உரை ஏற்றப்பட்டது · ${lines.length.toLocaleString('ta')} வரிகள்.`;
   function render(){
     const q=search.value.trim().toLocaleLowerCase('ta');host.innerHTML='';
     if(!q){status.textContent=`பாகம் 1 முழு உரை ஏற்றப்பட்டது · ${lines.length.toLocaleString('ta')} வரிகள்.`;return}
     const hits=[];
     for(let i=0;i<lines.length;i++){
       if(lines[i].toLocaleLowerCase('ta').includes(q)){
         hits.push({line:i+1,text:lines.slice(Math.max(0,i-1),Math.min(lines.length,i+2)).join('\n')});
         if(hits.length>=40)break;
       }
     }
     status.textContent=`${hits.length} பொருத்தங்கள் காட்டப்படுகின்றன (அதிகபட்சம் 40).`;
     if(!hits.length){host.innerHTML='<p class="empty">பொருத்தமான உரை கிடைக்கவில்லை.</p>';return}
     hits.forEach(h=>{
       const item=document.createElement('details');item.className='part2-sutra';
       const summary=document.createElement('summary');summary.innerHTML=`<span class="part2-number">வரி ${h.line}</span><span class="part2-sutra-title">மூல உரைப் பகுதி</span><span class="part2-chevron">＋</span>`;
       const body=document.createElement('div');body.className='part2-sutra-body';
       const pre=document.createElement('pre');pre.className='part2-commentary';pre.textContent=h.text;
       body.append(pre);item.append(summary,body);host.append(item);
     });
   }
   search.addEventListener('input',render);
 })
 .catch(()=>{const s=$('#tolkappiyamPart1Status');if(s)s.textContent='பாகம் 1 ஆதாரக் கோப்பை ஏற்ற முடியவில்லை.'});


/* தொல்காப்பிய இலக்கணப் பகுப்பாய்வு இயந்திரம்.
   ஆதார நூற்பாக்களில் உள்ள குறிப்பிட்ட எடுத்துக்காட்டுகளை மட்டும் அடையாளம் காண்கிறது.
   இது பிழைத் தீர்ப்பு அல்ல; தானியங்கி மாற்றமும் செய்யாது. */
const tolkappiyamRuleFiles=[
 ['ezhuthu_rules.json','எழுத்திலக்கணம்'],
 ['punarchi_rules.json','புணர்ச்சி'],
 ['urubu_rules.json','உருபியல்'],
 ['uyirmei_rules.json','உயிர்மயங்கியல்'],
 ['pulli_rules.json','புள்ளிமயங்கியல்'],
 ['kutriyalukaram_rules.json','குற்றியலுகரம்']
];
let tolkappiyamAnalysisRules=[];
const tolkappiyamRulesReady=Promise.all(tolkappiyamRuleFiles.map(async ([file,module])=>{
 const response=await fetch(file);if(!response.ok)throw new Error(file);
 const data=await response.json();
 return (data.analysis_patterns||[]).map(rule=>({...rule,module,moduleFile:file}));
})).then(groups=>{tolkappiyamAnalysisRules=groups.flat();return tolkappiyamAnalysisRules;});
function analyzeTolkappiyam(text){
 const panel=$('#tolkappiyamAnalysis'),summary=$('#tolkappiyamAnalysisSummary'),host=$('#tolkappiyamAnalysisFindings');
 if(!panel||!summary||!host)return;
 tolkappiyamRulesReady.then(rules=>{
  const findings=[];
  rules.forEach(rule=>{
   let re;try{re=new RegExp(rule.regex,'gu')}catch{return}
   const hits=[...text.matchAll(re)].map(m=>m[0]);
   const unique=[...new Set(hits)];
   if(unique.length)findings.push({...rule,hits:unique});
  });
  const modulesHit=new Set(findings.map(x=>x.module)).size;
  summary.innerHTML=`<div class="pattern-stat"><strong>${rules.length}</strong><small>ஆதாரப் பகுப்பாய்வு வடிவங்கள்</small></div><div class="pattern-stat"><strong>${findings.length}</strong><small>பொருந்திய விதி எடுத்துக்காட்டுகள்</small></div><div class="pattern-stat"><strong>${modulesHit}/6</strong><small>செயல்பட்ட தொகுப்புகள்</small></div>`;
  host.innerHTML='';
  if(!findings.length){host.innerHTML='<div class="pattern-item"><strong>ஆதார எடுத்துக்காட்டு பொருத்தம் இல்லை</strong><p>உள்ளிட்ட உரையில் தற்போதைய முதற்கட்ட விதித் தொகுப்புகளின் எடுத்துக்காட்டுகள் நேரடியாகக் காணப்படவில்லை. இதனால் உரை இலக்கணப் பிழையற்றது என்று முடிவு செய்ய முடியாது.</p></div>'}
  findings.forEach(f=>{
   const el=document.createElement('article');el.className='pattern-item good';
   const title=document.createElement('strong');title.textContent=`ஆதாரப் பொருத்தம் · ${f.module} · நூற்பா ${f.sutra_number} · ${f.label}`;
   const body=document.createElement('p');body.textContent=f.explanation;
   const hits=document.createElement('p');hits.textContent=`கண்டறியப்பட்டவை: ${f.hits.join(' · ')}`;
   const quote=document.createElement('p');quote.textContent=`நூற்பா: ${f.source_quote}`;
   const note=document.createElement('p');note.textContent=`நிலை: ${f.status}. இது பிழை எனக் குறிக்கப்படவில்லை.`;
   el.append(title,body,hits,quote,note);host.append(el);
  });
  panel.classList.remove('hidden');
 }).catch(err=>{
  panel.classList.remove('hidden');
  if(summary)summary.textContent='விதித் தொகுப்புகளை ஏற்ற முடியவில்லை.';
  if(host)host.textContent='ஆறு JSON விதிக் கோப்புகளும் index.html உடன் ஒரே கோப்புறையில் உள்ளனவா எனச் சரிபார்க்கவும்.';
 });
}


/* நூன்மரபு கணினி மொழியியல் இயந்திரம் – நூற்பா 1–33.
   Unicode code-point / grapheme analysis; no automatic correction. */
function analyzeNoonmarabu(inputText){
 const panel=$('#noonmarabuAnalysis'),summary=$('#noonmarabuSummary'),host=$('#noonmarabuFindings');
 if(!panel||!summary||!host)return;
 const text=String(inputText||'').normalize('NFC');
 const uyir=[...'அஆஇஈஉஊஎஏஐஒஓஔ'];
 const kuril=[...'அஇஉஎஒ'];
 const nedil=[...'ஆஈஊஏஐஓஔ'];
 const mei=[...'கஙசஞடணதநபமயரலவழளறன'];
 const vallinam=[...'கசடதபற'];
 const mellinam=[...'ஙஞணநமன'];
 const idaiyinam=[...'யரலவழள'];
 const aytham='ஃ';
 const signs=new Set([...'ாிீுூெேைொோௌ்']);
 const codepoints=[...text];
 const chars=codepoints.filter(c=>uyir.includes(c)||mei.includes(c)||c===aytham||signs.has(c));
 const counts={
  uyir:codepoints.filter(c=>uyir.includes(c)).length,
  mei:codepoints.filter(c=>mei.includes(c)).length,
  aytham:codepoints.filter(c=>c===aytham).length,
  vallinam:codepoints.filter(c=>vallinam.includes(c)).length,
  mellinam:codepoints.filter(c=>mellinam.includes(c)).length,
  idaiyinam:codepoints.filter(c=>idaiyinam.includes(c)).length,
  kuril:codepoints.filter(c=>kuril.includes(c)).length,
  nedil:codepoints.filter(c=>nedil.includes(c)).length
 };
 const graphemes=typeof Intl!=='undefined'&&Intl.Segmenter
  ?[...new Intl.Segmenter('ta',{granularity:'grapheme'}).segment(text)].map(x=>x.segment)
  :codepoints;
 const orphanSigns=[];
 graphemes.forEach((g,i)=>{
  if(signs.has(g[0]))orphanSigns.push({g,index:i+1});
 });
 const knownUyirmei=new Set();
 mei.forEach(m=>{knownUyirmei.add(m);[...'ாிீுூெேைொோௌ'].forEach(s=>knownUyirmei.add(m+s))});
 const clusterHits=[];
 const clusterRe=/([கஙசஞடணதநபமயரலவழளறன]்)([கஙசஞடணதநபமயரலவழளறன])/gu;
 let m;while((m=clusterRe.exec(text))!==null)clusterHits.push(m[0]);
 const repeatedClusters=[...new Set(clusterHits)];
 const uyirmeiCount=graphemes.filter(g=>mei.includes(g[0])&&g.length>1&&g[1]!=='்').length;
 const metrics=[
  ['உயிரெழுத்துகள்',counts.uyir,'நூற்பா 8'],
  ['மெய்யெழுத்துகள்',counts.mei,'நூற்பா 9'],
  ['உயிர்மெய்',uyirmeiCount,'நூற்பா 10, 17–18'],
  ['ஆய்தம்',counts.aytham,'நூற்பா 2'],
  ['குறில்',counts.kuril,'மாத்திரை ஆய்வு'],
  ['நெடில்',counts.nedil,'மாத்திரை ஆய்வு'],
  ['மெய்ம்மயக்கத் தொடர்கள்',repeatedClusters.length,'நூற்பா 22–30']
 ];
 summary.innerHTML=metrics.map(([label,value,ref])=>`<div class="pattern-stat"><strong>${value}</strong><small>${label}<br>${ref}</small></div>`).join('');
 host.innerHTML='';
 const add=(title,body,ref,kind='')=>{
  const el=document.createElement('article');el.className=`pattern-item ${kind}`;
  const h=document.createElement('strong');h.textContent=title;
  const p=document.createElement('p');p.textContent=body;
  const small=document.createElement('p');small.textContent=ref;
  el.append(h,p,small);host.append(el);
 };
 add('எழுத்து வகைப்பாடு',
  `உயிர் ${counts.uyir}; மெய் ${counts.mei}; ஆய்தம் ${counts.aytham}. மெய்யின வகைகள்: வல்லினம் ${counts.vallinam}, மெல்லினம் ${counts.mellinam}, இடையினம் ${counts.idaiyinam}.`,
  'தொல்காப்பியம் – நூன்மரபு, நூற்பா 1–2, 8–9, 19–21.','good');
 add('மாத்திரை அடிப்படையிலான தொடக்கக் கணக்கீடு',
  `குறில் உயிர்கள் ${counts.kuril} (ஒவ்வொன்றும் 1 மாத்திரை); நெடில் உயிர்கள் ${counts.nedil} (ஒவ்வொன்றும் 2 மாத்திரை). மெய்யெழுத்து ஒவ்வொன்றும் அரை மாத்திரை என மரபு கூறுகிறது. இது உரை முழுவதற்கான prosodic scan அல்ல.`,
  'நூற்பா 3–7, 11–13; சூழல் சார்ந்த அளபெடை இன்னும் தனியாக ஆய்வு செய்யப்பட வேண்டும்.','');
 add('எழுத்து வடிவம் மற்றும் புள்ளி',
  `Unicode grapheme கணக்கில் ${graphemes.length} எழுத்துக் கூறுகள் காணப்படுகின்றன. உயிர்மெய் எழுத்துகள் தனித்த code point ஆக அல்லாமல் மெய் + உயிர்க்குறி சேர்க்கையாகக் குறிக்கப்படுவதால் அவை தனியாக எண்ணப்படுகின்றன.`,
  'நூற்பா 14–18. Unicode எழுத்துக் குறியீடு மற்றும் தொல்காப்பிய எழுத்து வகை ஒன்றல்ல.','');
 add('மெய்ம்மயக்கத் தொடர்கள்',
  repeatedClusters.length?`உரையில் காணப்பட்ட மெய்+மெய் தொடர்கள்: ${repeatedClusters.join(' · ')}. இவை நூற்பா 22–30 அடிப்படையில் மேலாய்வு செய்ய வேண்டிய இடங்கள்; அனுமதி/தடை தீர்ப்பு இங்கு வழங்கப்படவில்லை.`:'உரையில் வெளிப்படையான மெய்+மெய் புள்ளித் தொடர் காணப்படவில்லை.',
  'நூற்பா 22–30. எல்லா தொடர்களுக்கும் முழுமையான அனுமதி அட்டவணை இன்னும் உருவாக்கப்படவில்லை.','');
 if(orphanSigns.length){
  add('சரிபார்க்க வேண்டிய தனித்த உயிர்க்குறிகள்',
   orphanSigns.slice(0,20).map(x=>`${x.g} (எழுத்துக் கூறு ${x.index})`).join(' · '),
   'Unicode வடிவமைப்பு எச்சரிக்கை; தானியங்கி திருத்தம் செய்யப்படவில்லை.','warn');
 }else{
  add('தனித்த உயிர்க்குறி சோதனை','தனியாக நிற்கும் உயிர்க்குறி/புள்ளிக் குறியீடு கண்டறியப்படவில்லை.','Unicode அமைப்பு சார்ந்த அடிப்படைச் சோதனை.','good');
 }
 const unsupported=codepoints.filter(c=>/[\u0B80-\u0BFF]/u.test(c)&&!uyir.includes(c)&&!mei.includes(c)&&c!==aytham&&!signs.has(c));
 if(unsupported.length)add('கூடுதல் தமிழ் குறியீடுகள்',`சாதாரண எழுத்து அட்டவணைக்கு வெளியே உள்ள குறியீடுகள்: ${[...new Set(unsupported)].join(' ')}. கிரந்த எழுத்துகள், எண்கள் அல்லது பிற குறியீடுகள் இருக்கலாம்.`,'விரிவான எழுத்துப் பட்டியல் ஆதரவு அடுத்த கட்டத்தில் சேர்க்கப்படும்.','');
 panel.classList.remove('hidden');
}


/* நூன்மரபு 22–30: மெய்ம்மயக்க விதி-அடிப்படையிலான கண்டறிதல்.
   ஆதார எடுத்துக்காட்டு/விதி பொருத்தம் மட்டுமே; பிழைத் தீர்ப்பு அல்ல. */
let meiMayakkamDataPromise=null;
function analyzeMeiMayakkam(inputText){
 const host=$('#noonmarabuFindings');
 if(!host)return;
 if(!meiMayakkamDataPromise){
  meiMayakkamDataPromise=fetch('noonmarabu_mei_mayakkam_rules.json')
   .then(r=>{if(!r.ok)throw new Error('noonmarabu_mei_mayakkam_rules.json');return r.json()});
 }
 meiMayakkamDataPromise.then(data=>{
  const text=String(inputText||'').normalize('NFC');
  const section=document.createElement('section');
  section.className='pattern-item';
  const heading=document.createElement('strong');
  heading.textContent='மெய்ம்மயக்க விதி ஆய்வு · நூற்பா 22–30';
  section.append(heading);
  let total=0;
  data.rules.forEach(rule=>{
   let hits=[];
   if(rule.regex){
    let re;try{re=new RegExp(rule.regex,'gu')}catch{return}
    hits=[...text.matchAll(re)].map(m=>{
     const a=Math.max(0,m.index-2),b=Math.min(text.length,m.index+m[0].length+3);
     return text.slice(a,b).trim();
    });
   }else if(rule.type==='grapheme_gemination'){
    const gs=typeof Intl!=='undefined'&&Intl.Segmenter
      ?[...new Intl.Segmenter('ta',{granularity:'grapheme'}).segment(text)].map(x=>x.segment)
      :[...text];
    for(let i=1;i<gs.length;i++){
     const a=gs[i-1],b=gs[i],baseA=[...a][0],baseB=[...b][0];
     if(baseA===baseB&&/[கசடதபறஙஞணநமனயலவள]/u.test(baseA))hits.push(a+b);
    }
   }
   const unique=[...new Set(hits)];
   if(!unique.length)return;
   total+=unique.length;
   const item=document.createElement('p');
   const caution=rule.status.includes('வரலாற்று')||rule.status.includes('பரந்த');
   item.textContent=`நூற்பா ${rule.sutra_number} · ${rule.label}: ${unique.join(' · ')}. ${caution?'வரலாற்று/சூழல் சார்ந்த பயன்பாடு; மேலாய்வு தேவை.':'நூற்பா எடுத்துக்காட்டுகளுடன் பொருந்தும் அமைப்பு.'}`;
   section.append(item);
  });
  const note=document.createElement('p');
  note.textContent=total
   ?`மொத்தம் ${total} மெய்ம்மயக்கத் தொடர் பொருத்தங்கள். இவை இலக்கணப் பிழைகள் என்று பொருளல்ல; நூற்பா மற்றும் உரைச் சூழலுடன் ஆய்வு செய்ய வேண்டியவை.`
   :'குறிப்பிட்ட மெய்ம்மயக்க விதிகளுடன் பொருந்தும் தொடர் இந்த உரையில் கண்டறியப்படவில்லை. இதனால் உரை பிழையற்றது என்று முடிவு செய்ய முடியாது.';
  section.append(note);
  host.append(section);
 }).catch(()=>{
  const item=document.createElement('article');item.className='pattern-item';
  item.textContent='மெய்ம்மயக்க விதித் தரவை ஏற்ற முடியவில்லை. noonmarabu_mei_mayakkam_rules.json கோப்பு சரியான இடத்தில் உள்ளதா எனச் சரிபார்க்கவும்.';
  host.append(item);
 });
}

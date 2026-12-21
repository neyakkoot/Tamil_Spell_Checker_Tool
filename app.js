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
 currentIssues=issues;fixedText=text;lastChecked=true;render();analyzeSentencePatterns(text);$('#results').classList.remove('hidden');$('#results').scrollIntoView({behavior:'smooth',block:'start'})}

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

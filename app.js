'use strict';
(function(){
const K=window.ExpertKit,$=s=>document.getElementById(s);
const edit=['workflow','group','problem','answer','rationale','outcome','evidence','rights'];
let cases=[],selected=-1,importCounter=0,manualCounter=0;
const metaIds={title:'moduleTitle',skill:'moduleSkill',instructions:'moduleInstructions',prerequisites:'modulePrerequisites',evaluation:'moduleEvaluation'};
function moduleMetadata(){return {...Object.fromEntries(Object.entries(metaIds).map(([key,id])=>[key,$(id).value])),reviewed:$('moduleReviewed').checked}}
function refreshModule(){let message='';try{K.exportModule(cases,moduleMetadata());}catch(e){message=e.message}$('moduleExport').disabled=!!message;$('moduleError').textContent=message;}

const demo=[
{group:'demo-intake',workflow:'Intake routing',problem:'A customer requests a new appointment, but we have no confirmed availability.',answer:'Check the actual calendar before promising a time; offer a confirmed slot or tell the customer a teammate will follow up.',rationale:'Avoid making commitments based on a stale schedule.',outcome:'Fictional scenario: appointment is offered only after verified availability.'},
{group:'demo-quotes',workflow:'Quote review',problem:'A customer asks whether a repair quote is fair, but the model and scope are missing.',answer:'Ask for equipment type, scope, location and itemized price. Explain what cannot be assessed yet.',rationale:'Avoid unsupported cost estimates.',outcome:'Fictional scenario: missing information requested; no purchase recommendation issued.'},
{group:'demo-inventory',workflow:'Inventory',problem:'The store report shows a discrepancy between the inventory count and a shipment.',answer:'Compare the stock receipt, shipment and physical count before adjusting inventory.',rationale:'Prevent a duplicate adjustment.',outcome:'Fictional scenario: adjustment held until reconciled.'}];
function showStatus(text){$('status').textContent=text;}
function choose(index){selected=index;render();}
function good(c){return K.validate(c).ok;}
function render(){let approved=cases.filter(good),split=K.splitCases(approved);$('count').textContent=cases.length;$('ready').textContent=approved.length;$('hold').textContent=cases.length-approved.length;$('groups').textContent=new Set(approved.map(c=>c.group)).size;$('trainN').textContent=split.train.length;$('evalN').textContent=split.eval.length;$('warnings').textContent=split.warnings.join(' ');$('train').disabled=!split.train.length;$('eval').disabled=!split.eval.length;$('report').disabled=!approved.length;refreshModule();
 const l=$('caseList');l.replaceChildren();let ranked=K.rankCases(cases),q=$('search').value.trim().toLowerCase(),mode=$('queue').value;
 if(mode==='original')ranked.sort((a,b)=>a.index-b.index);if(mode==='pending')ranked.sort((a,b)=>Number(good(cases[a.index]))-Number(good(cases[b.index]))||b.score-a.score||a.index-b.index);
 if(q)ranked=ranked.filter(r=>[cases[r.index].workflow,cases[r.index].problem,cases[r.index].answer,...r.signals].join(' ').toLowerCase().includes(q));
 $('queueCount').textContent=ranked.length>100?'Showing top 100 of '+ranked.length+'; narrow with search.':ranked.length+' matching cases';
 for(const r of ranked.slice(0,100)){let i=r.index,c=cases[i],li=document.createElement('li'),button=document.createElement('button'),title=document.createElement('span'),meta=document.createElement('small');title.textContent=(good(c)?'✓ ':'○ ')+(c.workflow||'Untitled')+' — '+(c.problem||'New case').slice(0,65);meta.textContent=r.score+' / 100 · '+(r.signals[0]||'No clear signal');button.append(title,meta);if(i===selected){button.className='active';button.setAttribute('aria-current','true')}button.addEventListener('click',()=>choose(i));li.append(button);l.append(li);}

 const c=cases[selected];$('empty').hidden=!!c;$('caseForm').hidden=!c;$('badge').textContent=c?(good(c)?'Approved':'Review needed'):'No case selected';
 if(c){const a=K.analyzeCase(c);$('score').textContent=a.score+' / 100';$('signals').replaceChildren();for(const signal of a.signals){let tag=document.createElement('span');tag.textContent=signal;$('signals').append(tag)}if(!a.signals.length)$('signals').textContent='No strong pattern detected. You can still review this case.';
 $('questions').replaceChildren();for(let item of a.questions){let row=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent=item.question;button.addEventListener('click',()=>{let id=item.field==='privacy'?'redact':item.field;$(id)?.focus();});row.append(button);$('questions').append(row);}if(!a.questions.length){let row=document.createElement('li');row.textContent='Review fields complete. Check actual usefulness independently.';$('questions').append(row);}
 for(const k of edit)$(k).value=c[k]||'';$('reviewed').checked=c.reviewed===true;$('validation').textContent=good(c)?'Ready for local export.':K.validate(c).errors.join(' · ');}
}
function updateStats(){let focus=document.activeElement,id=focus?.id,start=focus?.selectionStart,end=focus?.selectionEnd;render();if(id&&edit.includes(id)){let el=$(id);el.focus();if(typeof start==='number'&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(start,end)}catch{}}}
$('search').addEventListener('input',render);$('queue').addEventListener('change',render);
for(const k of edit)$(k).addEventListener('input',()=>{let c=cases[selected];if(!c)return;c[k]=$(k).value;c.reviewed=false;updateStats()});
$('reviewed').addEventListener('change',()=>{if(cases[selected]){cases[selected].reviewed=$('reviewed').checked;render();}});
$('new').addEventListener('click',()=>{cases.push(K.newDraft({},'manual-'+(++manualCounter)));choose(cases.length-1);$('workflow').focus()});
$('caseForm').addEventListener('submit',e=>e.preventDefault());
$('demo').addEventListener('click',()=>{const batch=++importCounter;for(const d of demo){let r=K.newDraft(d,'demo-'+batch+'-'+d.group);r.evidence='synthetic';r.rights='synthetic';cases.push(r);}choose(cases.length-demo.length);showStatus('Three fictional cases loaded. Review before exporting.');});
$('import').addEventListener('change',async()=>{let files=Array.from($('import').files),added=0,errors=[];for(const f of files){try{if(f.size>30_000_000)throw Error('File exceeds the 30 MB limit');let records=K.importRecords(await f.text()),batch=++importCounter;for(const r of records){r.group=('batch-'+batch+'-'+r.group).slice(0,200);cases.push(r);added++;}}catch(e){errors.push(e.message);}}$('import').value='';if(added)choose(K.rankCases(cases).find(r=>r.index>=cases.length-added)?.index??cases.length-added);else render();showStatus(added+' draft cases added. Discovery suggests which to inspect first. '+errors.join(' '));});
$('redact').addEventListener('click',()=>{let c=cases[selected];if(!c)return;let n=0;for(const k of ['workflow','group','problem','answer','rationale','outcome']){let r=K.redact(c[k]);c[k]=r.text;n+=r.count;}c.reviewed=false;render();showStatus(n+' detected patterns replaced. Manually review all context before approval.');});
$('remove').addEventListener('click',()=>{if(selected<0)return;cases.splice(selected,1);choose(Math.min(selected,cases.length-1));showStatus('Case removed from this session. Source file untouched.');});
$('clear').addEventListener('click',()=>{if(!cases.length||window.confirm('Clear every case from this temporary session? Downloaded files and original source files are unaffected.')){cases=[];for(const id of Object.values(metaIds))$(id).value='';$('moduleReviewed').checked=false;choose(-1);showStatus('Session cleared.');}});
function download(value,name,type){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([value],{type}));a.href=url;a.download=name;a.hidden=true;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},1000);showStatus('Prepared '+name+' locally. Review your downloads.');}
$('train').addEventListener('click',()=>{let x=K.exportDataset(cases);if(x.summary.train)download(x.train,'train.jsonl','application/x-ndjson');});
$('eval').addEventListener('click',()=>{let x=K.exportDataset(cases);if(x.summary.eval)download(x.eval,'eval.jsonl','application/x-ndjson');});
$('report').addEventListener('click',()=>{let x=K.exportDataset(cases);if(x.summary.exported)download(JSON.stringify(x.summary,null,2),'review-report.json','application/json');});
for(const id of Object.values(metaIds))$(id).addEventListener('input',()=>{$('moduleReviewed').checked=false;refreshModule()});
$('moduleReviewed').addEventListener('change',refreshModule);
$('moduleExport').addEventListener('click',()=>{try{download(JSON.stringify(K.exportModule(cases,moduleMetadata()),null,2),'expertise-module.json','application/json')}catch(e){showStatus(e.message)}});
render();
})();

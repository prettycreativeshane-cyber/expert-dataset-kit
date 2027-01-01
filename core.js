/* Local-only data processing; no network, dependencies, storage or DOM. */
(function(root,factory){const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.ExpertKit=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const fields=['workflow','problem','answer','rationale','outcome'];
const limit=20000;
const str=x=>typeof x==='string'?x.trim().slice(0,limit):'';
function dateOnly(x){if(typeof x==='number'&&Number.isFinite(x)){const d=new Date(x*1000);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):'';}if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)){const d=new Date(x+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x?x:'';}return '';}
const norm=x=>str(x).replace(/\s+/g,' ').toLowerCase();
const patterns=[
 ['PRIVATE_KEY',/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gi],
 ['SECRET',/\b(?:sk-[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9_]{15,}|github_pat_[A-Za-z0-9_]{15,}|AKIA[A-Z0-9]{16})\b/g],
 ['SECRET',/\b(?:api[_ -]?key|password|token|secret|authorization)\s*[:=]\s*(?:bearer\s+)?[^\s,;]{5,}/gi],
 ['EMAIL',/\b[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g],
 ['CARD_OR_ID',/\b(?:\d[ -]?){13,19}\b/g],
 ['PHONE',/(?:\+?1[ .-]?)?(?:\(\d{3}\)|\b\d{3})[ .-]?\d{3}[ .-]?\d{4}\b/g],
 ['SSN',/\b\d{3}-\d{2}-\d{4}\b/g],
 ['IP',/\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
 ['PATH',/(?:\/Users\/|\/home\/)[^\s/]+\/[^\s]+/g],
 ['URL',/https?:\/\/[^\s<>"']+/gi],
];
function redact(value){let text=str(value),count=0,types={};for(const [label,re] of patterns){text=text.replace(re,()=>{count++;types[label]=(types[label]||0)+1;return '['+label+']';});}return {text,count,types};}
// Decision boundaries belong in the human review report, never in model messages.
const decisionFields=Object.freeze(['stopWhen','verifyWith','unknowns','expertQuestion','changedFact','changedResponse']);
const privateFields=[...fields,'group',...decisionFields];
function context(record){
 const result={};
 for(const key of decisionFields){
   if(record[key]===undefined)continue;
   if(typeof record[key]!=='string'||record[key].length>limit)throw Error('Invalid decision field: '+key);
   if(str(record[key]))result[key]=str(record[key]);
 }
 return result;
}
function newDraft(record={},group='manual-1'){
 if(record.reviewOnly!==undefined&&typeof record.reviewOnly!=='boolean')throw Error('Invalid reviewOnly flag');
 const draft={group:str(group)||'manual-1',workflow:str(record.workflow)||'Uncategorized',
   problem:str(record.problem),answer:str(record.answer),rationale:str(record.rationale),
   outcome:str(record.outcome),sourceDate:dateOnly(record.sourceDate),...context(record),
   evidence:'unverified',rights:'unknown',reviewed:false};
 if(record.reviewOnly===true)draft.reviewOnly=true;
 if(record.sourceConflict!==undefined){
   if(typeof record.sourceConflict!=='string'||record.sourceConflict.length>limit)throw Error('Invalid source conflict');
   if(str(record.sourceConflict)){
     draft.correctionFollowed=true;
     draft.correctionText=str(record.sourceConflict);
     draft.sourceConflict=true;
   }
 }
 return draft;
}
function isVisible(m){return m&&['user','assistant'].includes(m.author?.role)&&!m.metadata?.is_visually_hidden_from_conversation&&(!m.recipient||m.recipient==='all')&&(!m.channel||m.channel==='final')&&m.content?.content_type!=='thoughts'&&m.content?.content_type!=='reasoning_recap';}
function activeBranch(c,group){if(!c.mapping||!c.current_node)return [];let seen=new Set(),arr=[],id=c.current_node;while(id&&c.mapping[id]&&!seen.has(id)&&seen.size<100000){seen.add(id);const n=c.mapping[id];if(isVisible(n.message)){let content=n.message.content;let txt=Array.isArray(content?.parts)?content.parts.filter(p=>typeof p==='string').join('\n'):'';if(str(txt))arr.push({role:n.message.author.role,text:str(txt),sourceDate:dateOnly(n.message.create_time)});}id=n.parent;}if(id)throw Error('Incomplete or cyclic conversation branch');arr.reverse();return pairs(arr,group);}
const correction=/\b(?:actually|correction|incorrect|wrong|not (?:right|correct)|instead|should have|don't|do not|never|please fix|you missed)\b/i;
function pairs(messages,group){let out=[],prompt='';for(const m of messages){if(m.role==='user'){if(out.length&&correction.test(m.text)){out[out.length-1].correctionFollowed=true;out[out.length-1].correctionText=str(m.text).slice(0,1200);}prompt=m.text;}else if(m.role==='assistant'&&prompt&&m.text){out.push(newDraft({problem:prompt,answer:m.text,sourceDate:m.sourceDate},group));prompt='';}}return out;}
function importRecords(text){
 if(typeof text!=='string'||text.length>30_000_000)throw Error('Select text/JSON under 30 MB');
 let parsed;
 try{parsed=JSON.parse(text);}catch{
   try{parsed=text.split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));}
   catch{throw Error('Invalid JSON or JSONL');}
 }
 const list=Array.isArray(parsed)?parsed:[parsed],rows=[];
 for(let i=0;i<list.length;i++){
   const c=list[i],group='source-'+(i+1);
   if(!c||typeof c!=='object')throw Error('Unsupported record');
   if(c.reviewOnly!==undefined&&typeof c.reviewOnly!=='boolean')throw Error('Invalid reviewOnly flag');
   const start=rows.length;
   if(typeof c.schema==='string'&&c.schema.startsWith('expert-dataset-kit/review/')){
     if(c.schema!=='expert-dataset-kit/review/1'||typeof c.case?.problem!=='string'||typeof c.case?.answer!=='string')
       throw Error('Unsupported or malformed review envelope');
     if(c.case.sourceConflict!==undefined)throw Error('Put sourceConflict on the outer review envelope');
     rows.push(newDraft({...c.case,reviewOnly:true,sourceConflict:c.sourceConflict},str(c.case.group)||group));
   }else if(c.mapping&&c.current_node){
     rows.push(...activeBranch(c,group));
   }else if(Array.isArray(c.messages)){
     const m=c.messages.filter(v=>v&&['user','assistant'].includes(v.role)&&typeof v.content==='string'&&(!v.channel||v.channel==='final'))
       .map(v=>({role:v.role,text:str(v.content),sourceDate:dateOnly(v.create_time??v.sourceDate)}));
     rows.push(...pairs(m,group));
   }else if(typeof c.problem==='string'&&typeof c.answer==='string'){
     rows.push(newDraft(c,str(c.group)||group));
   }else throw Error('Unsupported record; use a ChatGPT export, messages array or documented case format');
   if(c.reviewOnly===true)for(let j=start;j<rows.length;j++)rows[j].reviewOnly=true;
   if(rows.length>10000)throw Error('Too many examples; split input into batches');
 }
 if(!rows.length)throw Error('No visible user/assistant text pairs');
 return rows;
}
function validate(c){
 const errors=[];
 if(c.reviewOnly===true)errors.push('Review only. Export disabled by source.');
 if(decisionFields.some(k=>c[k]!==undefined&&(typeof c[k]!=='string'||c[k].length>limit)))errors.push('Invalid decision context');
 if(!!str(c.changedFact)!==!!str(c.changedResponse))errors.push('Complete both variation fields or clear both');
 if(c.excluded===true)errors.push('Excluded from export');
 if(c.sourceDate&&!dateOnly(c.sourceDate))errors.push('Invalid source date');
 if(c.correctionResolved===true&&(!str(c.resolutionNote)||redact(c.resolutionNote).count||c.resolutionNote.length>2000))
   errors.push('Resolution note must be safe and complete');
 if(c.correctionFollowed===true&&(c.correctionResolved!==true||!str(c.resolutionNote)||redact(c.resolutionNote).count))
   errors.push(c.sourceConflict?'Resolve the declared source conflict with a reviewer note':'Resolve possible later correction with safe reviewer note');
 for(const f of fields)if(!str(c[f]))errors.push('Missing '+f);
 if(fields.some(f=>typeof c[f]!=='string'||c[f].length>limit)||typeof c.group!=='string'||!c.group.trim()||c.group.length>200)
   errors.push('Invalid field or grouping');
 if(!c.reviewOnly){
   if(!['owned','permission','synthetic'].includes(c.rights))errors.push('Confirm rights to use the example');
   if(!['verified','self-reported','synthetic'].includes(c.evidence))errors.push('Label outcome evidence');
   if(c.reviewed!==true)errors.push('Human review required');
 }
 if(privateFields.some(f=>redact(c[f]).count))errors.push('Sensitive patterns remain; redact or edit');
 return {ok:!errors.length,errors};
}
// Conflict detection is deliberately conservative: same normalized task, differing answers;
// close prompts with divergent numeric or negation signals. Not a truth adjudicator.
const taskNorm=x=>norm(x).replace(/[?!.,;:]+/g,' ').replace(/\s+/g,' ').trim();
const stop=new Set(['a','an','the','is','are','was','were','do','does','did','what','how','should','can','i','we','to','of','for','on','in','and','or','it','now','today','please']);
const taskTokens=x=>new Set(taskNorm(x).match(/[a-z0-9]+/g)?.filter(t=>!stop.has(t))||[]);
const numeric=x=>[...new Set(str(x).match(/\$?\d+(?:[.,]\d+)?\s?(?:%|dollars?|months?|years?|days?|hours?)?/gi)||[])].map(x=>x.trim().toLowerCase()).sort().join('|');
const neg=x=>/\b(?:never|not|no|don't|cannot|can't|mustn't|shouldn't)\b/i.test(str(x));
function findConflicts(cases){
 const results=cases.map(()=>({related:[],reasons:[]}));
 const byPrompt=new Map(),index=new Map(),known=[];
 const add=(a,b,reason)=>{if(a===b)return;for(const [i,j] of [[a,b],[b,a]]){const r=results[i];if(!r.related.includes(j)&&r.related.length<12)r.related.push(j);if(!r.reasons.includes(reason))r.reasons.push(reason);}};
 for(let i=0;i<cases.length;i++){const c=cases[i],p=taskNorm(c.problem),a=norm(c.answer);if(c.excluded===true||!p||!a)continue;let g=byPrompt.get(p);if(!g){g=new Map();byPrompt.set(p,g)}if(!g.has(a))g.set(a,[]);g.get(a).push(i);
 // Near-task comparison is bounded to common token buckets; only flag changes in numeric or negation signals.
 const t=taskTokens(p),candidates=new Set();if(t.size>=3)for(const k of [...t].slice(0,32)){for(const j of index.get(k)||[]){if(candidates.size>=64)break;candidates.add(j)}}
 for(const j of candidates){if(known[j].p===p)continue;const u=known[j].t,common=[...t].filter(k=>u.has(k)).length,union=t.size+u.size-common;if(common<3||common/union<0.72)continue;
 const aNum=numeric(c.answer),bNum=numeric(cases[j].answer);if(aNum&&bNum&&aNum!==bNum||neg(c.answer)!==neg(cases[j].answer))add(i,j,'Similar task with differing number or negation');
 }
 known[i]={p,t};for(const k of [...t].slice(0,32)){let arr=index.get(k)||[];if(arr.length<32){arr.push(i);index.set(k,arr)}}
 }
 // Link each member to representatives of differing answers without quadratic comparisons.
 for(const g of byPrompt.values()){if(g.size<2)continue;const observed=[...g.values()];for(let k=0;k<observed.length;k++){const other=observed[(k+1)%observed.length][0];for(const i of observed[k])add(i,other,'Same normalized task, different answers');}}
 for(let i=0;i<cases.length;i++)if(cases[i].correctionFollowed===true&&cases[i].correctionResolved!==true&&cases[i].excluded!==true)results[i].reasons.push(cases[i].sourceConflict?'Declared source conflict':'Possible later correction');
 return results;
}
function assessCases(cases){const conflicts=findConflicts(cases);return cases.map((c,i)=>{const base=validate(c),r=conflicts[i];return {...r,ok:base.ok&&r.related.length===0,errors:[...base.errors,...(r.related.length?['Potential contradiction: compare related cases, qualify distinct contexts or exclude superseded entries.']:[])]};});}
function splitCases(cases){
 let rows=[],seen=new Map(),warnings=[],assessment=assessCases(cases),parent=new Map();
 function root(g){if(!parent.has(g))parent.set(g,g);let x=g;while(parent.get(x)!==x)x=parent.get(x);while(parent.get(g)!==g){let n=parent.get(g);parent.set(g,x);g=n;}return x}
 function union(a,b){const ra=root(a),rb=root(b);if(ra!==rb){const [low,high]=[ra,rb].sort();parent.set(high,low)}}
 // Link exact duplicates across eligible groups before removing repeated rows.
 for(let i=0;i<cases.length;i++){const c=cases[i];if(!assessment[i].ok)continue;root(c.group);let key=norm(c.problem)+'\u0000'+norm(c.answer);if(seen.has(key)){union(c.group,seen.get(key).group);continue;}seen.set(key,c);rows.push(c);}
 let groups=[...new Set(rows.map(c=>root(c.group)))].sort();let hold=groups.length>1?new Set(groups.slice(-Math.max(1,Math.round(groups.length*.2)))):new Set();
 if(groups.length<2)warnings.push('At least two independent source groups are required for a holdout.');if(groups.length<5)warnings.push('Small holdout: not reliable evidence of generalization.');
 if(rows.some(c=>root(c.group)!==c.group))warnings.push('Source groups linked by exact duplicates were kept together.');
 if(assessment.some(r=>r.related.length))warnings.push('Potential contradictions held out of training and evaluation.');
 return {train:rows.filter(c=>!hold.has(root(c.group))),eval:rows.filter(c=>hold.has(root(c.group))),warnings};
}
function exportDataset(cases){let assessment=assessCases(cases),safe=cases.filter((c,i)=>assessment[i].ok),s=splitCases(cases);const toLine=c=>JSON.stringify({messages:[{role:'user',content:str(c.problem)},{role:'assistant',content:str(c.answer)}]});const toJSONL=rows=>rows.map(toLine).join('\n')+(rows.length?'\n':'');let train=s.train.length,ev=s.eval.length;const details=(rows,split)=>rows.map(c=>({split,group:str(c.group),workflow:str(c.workflow),rationale:str(c.rationale),outcome:str(c.outcome),evidence:c.evidence,rights:c.rights,...context(c),...(dateOnly(c.sourceDate)?{sourceDate:dateOnly(c.sourceDate)}:{}),...(c.correctionResolved===true?{correctionResolution:str(c.resolutionNote)}:{})}));return {train:toJSONL(s.train),eval:toJSONL(s.eval),summary:{schema:'expert-dataset-kit/1',exported:train+ev,train,eval:ev,held:cases.length-safe.length,conflictsHeld:assessment.filter((r,i)=>cases[i].excluded!==true&&(r.related.length||r.reasons.length)&&!r.ok).length,excluded:cases.filter(c=>c.excluded===true).length,duplicates:safe.length-train-ev,warnings:s.warnings,provenance:[...details(s.train,'train'),...details(s.eval,'eval')]}};}
// Transparent, non-authoritative discovery. Scores are a triage heuristic, not value or correctness.
function analyzeCase(c={}){
 const text=[c.problem,c.answer,c.rationale,c.outcome].map(str).join(' ');
 let score=0,signals=[],questions=[];
 const addSignal=(name,points)=>{signals.push(name);score+=points};
 const ask=(field,question)=>questions.push({field,question});
 if(c.correctionFollowed===true)addSignal('Correction followed',28);
 if(correction.test(text))addSignal('Correction',18);
 if(/\b(?:if|unless|until|only when|before|must|never|otherwise|escalate|verify|confirm)\b/i.test(text))addSignal('Decision rule',20);
 if(/\b(?:instead|trade.?off|versus|rather than|alternative|choose|prioriti[sz]e|because|risk|cost|budget)\b/i.test(text))addSignal('Trade-off',14);
 if(/(?:\$\s?\d|\d+\s?(?:%|days?|hours?|minutes?|visits?|sales|bookings|dollars?|weeks?)\b)/i.test(text))addSignal('Measurable outcome',16);
 if(/\b(?:verified|confirmed|rejected|failed|succeeded|saved|reduced|increased|completed|result|outcome|receipt|reconciled)\b/i.test(str(c.outcome)||text))addSignal('Outcome signal',12);
 if(/\b(?:steps?|workflow|checklist|repeat|procedure|when|whenever|every)\b/i.test(text))addSignal('Reusable workflow',10);
 if(!str(c.problem))ask('problem','What specific situation triggered the decision? What was known at the time?');
 if(!str(c.answer))ask('answer','What exactly should someone do next, in order?');
 if(c.sourceConflict)ask('answer','The source flagged competing guidance. Which scope, date and authority apply?');
 else if(c.correctionFollowed===true)ask('answer','A later user message contains a possible correction. Was this answer wrong? Replace it with the expert-approved action or remove this case.');
 if(!str(c.rationale))ask('rationale',signals.includes('Correction')?'What was wrong with the original action, and what rule prevents that mistake next time?':signals.includes('Trade-off')?'What alternatives did you consider, and why did this choice win?':'What decision rule or condition made this action appropriate? When would you choose differently?');
 if(!str(c.outcome))ask('outcome',signals.includes('Measurable outcome')?'What was measured before and after? Include units, timeframe, and verified result or state unknown.':'What actually happened after the decision? If not observed, record that explicitly.');
 if(!c.reviewOnly&&!['verified','self-reported','synthetic'].includes(c.evidence))ask('evidence','How do you know the result? Independently checked, your own report, or fictional exercise?');
 if(!c.reviewOnly&&!['owned','permission','synthetic'].includes(c.rights))ask('rights','Do you own this material and have permission for this use, including any third-party contributions?');
 if(privateFields.some(f=>redact(c[f]).count))ask('privacy','Common sensitive patterns found. Remove them and manually review context, names and confidential details.');
 if(!c.reviewOnly&&c.reviewed!==true)ask('reviewed','Review the entire case, evidence and rights before approval. Discovery cannot approve it.');
 return {score:Math.min(100,score),signals,questions};
}
function rankCases(cases){return cases.map((c,index)=>({index,...analyzeCase(c)})).sort((a,b)=>b.score-a.score||a.index-b.index);}
const moduleFields=['title','skill','instructions','prerequisites','evaluation'];
function exportModule(cases,meta={}){
 if(meta.reviewed!==true)throw Error('Review and approve the module instructions.');
 if(moduleFields.some(f=>!str(meta[f])||redact(meta[f]).count||typeof meta[f]!=='string'||meta[f].length>limit))throw Error('Complete all module fields and remove detected sensitive patterns.');
 const x=exportDataset(cases);
 if(!x.summary.exported)throw Error('Approve at least one valid case first.');
 const lines=t=>t.trim()?t.trim().split('\n').map(JSON.parse):[];
 const metadata=Object.fromEntries(moduleFields.map(f=>[f,str(meta[f])]));
 return {schema:'expert-dataset-kit/module/1',metadata,license_status:'not_granted',train:lines(x.train),eval:lines(x.eval),report:x.summary,notes:['Model-agnostic data package, not executable training code. Review compatibility, usage rights and independent holdout before training.','This export grants no license or marketplace authorization.']};
}
// Stable matching token, NOT a cryptographic identity or security control.
function caseKey(c){const data=JSON.stringify(['problem','answer','rationale','outcome'].map(f=>str(c[f])));let h=2166136261;for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0')+'-'+data.length;}
function importSuggestions(text){
 if(typeof text!=='string'||text.length>200000)throw Error('Suggestion file too large.');
 let j;try{j=JSON.parse(text)}catch{throw Error('Invalid suggestion JSON.')}
 if(j?.schema!=='expert-dataset-kit/semantic-suggestions/1'||!Array.isArray(j.suggestions)||j.suggestions.length<1||j.suggestions.length>8)throw Error('Unsupported suggestion file.');
 const seen=new Set();
 return j.suggestions.map(r=>{
   if(!r||!/^([a-f0-9]{8})-\d+$/.test(r.key)||seen.has(r.key)||!Number.isInteger(r.priority)||r.priority<0||r.priority>100||typeof r.reason!=='string'||!r.reason.trim()||r.reason.length>500||!Array.isArray(r.questions)||r.questions.length<1||r.questions.length>2||r.questions.some(q=>typeof q!=='string'||!q.trim()||q.length>500))throw Error('Malformed or duplicate suggestion.');
   seen.add(r.key);
   return {key:r.key,priority:r.priority,reason:redact(r.reason).text,questions:r.questions.map(q=>redact(q).text)};
 });
}
function exportReviewCase(c){if(c?.reviewOnly)throw Error('Review-only case cannot leave this session.');if(!c||!str(c.problem)||!str(c.answer))throw Error('Select a case with a problem and answer.');
 const result=Object.fromEntries(['problem','answer','rationale','outcome'].map(f=>[f,str(c[f])]));
 if(Object.values(result).some(x=>redact(x).count))throw Error('Detected sensitive patterns remain. Redact and manually review first.');
 return {group:'review-only',workflow:'Selected review case',...result};}
return {decisionFields,newDraft,redact,importRecords,validate,splitCases,exportDataset,analyzeCase,rankCases,exportModule,caseKey,importSuggestions,exportReviewCase,findConflicts,assessCases};
});

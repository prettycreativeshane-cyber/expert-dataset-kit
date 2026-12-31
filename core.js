/* Local-only data processing; no network, dependencies, storage or DOM. */
(function(root,factory){const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.ExpertKit=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const fields=['workflow','problem','answer','rationale','outcome'];
const limit=20000;
const str=x=>typeof x==='string'?x.trim().slice(0,limit):'';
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
function newDraft(record={},group='manual-1'){return {group:str(group)||'manual-1',workflow:str(record.workflow)||'Uncategorized',problem:str(record.problem),answer:str(record.answer),rationale:str(record.rationale),outcome:str(record.outcome),evidence:'unverified',rights:'unknown',reviewed:false};}
function isVisible(m){return m&&['user','assistant'].includes(m.author?.role)&&!m.metadata?.is_visually_hidden_from_conversation&&(!m.recipient||m.recipient==='all')&&(!m.channel||m.channel==='final')&&m.content?.content_type!=='thoughts'&&m.content?.content_type!=='reasoning_recap';}
function activeBranch(c,group){if(!c.mapping||!c.current_node)return [];let seen=new Set(),arr=[],id=c.current_node;while(id&&c.mapping[id]&&!seen.has(id)&&seen.size<100000){seen.add(id);const n=c.mapping[id];if(isVisible(n.message)){let content=n.message.content;let txt=Array.isArray(content?.parts)?content.parts.filter(p=>typeof p==='string').join('\n'):'';if(str(txt))arr.push({role:n.message.author.role,text:str(txt)});}id=n.parent;}if(id)throw Error('Incomplete or cyclic conversation branch');arr.reverse();return pairs(arr,group);}
const correction=/\b(?:actually|correction|incorrect|wrong|not (?:right|correct)|instead|should have|don't|do not|never|please fix|you missed)\b/i;
function pairs(messages,group){let out=[],prompt='';for(const m of messages){if(m.role==='user'){if(out.length&&correction.test(m.text))out[out.length-1].correctionFollowed=true;prompt=m.text;}else if(m.role==='assistant'&&prompt&&m.text){out.push(newDraft({problem:prompt,answer:m.text},group));prompt='';}}return out;}
function importRecords(text){if(typeof text!=='string'||text.length>30_000_000)throw Error('Select text/JSON under 30 MB');let parsed;try{parsed=JSON.parse(text);}catch{try{parsed=text.split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));}catch{throw Error('Invalid JSON or JSONL');}}let list=Array.isArray(parsed)?parsed:[parsed];let rows=[];for(let i=0;i<list.length;i++){let c=list[i];if(!c||typeof c!=='object')throw Error('Unsupported record');let group='source-'+(i+1);if(c.mapping&&c.current_node){rows.push(...activeBranch(c,group));}else if(Array.isArray(c.messages)){let m=c.messages.filter(v=>v&&['user','assistant'].includes(v.role)&&typeof v.content==='string'&&(!v.channel||v.channel==='final')).map(v=>({role:v.role,text:str(v.content)}));rows.push(...pairs(m,group));}else if(typeof c.problem==='string'&&typeof c.answer==='string'){rows.push(newDraft(c,str(c.group)||group));}else throw Error('Unsupported record; use a ChatGPT export, messages array or documented case format');if(rows.length>10000)throw Error('Too many examples; split input into batches');}if(!rows.length)throw Error('No visible user/assistant text pairs');return rows;}
function validate(c){let errors=[];for(const f of fields)if(!str(c[f]))errors.push('Missing '+f);if(fields.some(f=>typeof c[f]!=='string'||c[f].length>limit)||typeof c.group!=='string'||!c.group.trim()||c.group.length>200)errors.push('Invalid field or grouping');if(!['owned','permission','synthetic'].includes(c.rights))errors.push('Confirm rights to use the example');if(!['verified','self-reported','synthetic'].includes(c.evidence))errors.push('Label outcome evidence');if(c.reviewed!==true)errors.push('Human review required');if([...fields,'group'].some(f=>redact(c[f]).count))errors.push('Sensitive patterns remain; redact or edit');return {ok:!errors.length,errors};}
function splitCases(cases){let rows=[],seen=new Set(),warnings=[];for(const c of cases){if(!validate(c).ok)continue;let key=norm(c.problem)+'\u0000'+norm(c.answer);if(seen.has(key))continue;seen.add(key);rows.push(c);}let groups=[...new Set(rows.map(c=>c.group))].sort();let hold=groups.length>1?new Set(groups.slice(-Math.max(1,Math.round(groups.length*.2)))):new Set();if(groups.length<2)warnings.push('At least two independent source groups are required for a holdout.');if(groups.length<5)warnings.push('Small holdout: not reliable evidence of generalization.');return {train:rows.filter(c=>!hold.has(c.group)),eval:rows.filter(c=>hold.has(c.group)),warnings};}
function exportDataset(cases){let safe=cases.filter(c=>validate(c).ok),s=splitCases(safe);const toLine=c=>JSON.stringify({messages:[{role:'user',content:str(c.problem)},{role:'assistant',content:str(c.answer)}]});const toJSONL=rows=>rows.map(toLine).join('\n')+(rows.length?'\n':'');let train=s.train.length,ev=s.eval.length;const details=(rows,split)=>rows.map(c=>({split,group:str(c.group),workflow:str(c.workflow),rationale:str(c.rationale),outcome:str(c.outcome),evidence:c.evidence,rights:c.rights}));return {train:toJSONL(s.train),eval:toJSONL(s.eval),summary:{schema:'expert-dataset-kit/1',exported:train+ev,train,eval:ev,held:cases.length-safe.length,duplicates:safe.length-train-ev,warnings:s.warnings,provenance:[...details(s.train,'train'),...details(s.eval,'eval')]}};}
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
 if(c.correctionFollowed===true)ask('answer','A later user message contains a possible correction. Was this answer wrong? Replace it with the expert-approved action or remove this case.');
 if(!str(c.rationale))ask('rationale',signals.includes('Correction')?'What was wrong with the original action, and what rule prevents that mistake next time?':signals.includes('Trade-off')?'What alternatives did you consider, and why did this choice win?':'What decision rule or condition made this action appropriate? When would you choose differently?');
 if(!str(c.outcome))ask('outcome',signals.includes('Measurable outcome')?'What was measured before and after? Include units, timeframe, and verified result or state unknown.':'What actually happened after the decision? If not observed, record that explicitly.');
 if(!['verified','self-reported','synthetic'].includes(c.evidence))ask('evidence','How do you know the result? Independently checked, your own report, or fictional exercise?');
 if(!['owned','permission','synthetic'].includes(c.rights))ask('rights','Do you own this material and have permission for this use, including any third-party contributions?');
 if([...fields,'group'].some(f=>redact(c[f]).count))ask('privacy','Common sensitive patterns found. Remove them and manually review context, names and confidential details.');
 if(c.reviewed!==true)ask('reviewed','Review the entire case, evidence and rights before approval. Discovery cannot approve it.');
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
function exportReviewCase(c){if(!c||!str(c.problem)||!str(c.answer))throw Error('Select a case with a problem and answer.');
 const result=Object.fromEntries(['problem','answer','rationale','outcome'].map(f=>[f,str(c[f])]));
 if(Object.values(result).some(x=>redact(x).count))throw Error('Detected sensitive patterns remain. Redact and manually review first.');
 return {group:'review-only',workflow:'Selected review case',...result};}
return {newDraft,redact,importRecords,validate,splitCases,exportDataset,analyzeCase,rankCases,exportModule,caseKey,importSuggestions,exportReviewCase};
});

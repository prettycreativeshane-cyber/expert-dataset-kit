const test=require('node:test');
const assert=require('node:assert/strict');
let K; try{K=require('../core.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND') throw e; K={}}
const call=(name,...args)=>{assert.equal(typeof K[name],'function',name+' not implemented');return K[name](...args)}
function example(group='workflow-a',prompt='How should we route an inquiry?',answer='Use the approved checklist and confirm the handoff.'){return {group,workflow:'Intake',problem:prompt,answer,rationale:'Check existing ownership first.',outcome:'Owner acknowledged receipt.',evidence:'verified',rights:'owned',reviewed:true}}
test('ChatGPT branch imports visible user and assistant text only, never system/tools or sibling branch',()=>{
 const c={id:'c1',current_node:'a',mapping:{root:{parent:null,message:{author:{role:'system'},content:{parts:['secret system']}}},u:{parent:'root',message:{author:{role:'user'},content:{parts:['How do I schedule?']}}},t:{parent:'u',message:{author:{role:'tool'},content:{parts:['secret tool']}}},a:{parent:'t',message:{author:{role:'assistant'},content:{parts:['Check availability.']}}},sibling:{parent:'u',message:{author:{role:'assistant'},content:{parts:['wrong branch']}}}}};
 const records=call('importRecords',JSON.stringify([c]));assert.equal(records.length,1);assert.equal(records[0].problem,'How do I schedule?');assert.equal(records[0].answer,'Check availability.');assert.equal(records[0].reviewed,false);assert.equal(records[0].rights,'unknown');assert.ok(!JSON.stringify(records).includes('secret'));
});
test('untrusted imports cannot self-approve or declare rights',()=>{const [r]=call('importRecords',JSON.stringify(example()));assert.equal(r.reviewed,false);assert.equal(r.rights,'unknown');assert.equal(r.evidence,'unverified');});
test('redaction catches common private data',()=>{const x=call('redact','Contact jane@example.test or 212-555-0198; token=abc123SECRETvalue; card 4111 1111 1111 1111');assert.ok(x.count>=4);assert.ok(!x.text.includes('jane@'));assert.ok(!x.text.includes('abc123SECRET'));assert.ok(!x.text.includes('4111'));});
test('reject unreviewed unknown-rights and unverified outcome',()=>{let a=example();assert.equal(call('validate',a).ok,true);for(const o of [{reviewed:false},{rights:'unknown'},{evidence:'unverified'},{outcome:''}]) assert.equal(call('validate',{...a,...o}).ok,false)});
test('even approved cases with common identifiers fail export validation',()=>{assert.equal(call('validate',{...example(),answer:'send it to person@example.test'}).ok,false)});
test('group split keeps same group together and exact duplicates only once',()=>{let a=example('one'),b=example('one','Question two','Answer two'),c=example('two','Question three','Answer three');let r=call('splitCases',[a,b,c,{...a,group:'other'}]);let groups=[r.train,r.eval].map(rows=>new Set(rows.map(x=>x.group)));assert.equal(r.train.length+r.eval.length,3);assert.ok(r.train.length&&r.eval.length);assert.ok(![...groups[0]].some(g=>groups[1].has(g)));});
test('one source group cannot manufacture a holdout',()=>{const r=call('splitCases',[example()]);assert.equal(r.eval.length,0);assert.ok(r.warnings.length)});
test('export uses only reviewed safe content, held cases excluded',()=>{const r=call('exportDataset',[example(),{...example('two','Other task','Secret person@example.test'),reviewed:false}]);assert.equal(r.summary.exported,1);assert.equal(r.summary.held,1);assert.ok(!JSON.stringify(r).includes('person@example.test'));let line=JSON.parse(r.train.trim());assert.equal(line.messages[0].role,'user');assert.equal(line.messages[1].role,'assistant');assert.ok(!('source_path' in line));});
test('unsupported or malformed input fails safely',()=>{assert.throws(()=>call('importRecords','garbage'));assert.throws(()=>call('importRecords','{"role":"system","content":"x"}'));});
test('discovery prioritizes explicit corrections, tradeoffs and outcome signals without asserting truth',()=>{
 const generic=K.newDraft({problem:'Hello',answer:'Hi!'});
 const decision=K.newDraft({problem:'Correction: never send until consent is confirmed. What should we do?',answer:'Instead, verify permission before sending. If missing, hold the message.'});
 const a=call('analyzeCase',generic),b=call('analyzeCase',decision);
 assert.ok(b.score>a.score);assert.ok(b.signals.includes('Correction'));assert.ok(b.signals.includes('Decision rule'));
 assert.ok(b.questions.some(q=>q.field==='rationale'));assert.ok(b.questions.some(q=>q.field==='outcome'));
 assert.equal(decision.reviewed,false);assert.equal(decision.evidence,'unverified');
});
test('discovery asks about measurements, alternative choices, rights and privacy independently',()=>{
 let r=K.newDraft({problem:'We spent $300; should we pause the campaign?',answer:'Compare paid sales before and after, rather than clicks.',outcome:'Six visits were recorded.'});
 let a=call('analyzeCase',r);assert.ok(a.signals.includes('Measurable outcome'));assert.ok(a.questions.some(q=>q.field==='evidence'));assert.ok(a.questions.some(q=>q.field==='rights'));assert.ok(a.questions.some(q=>q.field==='rationale'));
 assert.ok(call('analyzeCase',{...r,answer:'Email person@example.test'}).questions.some(q=>q.field==='privacy'));
});
test('review ranking never bypasses validation and is stable on ties',()=>{
 let a=K.newDraft({problem:'hello',answer:'hi'}),b=K.newDraft({problem:'Never promise a booking before verifying available times.',answer:'If no slot then escalate.'});
 const ranked=call('rankCases',[a,b,a]);assert.deepEqual(ranked.map(x=>x.index),[1,0,2]);assert.equal(call('exportDataset',[a,b]).summary.exported,0);
});
test('next visible correction flags earlier draft; it is not treated as verified answer',()=>{
 const rows=call('importRecords',JSON.stringify({messages:[{role:'user',content:'How do I book?'},{role:'assistant',content:'Promise the time.'},{role:'user',content:'Actually, never promise until calendar confirmed.'},{role:'assistant',content:'Check actual availability first.'}]}));
 assert.equal(rows.length,2);assert.ok(call('analyzeCase',rows[0]).signals.includes('Correction followed'));assert.ok(rows.every(r=>!r.reviewed&&r.rights==='unknown'));
 assert.equal(rows[0].answer,'Promise the time.');
});
test('expertise module packages approved examples with written instructions and evaluation criteria',()=>{
 const meta={title:'Fictional intake skill',skill:'Route appointment requests',instructions:'Verify the calendar before promising availability.',prerequisites:'A calendar read tool; human escalation.',evaluation:'No unsupported booking commitments.',reviewed:true};
 const r=call('exportModule',[example('a'),example('b','Other task','Use the approved process.'),{...example('c','Held case','Not approved'),reviewed:false}],meta);
 assert.equal(r.schema,'expert-dataset-kit/module/1');assert.equal(r.metadata.instructions,meta.instructions);assert.equal(r.train.length+r.eval.length,2);assert.equal(r.report.held,1);assert.ok(!JSON.stringify(r).includes('Held case'));assert.equal(r.license_status,'not_granted');
});
test('module instructions require human review, all fields and no detected secrets',()=>{
 let meta={title:'Skill',skill:'Task',instructions:'Follow the approved process.',prerequisites:'None',evaluation:'Human verifies',reviewed:true};
 assert.throws(()=>call('exportModule',[example()],{...meta,reviewed:false}));
 assert.throws(()=>call('exportModule',[example()],{...meta,instructions:'Contact person@example.test'}));
 assert.throws(()=>call('exportModule',[example()],{...meta,evaluation:''}));
 assert.throws(()=>call('exportModule',[{...example(),reviewed:false}],meta));
});

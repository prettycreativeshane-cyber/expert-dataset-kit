const test=require('node:test'),assert=require('node:assert/strict'),K=require('../core.js');
let seq=0;function c(problem,answer,extra={}){return {...K.newDraft({problem,answer,workflow:'Operations',rationale:'Expert confirmed the scope.',outcome:'Reviewer-reported.'},'source-'+(++seq)),rights:'owned',evidence:'self-reported',reviewed:true,...extra}}
test('different answers to the same normalized task hold both, including an unreviewed contradictory draft',()=>{
 const a=c('What is the current membership price?','$9.99 per year.'),b=c('what is the current membership price!','$9.99 per month.',{reviewed:false});
 const found=K.findConflicts([a,b]);assert.equal(found[0].related.length,1);assert.equal(found[1].related.length,1);
 const out=K.exportDataset([a,b]);assert.equal(out.summary.exported,0);assert.equal(out.summary.conflictsHeld,2);
});
test('same answer is not a contradiction; explicitly excluded older case stays out of all exports',()=>{
 const a=c('What is the membership price?','Annual $10.'),b=c('What is the membership price?','Annual $10.'),old=c('What is the membership price?','Monthly $10.',{excluded:true,reviewed:false});
 const out=K.exportDataset([a,b,old]);assert.equal(out.summary.exported,1);assert.equal(out.summary.excluded,1);assert.equal(out.summary.duplicates,1);assert.ok(!JSON.stringify(out).includes('Monthly'));
});
test('source-specific context can make different prices legitimate',()=>{
 const a=c('What is the residential annual membership price?','Annual $10.'),b=c('What is the enterprise monthly membership price?','Monthly $200.');
 assert.equal(K.exportDataset([a,b]).summary.exported,2);
});
test('similar questions with divergent amounts are flagged conservatively',()=>{
 const a=c('What is the standard monthly membership price now?','Charge $10.'),b=c('What is the standard monthly membership price today?','Charge $20.');
 assert.equal(K.findConflicts([a,b])[0].related.length,1);
});
test('a possible later correction holds earlier draft until deliberate resolution',()=>{
 const [a,b]=K.importRecords(JSON.stringify({messages:[{role:'user',content:'Can we promise a time?'},{role:'assistant',content:'Yes.'},{role:'user',content:'Correction: never promise before checking the calendar.'},{role:'assistant',content:'Verify availability first.'}]}));
 Object.assign(a,{rationale:'Checked',outcome:'No outcome yet',rights:'owned',evidence:'self-reported',reviewed:true});
 assert.equal(K.validate(a).ok,false);assert.match(a.correctionText,/never promise/);assert.equal(K.exportDataset([a,b]).summary.exported,0);
 Object.assign(a,{answer:'Check availability before promising.',correctionResolved:true,resolutionNote:'Reviewer checked the updated rule.',reviewed:true});
 assert.equal(K.validate(a).ok,true);
});
test('import cannot manufacture supersession or review approval',()=>{
 const [r]=K.importRecords(JSON.stringify(c('Task','Answer',{excluded:true,correctionResolved:true,resolutionNote:'made up'})));
 assert.notEqual(r.excluded,true);assert.notEqual(r.correctionResolved,true);assert.equal(r.reviewed,false);
});
test('module cannot bypass conflict holds',()=>{
 const m={title:'Skill',skill:'Test',instructions:'Review first.',prerequisites:'None',evaluation:'Compare',reviewed:true};
 assert.throws(()=>K.exportModule([c('Same task','Yes'),c('Same task','No')],m));
});
test('visible source dates are preserved without treating later timestamps as a winner',()=>{
 const [a,b]=K.importRecords(JSON.stringify([{group:'old',workflow:'Policy',problem:'What is the billing rule?',answer:'Monthly',sourceDate:'2025-01-01'},{group:'new',workflow:'Policy',problem:'What is the billing rule?',answer:'Annual',sourceDate:'2026-01-01'}]));
 assert.equal(a.sourceDate,'2025-01-01');assert.equal(b.sourceDate,'2026-01-01');assert.equal(K.findConflicts([a,b])[0].related.length,1);
 assert.equal(K.exportDataset([a,b]).summary.exported,0);
});
test('duplicate source groups bridged by an exact shared pair never leak related cases across splits',()=>{
 const a=c('Shared task','Shared response',{group:'source-a'}),b=c('Shared task','Shared response',{group:'source-z'}),aa=c('Independent A','A answer',{group:'source-a'}),bb=c('Independent B','B answer',{group:'source-z'}),cc=c('Independent C','C answer',{group:'source-c'});
 const r=K.splitCases([a,b,aa,bb,cc]);assert.ok(r.train.length&&r.eval.length);
 const side=rows=>rows.map(x=>x.group);assert.ok(side(r.train).includes('source-a')===side(r.train).includes('source-z'));
});

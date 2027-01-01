const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../core.js');
const fixture = require('../examples/review-only.json');
const ready = { reviewed:true, rights:'synthetic', evidence:'synthetic' };
const normal = () => ({ ...K.newDraft(fixture.case), ...ready });

test('review-only envelope preserves context but grants no authority', () => {
  const [row] = K.importRecords(JSON.stringify({
    ...fixture, case:{...fixture.case, ...ready, correctionResolved:true, excluded:true}
  }));
  assert.equal(row.reviewOnly,true);
  assert.equal(row.reviewed,false);
  assert.equal(row.rights,'unknown');
  assert.equal(row.evidence,'unverified');
  assert.equal(row.stopWhen, fixture.case.stopWhen);
  assert.equal(row.unknowns,fixture.case.unknowns);
  assert.ok(!row.correctionResolved && !row.excluded);
  assert.ok(K.findConflicts([row])[0].reasons.length);
  Object.assign(row,ready,{correctionResolved:true,resolutionNote:'Reviewed in the workshop.'});
  assert.equal(K.validate(row).ok,false);
  const result=K.exportDataset([row]);
  assert.equal(result.summary.exported,0);
  assert.equal(result.summary.held,1);
  assert.equal(result.summary.provenance.length,0);
  assert.throws(()=>K.exportReviewCase(row),/review.only/i);
  assert.throws(()=>K.exportModule([row],{...ready,title:'Test',skill:'Review',instructions:'Check',prerequisites:'None',evaluation:'Compare'}));
});

test('review restrictions also cover plain imports and message pairs', () => {
  const rows=K.importRecords(JSON.stringify([
    {...fixture.case,reviewOnly:true},
    {reviewOnly:true,messages:[{role:'user',content:'Task'},{role:'assistant',content:'Answer'}]}
  ]));
  assert.equal(rows.length,2);
  assert.ok(rows.every(r=>r.reviewOnly===true));
  assert.equal(K.exportDataset(rows.map(r=>({...r,...ready}))).summary.exported,0);
});

test('unsupported envelopes and malformed context fail closed',()=>{
  for(const obj of [
    {...fixture,schema:'expert-dataset-kit/review/99',...fixture.case},
    {...fixture,case:null},
    {...fixture.case,reviewOnly:'true'},
    {...fixture.case,verifyWith:{}},
    {...fixture.case,stopWhen:'a'.repeat(20001)}
  ]) assert.throws(()=>K.importRecords(JSON.stringify(obj)));
});

test('optional decision fields are report-only, privacy checked and paired',()=>{
  const row=normal();
  const report=K.exportDataset([row]);
  assert.equal(report.summary.exported,1);
  assert.equal(report.summary.provenance[0].verifyWith,fixture.case.verifyWith);
  assert.equal(report.summary.provenance[0].changedFact,fixture.case.changedFact);
  assert.ok(!report.train.includes(fixture.case.verifyWith));
  assert.equal(JSON.parse(report.train).messages.length,2);
  assert.equal(K.validate({...row,changedFact:''}).ok,false);
  assert.equal(K.validate({...row,changedResponse:''}).ok,false);
  for(const field of K.decisionFields){
    const sensitive={...row,[field]:'Contact reviewer@example.invalid'};
    assert.equal(K.exportDataset([sensitive]).summary.exported,0);
    assert.ok(K.analyzeCase(sensitive).questions.some(q=>q.field==='privacy'));
  }
});

test('importing a declared conflict cannot silently resolve it',()=>{
  const [draft]=K.importRecords(JSON.stringify({...fixture.case,sourceConflict:'Two policies disagree.',correctionResolved:true}));
  Object.assign(draft,ready);
  assert.equal(K.validate(draft).ok,false);
  assert.equal(draft.correctionText,'Two policies disagree.');
  Object.assign(draft,{correctionResolved:true,resolutionNote:'Verified the scope of both versions.'});
  assert.equal(K.validate(draft).ok,true);
});

test('review-only and ordinary records can coexist in a JSONL file',()=>{
  const [locked,other]=K.importRecords([fixture,{problem:'Which paper?',answer:'Use the approved stock.',rationale:'Matches the proof.',outcome:'Fictional.'}].map(x=>JSON.stringify(x)).join('\n'));
  Object.assign(other,ready);
  const out=K.exportDataset([locked,other]);
  assert.equal(out.summary.exported,1);
  assert.equal(out.summary.held,1);
  assert.ok(!JSON.stringify(out).includes(fixture.case.problem));
});

test('the local-model companion refuses a restricted case before invoking a runner',()=>{
  const {review}=require('../scripts/review-local.cjs');
  const rows=K.importRecords(JSON.stringify(fixture));
  let invoked=false;
  assert.throws(()=>review(rows,'unused',()=>{invoked=true}),/review-only/i);
  assert.equal(invoked,false);
});

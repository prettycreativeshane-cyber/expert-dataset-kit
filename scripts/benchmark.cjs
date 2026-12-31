'use strict';
const fs=require('node:fs'),K=require('../core.js');
const cases=K.importRecords(fs.readFileSync(require('node:path').join(__dirname,'../examples/semantic-benchmark.json'),'utf8'));
const high=new Set(cases.slice(0,4).map(K.caseKey));
function score(ranked){let top=ranked.slice(0,4);return {precisionAt4:top.filter(x=>high.has(x)).length/4,ranking:ranked.map(x=>cases.findIndex(c=>K.caseKey(c)===x)+1)};}
const baseline=score(K.rankCases(cases).map(r=>K.caseKey(cases[r.index])));
const file=process.argv[2];
if(!file){console.log(JSON.stringify({fixture:'8 synthetic cases; 4 decision-rich and 4 low-value/keyword decoys',baseline,model:'not run'},null,2));}
else{const rows=K.importSuggestions(fs.readFileSync(file,'utf8')),keys=new Set(cases.map(K.caseKey));if(rows.length!==cases.length||rows.some(r=>!keys.has(r.key)))throw Error('Suggestions must match all eight benchmark cases.');console.log(JSON.stringify({baseline,model:score(rows.sort((a,b)=>b.priority-a.priority).map(r=>r.key)),caveat:'Synthetic smoke benchmark only; not generalization evidence.'},null,2));}

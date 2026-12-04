const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'creator-hub.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
for (const scenario of ['success','throw','retain','verify-fails','cancel']) {
  test('QA-002: '+scenario, () => {
    let stored = '{}', resets = 0, reads = 0;
    const status = {}, clear = {}, form = {elements:[], reset(){resets++}};
    const nodes = {'#planner':form,'#status':status,'#clear':clear,'#save':{},'#export':{},'#print':{}};
    vm.runInNewContext(script, {
      document:{querySelector:s=>nodes[s]}, location:{pathname:'/creator-hub.html'},
      confirm:()=>scenario!=='cancel',
      localStorage:{
        getItem(){if(++reads>1 && scenario==='verify-fails') throw Error('read denied');return stored;},
        removeItem(){if(scenario==='throw') throw Error('write denied');if(scenario!=='retain') stored=null;}
      }
    });
    clear.onclick();
    assert.equal(resets,scenario==='success'?1:0);
    if(scenario==='success'){assert.equal(stored,null);assert.equal(status.textContent,'Saved notes deleted from this device.');}
    else if(scenario==='cancel'){assert.equal(stored,'{}');assert.equal(status.textContent,undefined);}
    else assert.match(status.textContent,/Deletion could not be verified/);
  });
}

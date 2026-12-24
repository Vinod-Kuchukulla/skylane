import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { server } from '../server.js';

test('server delivers the app and restricts access to static resources',async t=>{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port;
  for(const path of ['/','/index.html?demo=1','/js/app.js','/js/flights.js','/js/storage.js',
    '/data/schedule.js','/css/styles.css',...['sky','goa','jaipur','kochi','mumbai'].map(n=>'/assets/'+n+'.webp')]){
    const res=await fetch(root+path);
    assert.equal(res.status,200,path);
    assert.ok((await res.arrayBuffer()).byteLength>0);
  }
  for(const path of ['/server.js','/package.json','/missing','/tests/server.test.js']){
    assert.equal((await fetch(root+path)).status,404);
  }
  assert.equal((await fetch(root,{method:'POST'})).status,405);
  assert.equal((await fetch(root,{method:'HEAD'})).status,200);
});

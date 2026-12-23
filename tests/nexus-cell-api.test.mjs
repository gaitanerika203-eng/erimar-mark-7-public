import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/index.mjs';

function response(){
  return {
    statusCode:200,headers:{},body:null,
    setHeader(name,value){this.headers[name.toLowerCase()]=value;},
    status(code){this.statusCode=code;return this;},
    json(value){this.body=value;return this;}
  };
}

test('NEXUS CELL status is explicit and defaults to local fallback',()=>{
  const res=response();
  handler({method:'GET',url:'/api/nexus-cell/status'},res);
  assert.equal(res.statusCode,200);
  assert.equal(res.body.remote_ai_enabled,false);
  assert.equal(res.body.mode,'local-bots-fallback');
});

test('NEXUS CELL decision endpoint fails closed until Driver is configured',()=>{
  const res=response();
  handler({method:'POST',url:'/api/nexus-cell/decision',body:{schema:'erimar.nexus-cell.decision.v1'}},res);
  assert.equal(res.statusCode,503);
  assert.equal(res.body.error,'driver_bridge_not_configured');
});

test('NEXUS CELL decision endpoint does not accept GET',()=>{
  const res=response();
  handler({method:'GET',url:'/api/nexus-cell/decision'},res);
  assert.equal(res.statusCode,404);
});

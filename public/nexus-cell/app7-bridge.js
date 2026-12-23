/* ERIMAR APP 7 ↔ NEXUS CELL AI bridge.
 * Local game physics and bot controller remain authoritative.
 * Remote AI may only provide a bounded steering target; local AI is the fallback.
 */
(() => {
  'use strict';
  const A = globalThis.Arena;
  if (!A || typeof A.botTarget !== 'function') return;
  const localBotTarget = A.botTarget;
  const remoteTargets = new Map();
  let lastState = null, inFlight = false, lastRequest = 0, mode = 'local-fallback';
  const INTERVAL = 1600, TTL = 2600;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const finite = Number.isFinite;

  function publish() {
    const detail = { mode, remoteReady: mode === 'remote-ai', fallback: mode !== 'remote-ai' };
    dispatchEvent(new CustomEvent('nexus-cell-ai-status', { detail }));
    if (parent !== window) parent.postMessage({ type: 'ERIMAR_NEXUS_CELL_STATUS', ...detail }, location.origin);
  }

  function snapshot(s, owner, group) {
    const lead = group.reduce((a, b) => a.mass >= b.mass ? a : b);
    const radius = Math.max(1800, Math.min(4200, A.radius(lead) * 9));
    const nearby = s.cells.filter(c => c.owner !== owner && Math.hypot(c.x-lead.x,c.y-lead.y)<=radius)
      .sort((a,b)=>Math.hypot(a.x-lead.x,a.y-lead.y)-Math.hypot(b.x-lead.x,b.y-lead.y))
      .slice(0,18).map(c=>({x:Math.round(c.x),y:Math.round(c.y),mass:Math.round(c.mass),owner:c.owner}));
    return {
      schema:'erimar.nexus-cell.decision.v1',
      arena:{tick:s.tick,size:s.size,seed:s.seed},
      bot:{owner,mass:Math.round(group.reduce((n,c)=>n+c.mass,0)),
        cells:group.slice(0,8).map(c=>({x:Math.round(c.x),y:Math.round(c.y),mass:Math.round(c.mass)})),
        nearby,food:(s.food||[]).slice(0,16).map(f=>({x:Math.round(f.x),y:Math.round(f.y),mass:Math.round(f.mass||1)}))}
    };
  }

  async function requestDecision() {
    if (!lastState || inFlight || Date.now()-lastRequest<INTERVAL) return;
    lastRequest=Date.now(); inFlight=true;
    try {
      const response=await fetch('/api/nexus-cell/decision',{
        method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',
        body:JSON.stringify(lastState),signal:AbortSignal.timeout(1200)
      });
      if(!response.ok) throw new Error('driver_unavailable');
      const data=await response.json();
      if(!data||data.schema!=='erimar.nexus-cell.decision.v1'||!Number.isInteger(data.owner)||
        !data.target||!finite(data.target.x)||!finite(data.target.y)) throw new Error('invalid_decision');
      const ttl=clamp(Number(data.ttl_ms)||TTL,250,TTL);
      remoteTargets.set(data.owner,{target:{x:data.target.x,y:data.target.y},expires:Date.now()+ttl});
      mode='remote-ai';
    } catch { mode='local-fallback'; }
    finally { inFlight=false; publish(); }
  }

  A.botTarget=function(s,owner,group,grid){
    const local=localBotTarget.call(this,s,owner,group,grid);
    if(!group||!group.length)return local;
    lastState=snapshot(s,owner,group);
    const remote=remoteTargets.get(owner);
    return remote&&remote.expires>Date.now()?remote.target:local;
  };
  const timer=setInterval(requestDecision,500);
  addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  publish();
  globalThis.NEXUS_CELL_APP7_BRIDGE=Object.freeze({
    version:'1.0.0',getStatus:()=>({mode,remoteReady:mode==='remote-ai'}),localFallback:true
  });
})();

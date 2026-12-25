import {plan,metrics,capabilities} from '../src/core.mjs';
import {gatewayStatus} from '../src/gateway.mjs';
import {handleAIRequest} from '../src/ai/http.mjs';
import {handleErimarStyleBookStackSearch} from '../src/erimar-style-bookstack.mjs';
import {handleRuntimeRequest} from '../src/runtime/http.mjs';
import {handleErimarStyleBookStackSearch} from '../src/erimar-style-bookstack.mjs';
export default async function handler(req,res){
 const url=new URL(req.url||'/', 'http://localhost');
 const path=url.searchParams.get('__path')||url.pathname;
 res.setHeader('cache-control','no-store');
 res.setHeader('x-content-type-options','nosniff');
 if(path==='/api/runtime/status')return await handleRuntimeRequest(req,res,path);
 if(path.startsWith('/api/runtime/'))return await handleRuntimeRequest(req,res,path);
 if(path==='/healthz')return res.status(200).json({status:'ok',mode:'plan-only',privateRuntime:process.env.MARK7_RUNTIME_ENABLED==='true'});
 if(path==='/api/capabilities')return res.status(200).json({capabilities});
 if(path==='/api/telemetry')return res.status(200).json(metrics());
 if((path==='/api/gateway/status'||path==='/api/gateway/providers')&&req.method==='GET')return res.status(200).json(gatewayStatus());
 if(path==='/api/ai/status'||path==='/api/ai/code-assist')return await handleAIRequest(req,res,path);
 if(path==='/api/erimar-style/bookstack-search')return await handleErimarStyleBookStackSearch(req,res);
 if(path==='/api/erimar-vitrina/bookstack-search')return await handleErimarStyleBookStackSearch(req,res,{caller:'vitrina'});
 if(path==='/api/erimar-style/bookstack-search')return await handleErimarStyleBookStackSearch(req,res);
 if(path==='/api/erimar-vitrina/bookstack-search')return await handleErimarStyleBookStackSearch(req,res,{caller:'vitrina'});
 if(path==='/api/nexus-cell/status'&&req.method==='GET')return res.status(200).json({
   service:'nexus-cell-driver-bridge',status:'setup-required',mode:'local-bots-fallback',
   remote_ai_enabled:false,reason:'driver_bridge_not_configured',
   safety:{browser_has_no_provider_secrets:true,remote_game_actions:false,human_approval_required_for_provider_setup:true}
 });
 if(path==='/api/nexus-cell/decision'&&req.method==='POST'){
   res.setHeader('Allow','POST');
   return res.status(503).json({error:'driver_bridge_not_configured',mode:'local-bots-fallback'});
 }
 if(path==='/api/plan'&&req.method==='POST'){try{return res.status(200).json(plan(req.body))}catch{return res.status(400).json({error:'invalid_input'})}}
 return res.status(404).json({error:'not_found'});
}

import {plan,metrics,capabilities} from '../src/core.mjs';
import {gatewayStatus} from '../src/gateway.mjs';
export default function handler(req,res){
 const url=new URL(req.url||'/', 'http://localhost');
 const path=url.searchParams.get('__path')||url.pathname;
 res.setHeader('cache-control','no-store');
 res.setHeader('x-content-type-options','nosniff');
 if(path==='/healthz')return res.status(200).json({status:'ok',mode:'serverless-plan-only'});
 if(path==='/api/capabilities')return res.status(200).json({capabilities});
 if(path==='/api/telemetry')return res.status(200).json(metrics());
 if((path==='/api/gateway/status'||path==='/api/gateway/providers')&&req.method==='GET')return res.status(200).json(gatewayStatus());
 if(path==='/api/plan'&&req.method==='POST'){try{return res.status(200).json(plan(req.body))}catch{return res.status(400).json({error:'invalid_input'})}}
 return res.status(404).json({error:'not_found'});
}

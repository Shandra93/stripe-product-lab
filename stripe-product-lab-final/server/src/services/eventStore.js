import crypto from "node:crypto";
const listeners=new Set();const history=[];
export function publish(event){const item={id:crypto.randomUUID(),timestamp:new Date().toISOString(),level:"info",...event};history.unshift(item);history.length=Math.min(history.length,150);const data=`data: ${JSON.stringify(item)}\n\n`;listeners.forEach(res=>res.write(data));return item}
export function connect(req,res){res.setHeader("Content-Type","text/event-stream");res.setHeader("Cache-Control","no-cache");res.setHeader("Connection","keep-alive");res.flushHeaders();listeners.add(res);res.write(`data: ${JSON.stringify({id:crypto.randomUUID(),timestamp:new Date().toISOString(),source:"system",level:"info",title:"Event stream connected",detail:"Listening for backend and webhook activity."})}\n\n`);const timer=setInterval(()=>res.write(": heartbeat\n\n"),20000);req.on("close",()=>{clearInterval(timer);listeners.delete(res)})}
export const getHistory=()=>[...history];

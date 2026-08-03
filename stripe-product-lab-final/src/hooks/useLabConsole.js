import { useCallback, useEffect, useMemo, useState } from "react";
import { api, subscribeToEvents } from "../api/client";

const local = (data) => ({ id:crypto.randomUUID(), timestamp:new Date().toISOString(), source:"frontend", level:"info", ...data });

export function useLabConsole(){
  const [events,setEvents]=useState([]);
  const [request,setRequest]=useState(null);
  const [response,setResponse]=useState(null);
  const [objects,setObjects]=useState([]);
  const [status,setStatus]=useState("idle");
  const [connection,setConnection]=useState("connecting");
  const [mode,setMode]=useState("unknown");

  const addEvent=useCallback((event)=>setEvents(current=>[event.id?event:local(event),...current].slice(0,150)),[]);

  useEffect(()=>{
    let unsubscribe=()=>{};
    api.health().then(result=>{
      setMode(result.mode);
      addEvent(local({source:"system",title:"Backend connected",detail:`API running in ${result.mode} mode.`}));
      unsubscribe=subscribeToEvents(addEvent,setConnection);
    }).catch(error=>{
      setConnection("disconnected");
      addEvent(local({source:"system",level:"error",title:"Backend unavailable",detail:error.message}));
    });
    return ()=>unsubscribe();
  },[addEvent]);

  const execute=useCallback(async(endpoint,input)=>{
    const req={method:"POST",endpoint:`/api/demos/${endpoint}`,body:input};
    setRequest(req);setResponse(null);setObjects([]);setStatus("processing");
    addEvent(local({title:"Demo requested",detail:`Running ${endpoint}.`,payload:req}));
    try{
      const result=await api.runDemo(endpoint,input);
      setResponse(result);setObjects(result.objects || []);setMode(result.mode || mode);setStatus("success");
      return result;
    }catch(error){
      setResponse({error:error.message});setStatus("error");
      addEvent(local({level:"error",title:"Request failed",detail:error.message}));
      throw error;
    }
  },[addEvent,mode]);

  const clearInspection=useCallback(()=>{setRequest(null);setResponse(null);setObjects([]);setStatus("idle")},[]);
  const clearEvents=useCallback(()=>setEvents([]),[]);

  return useMemo(()=>({events,request,response,objects,status,connection,mode,execute,clearInspection,clearEvents}),[events,request,response,objects,status,connection,mode,execute,clearInspection,clearEvents]);
}

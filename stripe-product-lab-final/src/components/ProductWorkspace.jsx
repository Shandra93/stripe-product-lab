import { useEffect, useMemo, useState } from "react";
import { Play, RotateCcw, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import PaymentElementDemo from "./demos/PaymentElementDemo";
import { BillingPriceCreator, ConnectAccountCreator } from "./demos/ResourceCreatorModules";
import { useDemoCustomer } from "../context/DemoCustomerContext";

const defaults={
 payments:{amount:50000,currency:"mxn",product:"Audífonos Studio"}, checkout:{amount:75000,currency:"mxn",product:"Curso React"}, elements:{amount:50000,currency:"mxn"},
 "payment-links":{amount:150000,currency:"mxn",product:"Consultoría"}, billing:{plan:"basic",email:"client@example.com",priceId:""}, invoicing:{amount:500000,currency:"mxn",email:"finance@example.com"},
 radar:{scenario:"normal",amount:50000}, connect:{amount:100000,currency:"mxn",applicationFee:10000,connectedAccountId:""}, tax:{amount:100000,currency:"mxn",country:"MX"}, terminal:{amount:85000,currency:"mxn"},
 "customer-portal":{email:"client@example.com"}, "usage-billing":{units:12500,unitPrice:5},
 "recipe-saas":{},"recipe-ecommerce":{},"recipe-marketplace":{},"recipe-b2b":{},"recipe-usage":{}
};

function Field({label,value,onChange,type="text",options}){
  return <label className="form-field"><span>{label}</span>{options?<select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input type={type} value={value} onChange={e=>onChange(type==="number"?Number(e.target.value):e.target.value)}/>}</label>
}

export default function ProductWorkspace({item,itemType,consoleState}){
  const endpoint=item.endpoint;
  const { customer, profile } = useDemoCustomer();
  const [form,setForm]=useState(defaults[endpoint] || {});
  const [result,setResult]=useState(null);
  useEffect(()=>{setForm(defaults[endpoint]||{});setResult(null)},[endpoint]);
  const isPaymentElement=item.id==="payments" && consoleState.mode==="stripe" && import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  const set=(key,value)=>setForm(current=>({...current,[key]:value}));

  async function run(){
    try{const output=await consoleState.execute(endpoint,{...form,customer:customer || profile});setResult(output)}catch{/* console handles */}
  }

  const fields=useMemo(()=>{
    if(itemType==="recipe") return null;
    switch(item.id){
      case "billing": return <><Field label="Plan" value={form.plan} onChange={v=>set("plan",v)} options={[{value:"basic",label:"Basic"},{value:"pro",label:"Pro"}]}/><Field label="Price ID seleccionado" value={form.priceId} onChange={v=>set("priceId",v)} /><Field label="Email" value={form.email} onChange={v=>set("email",v)} type="email"/></>;
      case "radar": return <><Field label="Escenario" value={form.scenario} onChange={v=>set("scenario",v)} options={[{value:"normal",label:"Riesgo normal"},{value:"review",label:"Enviar a revisión"},{value:"blocked",label:"Bloquear"}]}/><Field label="Monto (centavos)" value={form.amount} onChange={v=>set("amount",v)} type="number"/></>;
      case "tax": return <><Field label="Monto (centavos)" value={form.amount} onChange={v=>set("amount",v)} type="number"/><Field label="País" value={form.country} onChange={v=>set("country",v)} options={[{value:"MX",label:"México"},{value:"US",label:"Estados Unidos"},{value:"GB",label:"Reino Unido"}]}/></>;
      case "connect": return <><Field label="Connected Account ID" value={form.connectedAccountId} onChange={v=>set("connectedAccountId",v)}/><Field label="Monto (centavos)" value={form.amount} onChange={v=>set("amount",v)} type="number"/><Field label="Comisión (centavos)" value={form.applicationFee} onChange={v=>set("applicationFee",v)} type="number"/></>;
      case "usage-billing": return <><Field label="Unidades consumidas" value={form.units} onChange={v=>set("units",v)} type="number"/><Field label="Precio por unidad (centavos)" value={form.unitPrice} onChange={v=>set("unitPrice",v)} type="number"/></>;
      case "customer-portal": return <Field label="Email" value={form.email} onChange={v=>set("email",v)} type="email"/>;
      default: return <><Field label="Monto (centavos)" value={form.amount ?? 50000} onChange={v=>set("amount",v)} type="number"/>{form.product!==undefined&&<Field label="Concepto" value={form.product} onChange={v=>set("product",v)}/>}</>;
    }
  },[item.id,itemType,form]);

  return <section className="demo-panel">
    <header className="demo-hero"><div><span className="eyebrow">{item.category}</span><h1>{item.name}</h1><p>{item.summary}</p></div><span className="mode-badge">{consoleState.mode} mode</span></header>
    <div className="scenario-strip"><strong>Escenario</strong><span>{item.scenario || item.products?.join(" + ")}</span></div>
    <div className="workspace-grid">
      <article className="control-card">
        <div className="card-heading"><div><span className="eyebrow">Interactive demo</span><h2>Configurar escenario</h2></div></div>
        <div className="form-grid">{fields || <div className="recipe-flow">{item.products.map((p,i)=><span key={p}>{p}{i<item.products.length-1&&<b>→</b>}</span>)}</div>}</div>
        <button className="primary-button" onClick={run} disabled={consoleState.status==="processing"}><Play size={18}/>{consoleState.status==="processing"?"Ejecutando...":"Ejecutar demo"}</button>
        <button className="ghost-button" onClick={()=>{setForm(defaults[endpoint]||{});setResult(null);consoleState.clearInspection()}}><RotateCcw size={15}/>Reiniciar</button>
      </article>
      <article className="result-card">
        <div className="card-heading"><div><span className="eyebrow">Result</span><h2>Resultado del flujo</h2></div></div>
        {!result&&<div className="empty-state">Ejecuta la demo para crear objetos y visualizar el resultado.</div>}
        {result&&<>
          <div className={`result-status ${result.configurationRequired?"warning":"success"}`}>{result.configurationRequired?<AlertCircle size={20}/>:<CheckCircle2 size={20}/>}<div><strong>{result.title}</strong><span>{result.message}</span></div></div>
          {result.url&&<a className="open-link" href={result.url} target="_blank" rel="noreferrer"><ExternalLink size={16}/>Abrir experiencia Stripe</a>}
          {result.metrics&&<div className="metric-grid">{Object.entries(result.metrics).map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>}
          {result.flow&&<ol className="flow-list">{result.flow.map(step=><li key={step}>{step}</li>)}</ol>}
        </>}
      </article>
    </div>
    {item.id==="billing"&&<BillingPriceCreator consoleState={consoleState} onCreated={({priceId})=>set("priceId",priceId)}/>}
    {item.id==="connect"&&<ConnectAccountCreator consoleState={consoleState} onCreated={({accountId})=>set("connectedAccountId",accountId)}/>}
    {isPaymentElement&&<PaymentElementDemo consoleState={consoleState} customer={customer || profile}/>} 
    <section className="education-card"><div><span className="eyebrow">Objects</span><h3>Objetos involucrados</h3><div className="chip-row">{item.objects.map(o=><span className="chip" key={o}>{o}</span>)}</div></div>{item.integrates&&<div><span className="eyebrow">Converges with</span><h3>{item.integrates.join(" + ")}</h3></div>}</section>
  </section>
}

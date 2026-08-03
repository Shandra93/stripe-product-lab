import { useState } from "react";
import { CheckCircle2, ExternalLink, PackagePlus, UserPlus } from "lucide-react";

function Field({ label, value, onChange, type = "text", options }) {
  return <label className="form-field"><span>{label}</span>{options
    ? <select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
    : <input type={type} value={value} onChange={(event) => onChange(type === "number" ? Number(event.target.value) : event.target.value)} />}</label>;
}

function Result({ result }) {
  if (!result) return null;
  return <div className="resource-result">
    <div><CheckCircle2 size={18}/><span><strong>{result.title}</strong><small>{result.message}</small></span></div>
    {result.url && <a href={result.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/>Completar onboarding</a>}
    {result.metrics && <div className="resource-metrics">{Object.entries(result.metrics).map(([key, value]) => <span key={key}><small>{key}</small><strong>{value}</strong></span>)}</div>}
  </div>;
}

export function BillingPriceCreator({ consoleState, onCreated }) {
  const [form, setForm] = useState({ productName: "Plan Growth", amount: 29900, currency: "mxn", interval: "month" });
  const [result, setResult] = useState(null);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function create() {
    const output = await consoleState.execute("billing/create-price", form);
    setResult(output);
    if (output.resource?.priceId) onCreated(output.resource);
  }
  return <section className="resource-module">
    <header><span className="resource-icon"><PackagePlus size={20}/></span><div><span className="eyebrow">Billing setup</span><h2>Crear Product + Price</h2><p>Genera un precio recurrente y úsalo inmediatamente en la demo de suscripción.</p></div></header>
    <div className="resource-form"><Field label="Nombre del producto" value={form.productName} onChange={(v) => set("productName", v)}/><Field label="Monto (centavos)" type="number" value={form.amount} onChange={(v) => set("amount", v)}/><Field label="Moneda" value={form.currency} onChange={(v) => set("currency", v)} options={[{value:"mxn",label:"MXN"},{value:"usd",label:"USD"}]}/><Field label="Intervalo" value={form.interval} onChange={(v) => set("interval", v)} options={[{value:"month",label:"Mensual"},{value:"year",label:"Anual"},{value:"week",label:"Semanal"}]}/></div>
    <button className="resource-button" type="button" onClick={create} disabled={consoleState.status === "processing"}><PackagePlus size={17}/>Crear precio recurrente</button>
    <Result result={result}/>
  </section>;
}

export function ConnectAccountCreator({ consoleState, onCreated }) {
  const [form, setForm] = useState({ email: "seller@example.com", country: "MX", businessType: "individual" });
  const [result, setResult] = useState(null);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function create() {
    const output = await consoleState.execute("connect/create-account", form);
    setResult(output);
    if (output.resource?.accountId) onCreated(output.resource);
  }
  return <section className="resource-module">
    <header><span className="resource-icon"><UserPlus size={20}/></span><div><span className="eyebrow">Connect setup</span><h2>Crear connected account</h2><p>Crea una cuenta Express y genera el enlace de onboarding sin depender de un Account ID fijo.</p></div></header>
    <div className="resource-form"><Field label="Email del vendedor" type="email" value={form.email} onChange={(v) => set("email", v)}/><Field label="País" value={form.country} onChange={(v) => set("country", v)} options={[{value:"MX",label:"México"},{value:"US",label:"Estados Unidos"}]}/><Field label="Tipo de negocio" value={form.businessType} onChange={(v) => set("businessType", v)} options={[{value:"individual",label:"Persona física"},{value:"company",label:"Empresa"},{value:"non_profit",label:"Organización sin fines de lucro"}]}/></div>
    <button className="resource-button" type="button" onClick={create} disabled={consoleState.status === "processing"}><UserPlus size={17}/>Crear connected account</button>
    <Result result={result}/>
  </section>;
}

import { Boxes, FlaskConical, Layers3, Moon, Sun } from "lucide-react";
import { products, recipes } from "../data/catalog";

function Item({item,type,active,onSelect}){
  const Icon=item.icon;
  return <button className={`sidebar-item ${active?"sidebar-item--active":""}`} onClick={()=>onSelect(type,item.id)}>
    <span className={`sidebar-item__icon accent-${item.accent}`}><Icon size={17}/></span>
    <span className="sidebar-item__copy"><strong>{item.name}</strong><small>{item.category}</small></span>
  </button>
}

export default function Sidebar({selection,onSelect,theme,onToggleTheme}){
  return <aside className="sidebar">
    <header className="brand">
      <span className="brand__mark"><FlaskConical size={21}/></span>
      <span className="brand__copy"><strong>Stripe Product Lab</strong><small>Interactive workbench</small></span>
      <button className="theme-toggle" onClick={onToggleTheme} title={theme==="dark"?"Modo claro":"Modo oscuro"}>{theme==="dark"?<Sun size={17}/>:<Moon size={17}/>}</button>
    </header>
    <section className="sidebar-section"><div className="sidebar-title"><Boxes size={14}/>Productos</div><nav className="sidebar-list">{products.map(p=><Item key={p.id} item={p} type="product" active={selection.type==="product"&&selection.id===p.id} onSelect={onSelect}/>)}</nav></section>
    <section className="sidebar-section sidebar-recipes"><div className="sidebar-title"><Layers3 size={14}/>Combinaciones</div><nav className="sidebar-list">{recipes.map(r=><Item key={r.id} item={r} type="recipe" active={selection.type==="recipe"&&selection.id===r.id} onSelect={onSelect}/>)}</nav></section>
  </aside>
}

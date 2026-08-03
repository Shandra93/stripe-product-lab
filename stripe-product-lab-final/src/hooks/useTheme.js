import { useEffect, useState } from "react";
const KEY="stripe-product-lab-theme";
const initial=()=>localStorage.getItem(KEY) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark":"light");
export function useTheme(){
  const [theme,setTheme]=useState(initial);
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem(KEY,theme)},[theme]);
  return {theme,toggleTheme:()=>setTheme(t=>t==="dark"?"light":"dark")};
}

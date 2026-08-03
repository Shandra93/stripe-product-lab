import crypto from "node:crypto";
const secretKeys=new Set(["client_secret","authorization","stripe-signature","secret"]);
export const id=(prefix)=>`${prefix}_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
export function sanitize(value){if(Array.isArray(value))return value.map(sanitize);if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,secretKeys.has(k.toLowerCase())?"••••••••":sanitize(v)]));return value}
export function amount(value,fallback=50000){const n=Number(value??fallback);if(!Number.isInteger(n)||n<50||n>100_000_000){const e=new Error("Amount must be an integer between 50 and 100,000,000.");e.statusCode=400;throw e}return n}
export const money=(minor,currency="MXN")=>new Intl.NumberFormat("es-MX",{style:"currency",currency:currency.toUpperCase()}).format(minor/100);

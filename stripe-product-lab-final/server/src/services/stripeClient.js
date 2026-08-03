import Stripe from "stripe";

let client;

export function stripeMode() {
  const value = String(process.env.STRIPE_MODE || "mock").trim().toLowerCase();
  return value === "stripe" ? "stripe" : "mock";
}

export function stripe() {
  if (stripeMode() !== "stripe") return null;

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_MODE=stripe requires STRIPE_SECRET_KEY.");
  }
  if (!secretKey.startsWith("sk_test_")) {
    throw new Error("Use a Stripe test secret key beginning with sk_test_.");
  }

  client ||= new Stripe(secretKey);
  return client;
}

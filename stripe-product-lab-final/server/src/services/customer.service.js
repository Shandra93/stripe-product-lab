import { stripe, stripeMode } from "./stripeClient.js";

const mockCustomers = new Map();

function normalize(input = {}) {
  return {
    id: input.id || undefined,
    name: String(input.name || "Stripe Product Lab Customer").trim(),
    email: String(input.email || "demo.customer@example.com")
      .trim()
      .toLowerCase(),
    phone: input.phone ? String(input.phone).trim() : undefined,
  };
}

export async function ensureCustomer(input = {}) {
  const data = normalize(input);

  if (stripeMode() === "mock") {
    const existing = mockCustomers.get(data.email);
    if (existing) return existing;

    const customer = {
      id: `cus_demo_${Date.now()}`,
      object: "customer",
      ...data,
      metadata: { source: "stripe-product-lab" },
    };
    mockCustomers.set(data.email, customer);
    mockCustomers.set(customer.id, customer);
    return customer;
  }

  const client = stripe();
  if (data.id) {
    const found = await client.customers.retrieve(data.id);
    if (!found.deleted) return found;
  }

  const existing = await client.customers.list({ email: data.email, limit: 1 });
  if (existing.data[0]) return existing.data[0];

  return client.customers.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    metadata: { source: "stripe-product-lab" },
  });
}

export async function findExistingCustomer(reference) {
  const normalizedReference = String(reference || "").trim();

  if (!normalizedReference) {
    const error = new Error("Debes proporcionar un Customer ID o email.");
    error.statusCode = 400;
    throw error;
  }

  if (stripeMode() === "mock") {
    const byReference = mockCustomers.get(normalizedReference);
    if (byReference) return byReference;

    const customer = {
      id: normalizedReference.startsWith("cus_")
        ? normalizedReference
        : `cus_demo_existing_${Date.now()}`,
      object: "customer",
      name: "Existing Demo Customer",
      email: normalizedReference.includes("@")
        ? normalizedReference.toLowerCase()
        : "existing.customer@example.com",
      phone: null,
      metadata: { source: "stripe-product-lab", selected: "true" },
    };

    mockCustomers.set(customer.email, customer);
    mockCustomers.set(customer.id, customer);
    return customer;
  }

  const client = stripe();

  if (normalizedReference.startsWith("cus_")) {
    const customer = await client.customers.retrieve(normalizedReference);
    if (customer.deleted) {
      const error = new Error("El Customer fue eliminado.");
      error.statusCode = 404;
      throw error;
    }
    return customer;
  }

  const customers = await client.customers.list({
    email: normalizedReference.toLowerCase(),
    limit: 1,
  });

  if (!customers.data.length) {
    const error = new Error("No se encontró un Customer con ese email.");
    error.statusCode = 404;
    throw error;
  }

  return customers.data[0];
}

export function publicCustomer(customer) {
  return {
    id: customer.id,
    name: customer.name || null,
    email: customer.email || null,
    phone: customer.phone || null,
  };
}

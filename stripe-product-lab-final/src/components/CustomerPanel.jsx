import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import { useDemoCustomer } from "../context/DemoCustomerContext";

export default function CustomerPanel() {
  const {
    profile,
    customer,
    loading,
    error,
    ensureCustomer,
    useExistingCustomer,
    clearCustomer,
  } = useDemoCustomer();

  const [mode, setMode] = useState("create");
  const [form, setForm] = useState(profile);
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => setForm(profile), [profile]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setMessage("");

    try {
      const result = await ensureCustomer(form);
      setMessage(`Customer activo: ${result.id}`);
    } catch {
      // El contexto expone el mensaje de error.
    }
  }

  async function handleExisting(event) {
    event.preventDefault();
    setMessage("");

    try {
      const result = await useExistingCustomer(reference);
      setReference("");
      setMessage(`Customer existente seleccionado: ${result.id}`);
    } catch {
      // El contexto expone el mensaje de error.
    }
  }

  function handleClear() {
    clearCustomer();
    setForm({
      name: "Demo Customer",
      email: "demo.customer@example.com",
      phone: "",
    });
    setMessage("Customer local eliminado. Puedes seleccionar o crear otro.");
  }

  return (
    <section className="customer-panel">
      <header className="customer-panel__header">
        <div className="customer-panel__title">
          <span className="customer-panel__icon">
            <UserRound size={18} />
          </span>
          <div>
            <span className="eyebrow">Global buyer</span>
            <h2>Customer del laboratorio</h2>
            <p>Se reutiliza en Payments, Checkout, Billing, Invoicing y Connect.</p>
          </div>
        </div>

        {customer && (
          <span className="customer-panel__status">
            <CheckCircle2 size={14} />
            Activo
          </span>
        )}
      </header>

      {customer && (
        <div className="customer-panel__current">
          <div>
            <span>Customer actual</span>
            <strong>{customer.name || "Sin nombre"}</strong>
            <small>{customer.email || "Sin email"}</small>
          </div>
          <code>{customer.id}</code>
        </div>
      )}

      <div className="customer-panel__tabs">
        <button
          type="button"
          className={mode === "create" ? "active" : ""}
          onClick={() => setMode("create")}
        >
          Crear o recuperar
        </button>
        <button
          type="button"
          className={mode === "existing" ? "active" : ""}
          onClick={() => setMode("existing")}
        >
          Usar existente
        </button>
      </div>

      {mode === "create" ? (
        <form className="customer-panel__form" onSubmit={handleCreate}>
          <div className="customer-panel__grid">
            <label className="form-field">
              <span>Nombre</span>
              <input
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
                required
              />
            </label>
            <label className="form-field">
              <span>Teléfono</span>
              <input
                value={form.phone || ""}
                onChange={(event) => setField("phone", event.target.value)}
              />
            </label>
          </div>

          <button className="resource-button" type="submit" disabled={loading}>
            {loading ? "Guardando..." : "Crear o reutilizar Customer"}
          </button>
        </form>
      ) : (
        <form className="customer-panel__form" onSubmit={handleExisting}>
          <label className="form-field">
            <span>Customer ID o email</span>
            <div className="customer-panel__search">
              <Search size={16} />
              <input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="cus_... o customer@example.com"
                required
              />
            </div>
          </label>

          <button
            className="resource-button"
            type="submit"
            disabled={loading || !reference.trim()}
          >
            {loading ? "Buscando..." : "Utilizar Customer existente"}
          </button>
        </form>
      )}

      <div className="customer-panel__footer">
        <button type="button" onClick={handleClear} disabled={loading}>
          <Trash2 size={14} />
          Limpiar selección local
        </button>
      </div>

      {(error || message) && (
        <p
          className={
            error
              ? "customer-panel__message customer-panel__message--error"
              : "customer-panel__message customer-panel__message--success"
          }
        >
          {error || message}
        </p>
      )}
    </section>
  );
}

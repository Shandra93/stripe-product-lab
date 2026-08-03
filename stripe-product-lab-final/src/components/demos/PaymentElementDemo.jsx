import { useEffect, useRef, useState } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { api } from "../../api/client";

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function Form() {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [duration, setDuration] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!stripe || !elements || loading) return;
    setLoading(true); setMessage(""); setDuration(null);
    const started = performance.now();
    try {
      const validation = await elements.submit();
      if (validation.error) { setMessage(validation.error.message || "Revisa los datos del pago."); return; }
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
        confirmParams: { return_url: `${window.location.origin}${window.location.pathname}?payment=complete` },
      });
      setDuration(Math.round(performance.now() - started));
      if (error) { setMessage(error.message || "No fue posible confirmar el pago."); return; }
      if (!paymentIntent) { setMessage("Stripe no devolvió el PaymentIntent."); return; }
      const messages = {
        succeeded: "Pago completado. El método de pago quedó asociado al Customer.",
        processing: "El pago continúa procesándose.",
        requires_action: "El pago requiere una acción adicional.",
        requires_payment_method: "El método de pago fue rechazado.",
      };
      setMessage(messages[paymentIntent.status] || `Estado: ${paymentIntent.status}`);
    } catch (error) {
      setMessage(error.message || "Error inesperado al confirmar el pago.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="payment-element-form" onSubmit={submit}>
    <PaymentElement options={{ layout: "tabs" }}/>
    <button className="primary-button" disabled={!stripe || !elements || loading}>{loading ? "Confirmando..." : "Confirmar pago de prueba"}</button>
    {message && <div className="payment-result" role="status"><p>{message}</p>{duration !== null && <small>{duration} ms</small>}</div>}
  </form>;
}

export default function PaymentElementDemo({ customer }) {
  const [secret, setSecret] = useState(null);
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !customer) return;
    started.current = true;
    let active = true;
    api.createPaymentIntent({ amount: 50000, currency: "mxn", product: "Payment Element demo", customer })
      .then((result) => { if (active) setSecret(result.clientSecret); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [customer]);

  if (!publishableKey || !stripePromise) return <section className="element-card"><strong>Stripe.js no está configurado</strong><p>Agrega VITE_STRIPE_PUBLISHABLE_KEY y reinicia Vite.</p></section>;
  if (error) return <section className="element-card"><strong>Payment Element no disponible</strong><p>{error}</p></section>;
  if (!secret) return <section className="element-card">Preparando Payment Element…</section>;

  return <section className="element-card">
    <span className="eyebrow">Real Stripe test integration</span><h2>Payment Element</h2>
    <p>Customer: <strong>{customer.id}</strong></p>
    <Elements stripe={stripePromise} options={{ clientSecret: secret, appearance: { theme: document.documentElement.dataset.theme === "dark" ? "night" : "stripe" }, loader: "auto" }}><Form/></Elements>
  </section>;
}

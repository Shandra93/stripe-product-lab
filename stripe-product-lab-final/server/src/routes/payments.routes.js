import { Router } from "express";
import { stripe, stripeMode } from "../services/stripeClient.js";
import { ensureCustomer, publicCustomer } from "../services/customer.service.js";
import { publish } from "../services/eventStore.js";
import { sanitize } from "../utils/helpers.js";

const router = Router();

router.post("/create-intent", async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 50000);
    if (!Number.isInteger(amount) || amount < 100) {
      const error = new Error("amount must be an integer of at least 100.");
      error.statusCode = 400;
      throw error;
    }

    const customer = await ensureCustomer(req.body.customer || {});

    if (stripeMode() === "mock") {
      return res.status(201).json({
        ok: true,
        mode: "mock",
        clientSecret: `pi_demo_secret_${Date.now()}`,
        customer: publicCustomer(customer),
        paymentIntent: {
          id: `pi_demo_${Date.now()}`,
          status: "requires_payment_method",
          customer: customer.id,
        },
      });
    }

    const intent = await stripe().paymentIntents.create({
      amount,
      currency: String(req.body.currency || "mxn").toLowerCase(),
      customer: customer.id,
      payment_method_types: ["card"],
      setup_future_usage: "off_session",
      metadata: {
        product: req.body.product || "Payment Element demo",
        source: "stripe-product-lab",
      },
    });

    publish({
      source: "stripe-api",
      title: "PaymentIntent created",
      detail: `${intent.id} belongs to ${customer.id}.`,
    });

    res.status(201).json({
      ok: true,
      mode: "stripe",
      clientSecret: intent.client_secret,
      customer: publicCustomer(customer),
      paymentIntent: sanitize(intent),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

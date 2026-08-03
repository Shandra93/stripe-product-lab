import { Router } from "express";
import {
  ensureCustomer,
  findExistingCustomer,
  publicCustomer,
} from "../services/customer.service.js";
import { publish } from "../services/eventStore.js";
import { stripeMode } from "../services/stripeClient.js";

const router = Router();

router.post("/ensure", async (req, res, next) => {
  try {
    const customer = await ensureCustomer(req.body);
    publish({
      source: "backend",
      level: "success",
      title: "Customer ready",
      detail: `${customer.id} will be reused across lab scenarios.`,
      payload: publicCustomer(customer),
    });
    res.json({ ok: true, mode: stripeMode(), customer: publicCustomer(customer) });
  } catch (error) {
    next(error);
  }
});

router.post("/select", async (req, res, next) => {
  try {
    const customer = await findExistingCustomer(req.body.reference);
    publish({
      source: "backend",
      level: "success",
      title: "Existing Customer selected",
      detail: `${customer.id} is now the active buyer for the lab.`,
      payload: publicCustomer(customer),
    });
    res.json({ ok: true, mode: stripeMode(), customer: publicCustomer(customer) });
  } catch (error) {
    next(error);
  }
});

export default router;

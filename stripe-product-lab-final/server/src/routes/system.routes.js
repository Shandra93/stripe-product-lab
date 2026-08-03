import { Router } from "express";
import { connect, getHistory } from "../services/eventStore.js";
import { stripeMode } from "../services/stripeClient.js";

const router = Router();
router.get("/health", (req, res) => res.json({
  ok: true,
  mode: stripeMode(),
  stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
  publishableKeyConfigured: Boolean(process.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim()),
  timestamp: new Date().toISOString(),
}));
router.get("/console/events", connect);
router.get("/console/history", (req, res) => res.json({ events: getHistory() }));
export default router;

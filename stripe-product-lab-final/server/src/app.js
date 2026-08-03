import "dotenv/config";
import cors from "cors";
import express from "express";
import systemRouter from "./routes/system.routes.js";
import demosRouter from "./routes/demos.routes.js";
import paymentsRouter from "./routes/payments.routes.js";
import webhookRouter from "./routes/webhook.routes.js";
import customersRouter from "./routes/customers.routes.js";
import { publish } from "./services/eventStore.js";
import { stripeMode } from "./services/stripeClient.js";

const app=express();const port=Number(process.env.PORT||4242);const origin=process.env.CLIENT_URL||"http://localhost:5173";
app.use(cors({origin}));
app.use("/api/stripe/webhook",express.raw({type:"application/json"}),webhookRouter);
app.use(express.json({limit:"150kb"}));
app.use("/api",systemRouter);app.use("/api/customers",customersRouter);app.use("/api/demos",demosRouter);app.use("/api/payments",paymentsRouter);
app.use((req,res)=>res.status(404).json({error:"Endpoint not found"}));
app.use((error,req,res,next)=>{console.error(error);publish({source:"backend",level:"error",title:"Unhandled request error",detail:error.message});res.status(error.statusCode||500).json({error:error.message||"Unexpected error"})});
app.listen(port,()=>{publish({source:"system",title:"Backend started",detail:`Listening on ${port} in ${stripeMode()} mode.`});console.log(`Stripe Product Lab API: http://localhost:${port} (${stripeMode()})`)});

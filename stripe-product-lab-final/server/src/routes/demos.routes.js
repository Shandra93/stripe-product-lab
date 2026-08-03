import { Router } from "express";
import { stripe,stripeMode } from "../services/stripeClient.js";
import { publish } from "../services/eventStore.js";
import { ensureCustomer, publicCustomer } from "../services/customer.service.js";
import { amount,id,money,sanitize } from "../utils/helpers.js";
const router=Router();
const object=(type,objectId,relation)=>({type,id:objectId,relation});
function done(res,data){publish({source:"backend",level:"success",title:data.title,detail:data.message});res.json({ok:true,mode:stripeMode(),...data})}
function required(res,title,message,variables=[]){done(res,{title,message,configurationRequired:true,metrics:{Required:variables.join(", ")},flow:["Add variables to .env","Restart npm run dev","Run the demo again"],objects:[]})}


router.post("/payments", async (req, res, next) => {
  try {
    const value = amount(req.body.amount);
    const customer = await ensureCustomer(req.body.customer || {});
    if (stripeMode() === "stripe") {
      const pi = await stripe().paymentIntents.create({
        amount: value,
        currency: req.body.currency || "mxn",
        customer: customer.id,
        payment_method_types: ["card"],
        setup_future_usage: "off_session",
        metadata: { product: req.body.product || "Lab product" },
      });
      return done(res, {
        title: "PaymentIntent created",
        message: `${pi.id} belongs to ${customer.id}. Confirm it in Payment Element.`,
        metrics: { Amount: money(value, pi.currency), Status: pi.status, Customer: customer.id },
        flow: ["Reuse Customer", "Create PaymentIntent", "Collect card in Payment Element", "Attach PaymentMethod after success", "Webhook finalizes order"],
        objects: [object("Customer", customer.id, "buyer"), object("PaymentIntent", pi.id, "root")],
      });
    }
    done(res, {
      title: "Mock PaymentIntent ready",
      message: "A reusable mock Customer is associated with the payment.",
      metrics: { Amount: money(value), Status: "requires_payment_method", Customer: customer.id },
      flow: ["Reuse Customer", "Create PaymentIntent", "Customer enters card", "Payment succeeds"],
      objects: [object("Customer", customer.id, "buyer"), object("PaymentIntent", id("pi_demo"), "root")],
    });
  } catch (e) { next(e); }
});


router.post("/checkout", async (req, res, next) => {
  try {
    const value = amount(req.body.amount, 75000);
    const customer = await ensureCustomer(req.body.customer || {});
    if (stripeMode() === "stripe") {
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        customer: customer.id,
        line_items: [{ price_data: { currency: req.body.currency || "mxn", unit_amount: value, product_data: { name: req.body.product || "Stripe Lab product" } }, quantity: 1 }],
        payment_intent_data: { setup_future_usage: "off_session" },
        success_url: `${process.env.CLIENT_URL || "http://localhost:5173"}?checkout=success`,
        cancel_url: `${process.env.CLIENT_URL || "http://localhost:5173"}?checkout=cancelled`,
      });
      return done(res, {
        title: "Checkout Session created",
        message: "The same Customer will own the payment method after successful Checkout.",
        url: session.url,
        metrics: { Mode: session.mode, Status: session.status, Customer: customer.id },
        flow: ["Reuse Customer", "Create Checkout Session", "Customer pays", "Save method for future use", "Webhook fulfills order"],
        objects: [object("Customer", customer.id, "buyer"), object("CheckoutSession", session.id, "root")],
      });
    }
    done(res, {
      title: "Mock Checkout ready",
      message: "Mock Checkout Session uses the global lab Customer.",
      metrics: { Mode: "payment", Status: "open", Customer: customer.id },
      flow: ["Reuse Customer", "Create Session", "Customer enters payment", "Order completes"],
      objects: [object("Customer", customer.id, "buyer"), object("CheckoutSession", id("cs_demo"), "root")],
    });
  } catch (e) { next(e); }
});

router.post("/elements",async(req,res,next)=>{try{const value=amount(req.body.amount);done(res,{title:"Elements architecture loaded",message:stripeMode()==="stripe"?"Use the Payment Element section in Payments to enter test card details.":"Mock mode demonstrates tokenization and confirmation without collecting card data.",metrics:{Amount:money(value),SensitiveData:"Never reaches server"},flow:["Elements iframe collects payment details","Stripe.js creates PaymentMethod","Client confirms PaymentIntent","Backend trusts webhook"],objects:[object("PaymentElement","mounted in Stripe iframe","frontend"),object("PaymentIntent",id("pi_demo"),"confirmed by Stripe.js")]})}catch(e){next(e)}});

router.post("/payment-links",async(req,res,next)=>{try{const value=amount(req.body.amount,150000);if(stripeMode()==="stripe"){const product=await stripe().products.create({name:req.body.product||"Consulting session"});const price=await stripe().prices.create({product:product.id,unit_amount:value,currency:req.body.currency||"mxn"});const link=await stripe().paymentLinks.create({line_items:[{price:price.id,quantity:1}]});return done(res,{title:"Payment Link created",message:"Share this URL with a customer.",url:link.url,metrics:{Active:String(link.active),Amount:money(value)},flow:["Create Product","Create Price","Create Payment Link","Checkout Session is created when opened"],objects:[object("Product",product.id,"catalog"),object("Price",price.id,"product"),object("PaymentLink",link.id,"root")]})}done(res,{title:"Payment Link generated",message:"Mock reusable payment URL created.",metrics:{Amount:money(value),Active:"true"},flow:["Product and Price selected","Reusable link generated","Customer opens hosted page","Payment completes"],objects:[object("Product",id("prod_demo"),"catalog"),object("Price",id("price_demo"),"product"),object("PaymentLink",id("plink_demo"),"root")]})}catch(e){next(e)}});


router.post("/billing/create-price",async(req,res,next)=>{try{
  const value=amount(req.body.amount,19900);
  const currency=String(req.body.currency||"mxn").toLowerCase();
  const interval=["day","week","month","year"].includes(req.body.interval)?req.body.interval:"month";
  const productName=String(req.body.productName||"Stripe Product Lab plan").trim();
  if(stripeMode()==="stripe"){
    const product=await stripe().products.create({name:productName,metadata:{source:"stripe-product-lab"}});
    const price=await stripe().prices.create({product:product.id,unit_amount:value,currency,recurring:{interval},metadata:{source:"stripe-product-lab"}});
    return done(res,{title:"Recurring Price created",message:`${price.id} is ready to be used by Billing.`,resource:{productId:product.id,priceId:price.id},metrics:{Product:product.id,Price:price.id,Amount:money(value,currency),Interval:interval},flow:["Create Product","Create recurring Price","Select Price in Billing","Create subscription Checkout Session"],objects:[object("Product",product.id,"catalog"),object("Price",price.id,"recurring price")]});
  }
  const productId=id("prod_demo"),priceId=id("price_demo");
  done(res,{title:"Mock recurring Price created",message:`${priceId} was selected for the next Billing demo.`,resource:{productId,priceId},metrics:{Product:productId,Price:priceId,Amount:money(value,currency),Interval:interval},flow:["Create Product","Create recurring Price","Select Price in Billing","Create mock Subscription"],objects:[object("Product",productId,"catalog"),object("Price",priceId,"recurring price")]});
}catch(e){next(e)}});


router.post("/connect/create-account", async (req, res, next) => {
  try {
    const email = String(req.body.email || "seller@example.com").trim();
    const country = String(req.body.country || "MX").toUpperCase();
    const businessType = ["individual", "company", "non_profit", "government_entity"].includes(req.body.businessType) ? req.body.businessType : "individual";
    const returnUrl = process.env.CONNECT_RETURN_URL || `${process.env.CLIENT_URL || "http://localhost:5173"}?connect=return`;
    const refreshUrl = process.env.CONNECT_REFRESH_URL || `${process.env.CLIENT_URL || "http://localhost:5173"}?connect=refresh`;

    if (stripeMode() === "stripe") {
      const account = await stripe().accounts.create({
        type: "express",
        country,
        email,
        business_type: businessType,
        capabilities: {
          transfers: { requested: true },
          card_payments: { requested: true },
        },
        metadata: { source: "stripe-product-lab" },
      });
      const accountLink = await stripe().accountLinks.create({
        account: account.id,
        refresh_url: refreshUrl,
        return_url: returnUrl,
        type: "account_onboarding",
      });
      return done(res, {
        title: "Connected account created",
        message: "Complete onboarding before using this account as a destination.",
        url: accountLink.url,
        resource: { accountId: account.id },
        metrics: { Account: account.id, Transfers: account.capabilities?.transfers || "pending", CardPayments: account.capabilities?.card_payments || "pending" },
        flow: ["Create Express account", "Request transfers capability", "Complete hosted onboarding", "Verify transfers is active", "Use account as destination"],
        objects: [object("Account", account.id, "connected seller"), object("AccountLink", accountLink.object, "onboarding")],
      });
    }

    const accountId = id("acct_demo");
    done(res, {
      title: "Mock connected account created",
      message: `${accountId} has mock active transfers capability.`,
      resource: { accountId },
      metrics: { Account: accountId, Transfers: "active", CardPayments: "active" },
      flow: ["Create Express account", "Request capabilities", "Complete onboarding", "Use account as destination"],
      objects: [object("Account", accountId, "connected seller")],
    });
  } catch (e) { next(e); }
});

router.get("/connect/accounts/:accountId", async (req, res, next) => {
  try {
    if (stripeMode() === "mock") {
      return res.json({ ok: true, mode: "mock", account: { id: req.params.accountId, capabilities: { transfers: "active", card_payments: "active" }, detailsSubmitted: true, payoutsEnabled: true, requirements: { currentlyDue: [] } } });
    }
    const account = await stripe().accounts.retrieve(req.params.accountId);
    res.json({ ok: true, mode: "stripe", account: {
      id: account.id,
      email: account.email,
      capabilities: account.capabilities,
      detailsSubmitted: account.details_submitted,
      payoutsEnabled: account.payouts_enabled,
      requirements: {
        currentlyDue: account.requirements?.currently_due || [],
        eventuallyDue: account.requirements?.eventually_due || [],
        disabledReason: account.requirements?.disabled_reason || null,
      },
    }});
  } catch (e) { next(e); }
});


router.post("/billing", async (req, res, next) => {
  try {
    const configuredPriceId = req.body.plan === "pro" ? process.env.STRIPE_PRO_PRICE_ID : process.env.STRIPE_BASIC_PRICE_ID;
    const priceId = req.body.priceId || configuredPriceId;
    const customer = await ensureCustomer(req.body.customer || { email: req.body.email });
    if (stripeMode() === "stripe" && !priceId) return required(res, "Billing needs a Price ID", "Create a recurring Price in this module or configure a fallback.", ["priceId"]);
    if (stripeMode() === "stripe") {
      const session = await stripe().checkout.sessions.create({
        mode: "subscription",
        customer: customer.id,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${process.env.CLIENT_URL || "http://localhost:5173"}?subscription=success`,
        cancel_url: `${process.env.CLIENT_URL || "http://localhost:5173"}?subscription=cancelled`,
      });
      return done(res, {
        title: "Subscription Checkout ready",
        message: "The global Customer will own the Subscription and invoices.",
        url: session.url,
        metrics: { Plan: req.body.plan, Customer: customer.id, Price: priceId },
        flow: ["Reuse Customer", "Create subscription Checkout", "Create Subscription and Invoice", "invoice.paid provisions access"],
        objects: [object("Customer", customer.id, "subscriber"), object("CheckoutSession", session.id, "subscription checkout")],
      });
    }
    done(res, {
      title: "Mock subscription active",
      message: `Mock ${req.body.plan} plan belongs to ${customer.id}.`,
      metrics: { Plan: req.body.plan, Customer: customer.id, Status: "active" },
      flow: ["Reuse Customer", "Create Subscription", "Finalize Invoice", "Collect payment"],
      objects: [object("Customer", customer.id, "subscriber"), object("Subscription", id("sub_demo"), "customer"), object("Invoice", id("in_demo"), "latest_invoice")],
    });
  } catch (e) { next(e); }
});


router.post("/invoicing", async (req, res, next) => {
  try {
    const value = amount(req.body.amount, 500000);
    const customer = await ensureCustomer(req.body.customer || { email: req.body.email });
    if (stripeMode() === "stripe") {
      await stripe().invoiceItems.create({ customer: customer.id, amount: value, currency: req.body.currency || "mxn", description: "Professional services" });
      const invoice = await stripe().invoices.create({ customer: customer.id, collection_method: "send_invoice", days_until_due: 30, auto_advance: true });
      return done(res, {
        title: "Invoice created",
        message: "The invoice is linked to the reusable Customer.",
        url: invoice.hosted_invoice_url,
        metrics: { Customer: customer.id, Status: invoice.status, Total: money(value) },
        flow: ["Reuse Customer", "Add InvoiceItem", "Create Invoice", "Send invoice", "Reconcile payment"],
        objects: [object("Customer", customer.id, "bill_to"), object("Invoice", invoice.id, "root")],
      });
    }
    done(res, {
      title: "Mock B2B invoice created",
      message: `Invoice belongs to ${customer.id}.`,
      metrics: { Customer: customer.id, Total: money(value), Status: "open" },
      flow: ["Reuse Customer", "Add line item", "Finalize Invoice", "Collect payment"],
      objects: [object("Customer", customer.id, "bill_to"), object("Invoice", id("in_demo"), "root")],
    });
  } catch (e) { next(e); }
});

router.post("/radar",(req,res)=>{const map={normal:{risk:"normal",decision:"allow",score:18},review:{risk:"elevated",decision:"review",score:67},blocked:{risk:"highest",decision:"block",score:94}};const result=map[req.body.scenario]||map.normal;done(res,{title:`Radar decision: ${result.decision}`,message:`The transaction was evaluated as ${result.risk} risk.`,metrics:{Risk:result.risk,Score:String(result.score),Decision:result.decision},flow:["Payment details received","Network and behavioral signals evaluated","Rules executed",`Outcome: ${result.decision}`],objects:[object("PaymentIntent",id("pi_demo"),"evaluated"),object("Charge",id("ch_demo"),"outcome"),...(result.decision==="review"?[object("Review",id("prv_demo"),"manual review")]:[])]})});


router.post("/connect", async (req, res, next) => {
  try {
    const value = amount(req.body.amount, 100000);
    const fee = amount(req.body.applicationFee, 10000);
    const connectedAccountId = req.body.connectedAccountId || process.env.STRIPE_CONNECTED_ACCOUNT_ID;
    const customer = await ensureCustomer(req.body.customer || {});
    if (fee >= value) { const e = new Error("Application fee must be lower than amount."); e.statusCode = 400; throw e; }
    if (stripeMode() === "stripe" && !connectedAccountId) return required(res, "Connect needs a connected account", "Create and onboard a connected account first.", ["connectedAccountId"]);

    if (stripeMode() === "stripe") {
      const account = await stripe().accounts.retrieve(connectedAccountId);
      const transfers = account.capabilities?.transfers;
      if (transfers !== "active") {
        const error = new Error(`Connected account ${connectedAccountId} cannot receive transfers yet. transfers=${transfers || "not_requested"}. Complete onboarding.`);
        error.statusCode = 409;
        throw error;
      }
      const pi = await stripe().paymentIntents.create({
        amount: value,
        currency: req.body.currency || "mxn",
        customer: customer.id,
        payment_method_types: ["card"],
        setup_future_usage: "off_session",
        application_fee_amount: fee,
        transfer_data: { destination: connectedAccountId },
        metadata: { scenario: "connect_destination_charge", source: "stripe-product-lab" },
      });
      return done(res, {
        title: "Destination PaymentIntent created",
        message: "Confirm this PaymentIntent in Payment Element. The seller receives funds after capture.",
        metrics: { Customer: customer.id, Destination: connectedAccountId, Transfers: transfers, Total: money(value), PlatformFee: money(fee) },
        flow: ["Reuse buyer Customer", "Verify destination transfers capability", "Create PaymentIntent", "Collect buyer payment method", "Transfer funds after capture"],
        objects: [object("Customer", customer.id, "buyer"), object("Account", connectedAccountId, "seller"), object("PaymentIntent", pi.id, "root")],
      });
    }

    done(res, {
      title: "Mock marketplace payment ready",
      message: "Buyer Customer and seller Account are represented separately.",
      metrics: { Customer: customer.id, Destination: connectedAccountId || "acct_demo", Transfers: "active", Total: money(value), PlatformFee: money(fee) },
      flow: ["Reuse buyer Customer", "Verify seller capability", "Create destination payment", "Transfer funds"],
      objects: [object("Customer", customer.id, "buyer"), object("Account", connectedAccountId || id("acct_demo"), "seller"), object("PaymentIntent", id("pi_demo"), "root")],
    });
  } catch (e) { next(e); }
});

router.post("/tax",(req,res,next)=>{try{const subtotal=amount(req.body.amount,100000);const rates={MX:.16,US:.0825,GB:.20};const rate=rates[req.body.country]??.16;const tax=Math.round(subtotal*rate);done(res,{title:"Tax calculated",message:`Educational calculation for ${req.body.country}; production rates depend on full address and registrations.`,metrics:{Subtotal:money(subtotal),Tax:money(tax),Total:money(subtotal+tax),Rate:`${rate*100}%`},flow:["Customer location collected","Taxability determined","Rate selected","Tax added to transaction","Tax transaction recorded"],objects:[object("TaxCalculation",id("taxcalc_demo"),"root"),object("TaxTransaction",id("tax_demo"),"after payment")]})}catch(e){next(e)}});

router.post("/terminal",(req,res,next)=>{try{const value=amount(req.body.amount,85000);done(res,{title:"In-person payment captured",message:"Mock reader collected a card-present payment.",metrics:{Amount:money(value),Reader:"online",Status:"succeeded"},flow:["POS requests connection token","Reader connects","PaymentIntent sent to reader","Customer presents card","Reader processes and captures"],objects:[object("Reader",id("tmr_demo"),"online"),object("ConnectionToken",id("pst_demo"),"ephemeral"),object("PaymentIntent",id("pi_demo"),"card_present"),object("Charge",id("ch_demo"),"captured")]})}catch(e){next(e)}});

router.post("/customer-portal",async(req,res,next)=>{try{if(stripeMode()==="stripe")return required(res,"Customer Portal needs an existing customer","For a reusable lab, first save a Stripe Customer ID after Billing checkout.",["Customer ID persistence"]);done(res,{title:"Customer Portal session ready",message:`Mock portal opened for ${req.body.email}.`,metrics:{Actions:"Update card, switch plan, cancel",Session:"active"},flow:["Authenticate customer","Create portal session","Customer updates billing settings","Webhook synchronizes changes"],objects:[object("Customer",id("cus_demo"),"authenticated"),object("PortalSession",id("bps_demo"),"temporary")]})}catch(e){next(e)}});

router.post("/usage-billing",(req,res,next)=>{try{const units=Number(req.body.units||12500),unit=Number(req.body.unitPrice||5);const total=units*unit;done(res,{title:"Usage invoice calculated",message:"Mock meter events aggregated for the billing period.",metrics:{Units:units.toLocaleString("en-US"),UnitPrice:money(unit),Total:money(total)},flow:["Subscription includes metered price","Application records meter events","Stripe aggregates usage","Invoice calculates amount","Payment runs at period close"],objects:[object("Meter",id("mtr_demo"),"API requests"),object("MeterEvent",id("mtr_evt_demo"),`${units} units`),object("SubscriptionItem",id("si_demo"),"metered price"),object("Invoice",id("in_demo"),"period close")]})}catch(e){next(e)}});

function recipe(name,products,objects,flow,metrics){return (req,res)=>done(res,{title:`${name} recipe completed`,message:`Mock orchestration demonstrates how ${products.join(", ")} converge.`,metrics,flow,objects:objects.map((x,i)=>object(x,id(`${x.toLowerCase().replaceAll(" ","_")}_demo`),i?`step ${i+1}`:"root"))})}
router.post("/recipe-saas",recipe("SaaS Starter",["Checkout","Billing","Payments","Radar","Customer Portal"],["Customer","CheckoutSession","Subscription","Invoice","PaymentIntent"],["Customer chooses plan","Checkout collects payment","Billing activates subscription","Radar evaluates first payment","Portal enables self-service"],{Outcome:"Active subscription",Automation:"Renewals + webhooks"}));
router.post("/recipe-ecommerce",recipe("E-commerce",["Checkout","Tax","Payments","Radar"],["CheckoutSession","TaxCalculation","PaymentIntent","Charge"],["Cart becomes Checkout Session","Tax calculates total","Radar evaluates risk","Payment captures","Webhook fulfills order"],{Outcome:"Paid order",Risk:"normal"}));
router.post("/recipe-marketplace",recipe("Marketplace",["Connect","Payments","Radar"],["Account","PaymentIntent","ApplicationFee","Transfer"],["Seller is onboarded","Buyer payment is evaluated","Platform retains fee","Funds transfer to seller"],{PlatformFee:"$100 MXN",Seller:"$900 MXN"}));
router.post("/recipe-b2b",recipe("B2B Billing",["Invoicing","Tax","Payments"],["Customer","Invoice","TaxCalculation","PaymentIntent"],["Create business customer","Add invoice lines","Calculate tax","Send invoice","Reconcile payment"],{Terms:"Net 30",Status:"Open"}));
router.post("/recipe-usage",recipe("Usage SaaS",["Billing","Meters","Invoicing","Payments"],["Subscription","Meter","MeterEvent","Invoice"],["Start metered subscription","Record usage","Aggregate at period close","Create invoice","Collect payment"],{Units:"12,500",Billing:"Usage based"}));
export default router;

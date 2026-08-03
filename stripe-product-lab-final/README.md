# Stripe Product Lab

Laboratorio React + Express para demostrar productos de Stripe desde una sola pantalla.

## Ejecutar

```bash
npm install
copy .env.example .env
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:4242`

Para Stripe test mode:

```env
STRIPE_MODE=stripe
STRIPE_SECRET_KEY=sk_test_...
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

Reinicia `npm run dev` después de editar `.env`.

## Customer global

La aplicación crea o reutiliza un Customer por email mediante:

```text
POST /api/customers/ensure
```

Frontend:

```text
src/context/DemoCustomerContext.jsx
src/components/CustomerPanel.jsx
```

Backend:

```text
server/src/services/customer.service.js
server/src/routes/customers.routes.js
```

El Customer se envía automáticamente a Payments, Checkout, Billing, Invoicing y Connect. Un Customer no contiene una tarjeta automáticamente: el método de pago se asocia después de confirmar correctamente Payment Element con `setup_future_usage`.

## Mapa de endpoints

### Sistema y consola

| Método | Endpoint | Archivo |
|---|---|---|
| GET | `/api/health` | `server/src/routes/system.routes.js` |
| GET | `/api/console/events` | `server/src/routes/system.routes.js` + `eventStore.js` |
| GET | `/api/console/history` | `server/src/routes/system.routes.js` |

### Customer

| Método | Endpoint | Archivo |
|---|---|---|
| POST | `/api/customers/ensure` | `server/src/routes/customers.routes.js` |

### Payment Element

| Método | Endpoint | Archivo |
|---|---|---|
| POST | `/api/payments/create-intent` | `server/src/routes/payments.routes.js` |

La confirmación del pago está en:

```text
src/components/demos/PaymentElementDemo.jsx
```

### Demos

Todos los endpoints siguientes están en `server/src/routes/demos.routes.js`:

| Método | Endpoint | Uso |
|---|---|---|
| POST | `/api/demos/payments` | PaymentIntent educativo |
| POST | `/api/demos/checkout` | Checkout Session de pago único |
| POST | `/api/demos/elements` | Arquitectura de Elements |
| POST | `/api/demos/payment-links` | Product + Price + Payment Link |
| POST | `/api/demos/billing/create-price` | Crear Product + recurring Price |
| POST | `/api/demos/billing` | Checkout de suscripción |
| POST | `/api/demos/invoicing` | Invoice B2B |
| POST | `/api/demos/radar` | Escenarios de riesgo |
| POST | `/api/demos/connect/create-account` | Crear Express Account + Account Link |
| GET | `/api/demos/connect/accounts/:accountId` | Consultar capabilities y requirements |
| POST | `/api/demos/connect` | Destination PaymentIntent |
| POST | `/api/demos/tax` | Cálculo fiscal educativo |
| POST | `/api/demos/terminal` | Pago presencial simulado |
| POST | `/api/demos/customer-portal` | Customer Portal educativo |
| POST | `/api/demos/usage-billing` | Facturación por consumo simulada |

### Webhooks

| Método | Endpoint | Archivo |
|---|---|---|
| POST | `/api/stripe/webhook` | `server/src/routes/webhook.routes.js` |

Ejecuta:

```bash
stripe listen --forward-to localhost:4242/api/stripe/webhook
```

## Connect

La creación de una connected account solicita:

```js
capabilities: {
  transfers: { requested: true },
  card_payments: { requested: true }
}
```

Antes de crear una destination charge, el backend recupera la cuenta y exige:

```text
account.capabilities.transfers === "active"
```

Solicitar la capability no la activa automáticamente. Debes abrir el Account Link y completar onboarding.

## Estructura

```text
server/src/app.js                         Express y middleware
server/src/routes/                        Endpoints
server/src/services/stripeClient.js       Cliente Stripe y modo mock/stripe
server/src/services/customer.service.js   Customer reutilizable
server/src/services/eventStore.js         SSE y historial de consola
src/api/client.js                         Fetch del frontend
src/context/DemoCustomerContext.jsx       Estado global del comprador
src/components/CustomerPanel.jsx          Editor del Customer
src/components/ProductWorkspace.jsx       Formularios de productos
src/components/demos/PaymentElementDemo.jsx Confirmación real del pago
src/components/demos/ResourceCreatorModules.jsx Crear Price y Account
src/hooks/useLabConsole.js                Consola Request/Response/SSE
```

## Flujo de Connect

```text
Customer comprador (plataforma)
  → PaymentIntent en plataforma
  → transfer_data.destination = Connected Account vendedor
  → application_fee_amount = comisión de plataforma
```

Customer y Connected Account son entidades diferentes.

## Mejoras de experiencia del Customer y el inspector

- El Customer Panel utiliza las variables de tema globales y cambia con light/dark mode.
- Puedes crear o recuperar un Customer por perfil.
- Puedes seleccionar un Customer existente mediante `cus_...` o email.
- El Customer activo se conserva en `localStorage`.
- El Backend Inspector presenta cuatro pasos simples y mantiene el JSON dentro de detalles expandibles.

### Endpoint para Customer existente

```text
POST /api/customers/select
```

Body:

```json
{ "reference": "cus_..." }
```

o:

```json
{ "reference": "customer@example.com" }
```


ENV

# App
PORT=4242
CLIENT_URL=http://localhost:5173
VITE_API_URL=

# mock: all modules work locally without Stripe credentials
# stripe: supported modules call Stripe test mode
STRIPE_MODE=mock

# Stripe test keys
STRIPE_SECRET_KEY=sk_test_...
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional resources for real Stripe demos
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_CONNECTED_ACCOUNT_ID=acct_...

# Optional Connect onboarding redirects
CONNECT_RETURN_URL=http://localhost:5173?connect=return
CONNECT_REFRESH_URL=http://localhost:5173?connect=refresh

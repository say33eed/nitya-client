# nitya — Smart Grocery Marketplace

**Everyday needs, simplified.**

nitya is a full-stack grocery marketplace and delivery platform designed to make everyday shopping easier while giving store managers tools to manage inventory and orders, and administrators a clear view of marketplace operations.

## Live project

- Website: [nitya-client.vercel.app](https://nitya-client.vercel.app)
- API: [nitya-server-j0gx.onrender.com](https://nitya-server-j0gx.onrender.com)
- Client repository: [nitya-client](https://github.com/say33eed/nitya-client)
- Server repository: [nitya-server](https://github.com/say33eed/nitya-server)

## Key features

- **Marketplace:** Featured products, special offers, category browsing, advanced search, filtering, sorting, pagination and detailed product views.
- **Smart shopping:** Smart Basket recommendations and a catalogue-aware Google Gemini assistant for meal ideas, weekly shopping lists, alternatives and quantity guidance.
- **Customer workspace:** Live cart totals, delivery information, checkout, order tracking, cancellation and profile management.
- **Payments:** Cash on delivery and SSLCommerz sandbox checkout, with payment callbacks and transaction records.
- **Store manager workspace:** Store-scoped inventory, image uploads, product creation, editing and deletion, order management and sales analytics.
- **Admin workspace:** Dynamic marketplace statistics, all-user management, role changes, account blocking, manager activation and deactivation, payment transaction filtering and profile management.
- **Authentication:** Better Auth, email/password and Google sign-in, password recovery, session-bound JWTs and role-based authorization.
- **User experience:** Responsive layouts, light and dark themes, consistent product cards, charts, loading indicators, skeletons, contextual empty states and custom error pages.

## Roles and permissions

| Role          | Permissions                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Customer      | Manage own cart, checkout, order history and profile                                                                       |
| Store manager | Manage assigned store inventory, orders and analytics after approval                                                       |
| Admin         | View marketplace analytics, all users and payments; change non-admin roles, block or unblock accounts and approve managers |

Existing administrator accounts are protected from modification through the dashboard. Products and cart items support create, read, update and delete operations with server-side ownership checks.

## Authentication and token storage

Better Auth handles email/password and Google authentication and database-backed sessions. The Express server issues a session-bound HS256 JWT with a 15-minute lifetime, using `jose` and a signing key derived from `BETTER_AUTH_SECRET`. The `nitya_access` cookie is HttpOnly, SameSite=Lax and Secure in production. HttpOnly prevents ordinary browser JavaScript from reading the cookie; it is not stored in localStorage. The same-origin Next.js proxy can exchange an authenticated session for an access token when the cookie is absent. Protected business APIs verify the JWT signature, issuer, audience, expiry and session identity, then check current account status and role. Expired or invalid cookies that remain present may require signing in again. Auth endpoints and gateway callbacks use their own authentication or verification mechanisms.

## Design decision and business rules

A same-origin API proxy keeps browser authentication on the frontend origin while the Express API is deployed separately. Session-bound JWTs retain immediate session revocation and fresh permissions instead of trusting stale role claims. Checkout calculates prices on the server, reserves stock using MongoDB transactions and validates SSLCommerz payments on the server before confirming online payment. Store managers are restricted to their assigned store.

## Demo access

Admin login: dedicated demo credentials are supplied privately to the reviewer with the submission. Use the login page on the live website. No real payment is needed; online checkout uses SSLCommerz sandbox mode.

## Architecture

The Next.js client communicates with the Express API through a same-origin proxy. MongoDB stores application data and supports aggregation-based dashboard analytics. Authentication and authorization are enforced on the server. Cloudinary hosts product images, Gmail API supports password recovery, and Gemini requests are handled by the backend. Secrets are configured through environment variables rather than exposed to browsers.

## Client npm packages

| Package                                                         | Purpose                      |
| --------------------------------------------------------------- | ---------------------------- |
| `next`, `react`, `react-dom`                                    | Application framework and UI |
| `better-auth`                                                   | Authentication client        |
| `lucide-react`                                                  | Interface icons              |
| `motion`                                                        | UI animation                 |
| `zod`                                                           | Schema validation            |
| `tailwindcss`, `@tailwindcss/postcss`, `postcss`                | Styling and CSS processing   |
| `typescript`, `@types/node`, `@types/react`, `@types/react-dom` | Type checking                |
| `eslint`, `eslint-config-next`, `prettier`                      | Code quality and formatting  |
| `vitest`, `@playwright/test`                                    | Testing tools                |

## Local development

Requires Node.js 24.x and npm 11 or later. Start the server using its repository instructions first.

```bash
git clone https://github.com/say33eed/nitya-client.git
cd nitya-client
npm ci
```

Create `.env.local` from `.env.example` and configure:

```dotenv
API_ORIGIN=http://127.0.0.1:4000
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run lint
npm run build
```

The client is deployed on Vercel with `API_ORIGIN` pointing to the deployed API.

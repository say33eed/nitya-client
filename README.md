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
- **Admin workspace:** Dynamic marketplace statistics, manager activation and deactivation, payment transaction filtering and profile management.
- **Authentication:** Better Auth, email/password and Google sign-in, password recovery and role-based authorization.
- **User experience:** Responsive layouts, light and dark themes, consistent product cards, charts, loading indicators, skeletons, contextual empty states and custom error pages.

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

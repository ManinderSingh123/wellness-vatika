# Wellness Vatika

A responsive Angular prototype for the Wellness Vatika public storefront and member experience. Built with Angular 22, standalone components, routing, and SCSS.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:4300/`.

## Prototype routes

- `/` — Public page with a three-slide hero, product ranges, ingredient stories, FAQ, and contact section
- `/login` — Member sign-in screen
- `/member/dashboard` — Member dashboard and team preview
- `/member/register-user` — Preview of the new-member registration form
- `/admin/dashboard` — Admin dashboard with JSON-backed sample metrics
- `/admin/ecommerce/orders` — Search, filter, and update sample orders
- `/admin/ecommerce/products` — Search and manage the sample product catalog
- `/admin/ecommerce/stock` — Filter inventory and adjust stock quantities
- `/admin/ecommerce/categories` — Search and manage product categories

Admin sample records are loaded from `public/mock-data/admin-data.json`. Admin edits work in memory for the current browser session and reset on refresh; no backend is connected. Authentication, account creation, password recovery, product checkout, and member data are also not connected. Do not enter real credentials or personal information.

## Build and tests

```bash
npm run build
npm test -- --watch=false
```

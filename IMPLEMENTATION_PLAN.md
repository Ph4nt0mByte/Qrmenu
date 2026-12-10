# Implementation Plan: Multi-Tenant Restaurant QR Menu & Delivery Bridge

## 1. Tech Stack & Dependencies
- **Backend (`/backend`)**: Node.js + TypeScript + Express + `pg` + `bcryptjs` + `jsonwebtoken` + `multer` + `sharp` + `cors` + `dotenv` + `zod` (request validation).
  - Dev dependencies: `typescript`, `ts-node-dev` (or `tsx`), `@types/node`, `@types/express`, `@types/bcryptjs`, `@types/jsonwebtoken`, `@types/multer`, `@types/cors`.
- **Frontend (`/frontend`)**: Vite + React + TypeScript + Tailwind CSS + `lucide-react` + `react-router-dom` + `qr-code-styling` + `jspdf` (for printable Table Tent / Sticker PDF export).
- **Database**: PostgreSQL with `pgcrypto` extension, all tables prefixed with `qr_`.
- **Storage**: Local disk `/uploads/qr-menu/` served statically by Express (`/uploads/qr-menu/...`) and Nginx in production.

---

## 2. Target Directory Structure

```text
Qrmenu/
├── IMPLEMENTATION_PLAN.md
├── ecosystem.config.js
├── nginx.qr-menu.conf.example
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── src/
│       ├── server.ts
│       ├── config/
│       │   ├── env.ts
│       │   ├── db.ts
│       │   └── upload.ts
│       ├── middleware/
│       │   ├── auth.ts
│       │   └── errorHandler.ts
│       ├── migrations/
│       │   ├── 001_init.sql
│       │   └── seed.ts
│       └── modules/
│           ├── auth/
│           │   ├── auth.routes.ts
│           │   └── auth.controller.ts
│           ├── admin/
│           │   ├── admin.routes.ts
│           │   └── admin.controller.ts
│           ├── merchant/
│           │   ├── merchant.routes.ts
│           │   └── merchant.controller.ts
│           ├── public/
│           │   ├── public.routes.ts
│           │   └── public.controller.ts
│           └── sync/
│               ├── sync.routes.ts
│               └── sync.controller.ts
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── types/
        │   └── index.ts
        ├── api/
        │   └── client.ts
        ├── context/
        │   └── AuthContext.tsx
        ├── hooks/
        │   └── useMenuData.ts
        ├── themes/
        │   └── themes.ts
        ├── components/
        │   ├── ProtectedRoute.tsx
        │   ├── admin/
        │   │   ├── RestaurantTable.tsx
        │   │   └── RegisterRestaurantModal.tsx
        │   ├── dashboard/
        │   │   ├── DashboardLayout.tsx
        │   │   ├── MenuManager.tsx
        │   │   ├── ItemDrawer.tsx
        │   │   ├── AppearanceEditor.tsx
        │   │   ├── MobilePreview.tsx
        │   │   └── QrStudio.tsx
        │   └── menu-themes/
        │       ├── PublicMenuShell.tsx
        │       ├── MidnightDarkTheme.tsx
        │       ├── CleanMinimalTheme.tsx
        │       ├── PhotoGridTheme.tsx
        │       ├── ClassicEditorialTheme.tsx
        │       └── VibrantLocalTheme.tsx
        └── pages/
            ├── LoginPage.tsx
            ├── AdminPage.tsx
            ├── DashboardPage.tsx
            └── PublicMenuPage.tsx
```

---

## 3. Database Schema & Migrations (`backend/src/migrations/001_init.sql`)
- Enable `CREATE EXTENSION IF NOT EXISTS "pgcrypto";`.
- Create tables:
  1. `qr_restaurants` (`id` UUID PK, `delivery_platform_id` UUID NULL, `name`, `slug` UNIQUE, `tagline`, `phone`, `address`, `wifi_name`, `wifi_password`, `logo_url`, `cover_url`, `theme_id` default `'midnight-dark'`, `accent_color` default `'#F59E0B'`, `default_lang` default `'en'`, `delivery_url`, `is_active` default `true`, `created_at`, `updated_at`).
  2. `qr_users` (`id` UUID PK, `restaurant_id` UUID NULL REFERENCES `qr_restaurants(id)` ON DELETE CASCADE, `name`, `email` UNIQUE, `password_hash`, `role` CHECK `('SUPER_ADMIN', 'MERCHANT')`, `is_active` default `true`, `created_at`).
  3. `qr_categories` (`id` UUID PK, `restaurant_id` UUID NOT NULL REFERENCES `qr_restaurants(id)` ON DELETE CASCADE, `name_en`, `name_am`, `name_om`, `sort_order` default `0`, `is_visible` default `true`, `created_at`).
  4. `qr_items` (`id` UUID PK, `category_id` UUID NOT NULL REFERENCES `qr_categories(id)` ON DELETE CASCADE, `restaurant_id` UUID NOT NULL REFERENCES `qr_restaurants(id)` ON DELETE CASCADE, `name_en`, `name_am`, `name_om`, `description_en`, `description_am`, `description_om`, `price` DECIMAL(10,2), `currency` default `'ETB'`, `image_url`, `is_fasting` default `false`, `is_spicy` default `false`, `is_popular` default `false`, `is_available` default `true`, `sort_order` default `0`, `created_at`, `updated_at`).
- Create indexes: `idx_qr_restaurants_slug`, `idx_qr_categories_restaurant`, `idx_qr_items_category`.
- `seed.ts`: Idempotent script that inserts a default `SUPER_ADMIN` user from env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) if not present.

---

## 4. Backend Implementation (`/api/qr`)
1. **Auth & RBAC (`middleware/auth.ts`)**:
   - `authenticateJWT`: Extracts `Bearer <token>`, verifies with `JWT_SECRET`, attaches `req.user = { id, role, restaurantId }`.
   - `requireRole(...roles)`: Returns `403` if `req.user.role` is not in `roles`.
2. **Image Upload (`config/upload.ts`)**:
   - `multer.memoryStorage()` with 5MB limit and image MIME filter (`jpeg`, `png`, `webp`).
   - `processAndSaveImage(buffer, subfolder)`: Uses `sharp(buffer).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(...)` into `/uploads/qr-menu/<subfolder>/<uuid>.webp` and returns `/uploads/qr-menu/<subfolder>/<uuid>.webp`.
3. **Endpoints**:
   - `POST /api/qr/auth/login`: Validates email/password, checks `is_active`, returns `{ token, user: { id, name, email, role, restaurantId } }`.
   - `GET /api/qr/auth/me`: Returns current user + restaurant summary (if `MERCHANT`).
   - `GET /api/qr/admin/restaurants`: `SUPER_ADMIN` only. Supports `?search=` and `?status=`. Returns restaurants with item counts.
   - `POST /api/qr/admin/restaurants`: `SUPER_ADMIN` only. Runs inside a DB transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) to insert `qr_restaurants` and initial `MERCHANT` user in `qr_users`.
   - `PATCH /api/qr/admin/restaurants/:id`: `SUPER_ADMIN` only. Updates restaurant fields, `is_active`, `delivery_platform_id`, `delivery_url`, or resets merchant password.
   - `DELETE /api/qr/admin/restaurants/:id`: `SUPER_ADMIN` only. Deletes or soft-disables restaurant.
   - `GET /api/qr/merchant/restaurant` & `PATCH /api/qr/merchant/restaurant`: `MERCHANT` only, scoped to `req.user.restaurantId`.
   - `POST /api/qr/merchant/upload`: `MERCHANT` only. Multipart `file` -> `sharp` WebP -> returns `{ url }`.
   - `GET/POST/PATCH/DELETE /api/qr/merchant/categories` + `PATCH /api/qr/merchant/categories/reorder`: `MERCHANT` only, scoped to `req.user.restaurantId`.
   - `GET/POST/PATCH/DELETE /api/qr/merchant/items` + `PATCH /api/qr/merchant/items/reorder`: `MERCHANT` only, scoped to `req.user.restaurantId`.
   - `GET /api/qr/public/menu/:slug`: Public. Returns `{ restaurant, categories, items }`. Returns `404` if slug not found or `403` if `is_active === false`.
   - `POST /api/qr/internal/sync-from-delivery`: Protected by `X-Internal-Key` header matching `INTERNAL_API_KEY`. Upserts `qr_categories` and `qr_items` by `delivery_platform_id`.

---

## 5. Frontend Implementation
1. **Auth & Routing (`App.tsx`, `AuthContext.tsx`, `ProtectedRoute.tsx`)**:
   - Store JWT in `localStorage`, hydrate `/api/qr/auth/me` on mount.
   - `/login` redirects `SUPER_ADMIN` -> `/admin`, `MERCHANT` -> `/dashboard`.
   - Protect `/admin` (`SUPER_ADMIN`) and `/dashboard/*` (`MERCHANT`).
2. **Super Admin Portal (`/admin`)**:
   - Metrics cards (Total Restaurants, Active Menus, Total Dishes).
   - Restaurant table/cards with `/r/:slug` link, `Active`/`Suspended` toggle, `delivery_platform_id` badge, Edit, Reset Password, and Preview Menu actions.
   - Register Restaurant modal with auto-slugify, phone, address, optional `delivery_platform_id` & `delivery_url`, and merchant account fields + random password generator.
3. **Merchant Dashboard (`/dashboard`)**:
   - Mobile-first bottom/top tab navigation:
     - `/dashboard/menu`: Category list with `+ Add Category` & up/down reorder; item list with instant `is_available` toggle switch; Add/Edit Item drawer with `EN`/`AM`/`OM` inputs, price (`ETB`), image upload, and `Fasting`/`Spicy`/`Popular` toggles.
     - `/dashboard/appearance`: 5-theme selector + accent color picker with **live mobile preview** (`MobilePreview.tsx`), plus logo/cover upload, tagline, phone, and Guest Wi-Fi fields.
     - `/dashboard/qr`: `QrStudio.tsx` using `qr-code-styling` encoding `https://<domain>/r/<slug>` (with optional `?table=N` input and center logo overlay). Export buttons for **PNG (1024x1024)**, **SVG**, and **Printable Table Tent / Sticker PDF** (`jspdf`).
4. **Public Menu (`/r/:slug`)**:
   - `useMenuData(slug)` hook fetching `/api/qr/public/menu/:slug`.
   - Reads `?table=` (displays `Table N` pill) and `?lang=` (`en` | `am` | `om`).
   - Shared `PublicMenuShell` + 5 theme components (`midnight-dark`, `clean-minimal`, `photo-grid`, `classic-editorial`, `vibrant-local`) driven by `themes.ts`.
   - Sticky category pills (`All` + categories), client-side search, **Fasting Only (`የጾም`)** filter chip, Wi-Fi modal, item detail bottom sheet/modal, and sticky **"Order Delivery"** CTA when `delivery_url` is set.

---

## 6. Deployment & Verification
- `ecosystem.config.js` for PM2 (backend process).
- `nginx.qr-menu.conf.example` proxying `/api/qr` and serving `/uploads/qr-menu/` + frontend `dist/`.
- **Verification**:
  - Backend: `npx tsc --noEmit` passes with zero errors.
  - Frontend: `npx tsc --noEmit` and `npm run build` pass with zero errors.

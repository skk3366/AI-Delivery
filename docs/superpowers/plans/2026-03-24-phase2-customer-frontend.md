# Phase 2: Customer Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete customer-facing mobile-first frontend for the food delivery app using Vue3 + Vite.

**Architecture:** Vue3 SPA with Vite, Pinia for state management, Vue Router for navigation, Axios for API calls, Socket.IO-client for real-time order updates. Mobile-first design with a bottom tab navigation bar. API base URL `http://localhost:3000/api`.

**Tech Stack:** Vue3, Vite, Pinia, Vue Router, Axios, socket.io-client

**Spec:** `docs/superpowers/specs/2026-03-24-ai-delivery-design.md`

---

## File Structure

```
packages/customer/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.ts                    # App entry: createApp, router, pinia
    App.vue                    # Root component
    style.css                  # Global styles (mobile-first)
    api/
      index.ts                 # Axios instance with interceptors
      auth.ts                  # sendCode, login
      merchant.ts              # getMerchants, getMerchant, getMenu
      order.ts                 # createOrder, getOrders, getOrder
      review.ts                # createReview, getReviews
      payment.ts               # createPayment, paymentCallback
      user.ts                  # getProfile, updateProfile, manageAddress
    stores/
      auth.ts                  # User token, login/logout
      cart.ts                  # Cart items, add/remove/clear
    router/
      index.ts                 # Routes + navigation guards
    composables/
      useSocket.ts             # Socket.IO connection management
    views/
      Login.vue                # Phone + code login
      Home.vue                 # Search + categories + merchant list
      MerchantDetail.vue       # Left categories + right dishes + cart
      Cart.vue                 # Cart review before checkout
      Checkout.vue             # Address + remark + pay
      OrderList.vue            # Orders by status tabs
      OrderDetail.vue          # Order info + status tracking + review
      Review.vue               # Star rating + text
      Profile.vue              # User info + address management
    components/
      TabBar.vue               # Bottom navigation
      MerchantCard.vue         # Merchant list item
      DishItem.vue             # Dish row in menu
      CartBar.vue              # Floating cart summary on merchant page
      OrderStatusBadge.vue     # Status chip
      AddressForm.vue          # Address input modal
      StarRating.vue           # Clickable star rating
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `packages/customer/package.json`
- Create: `packages/customer/index.html`
- Create: `packages/customer/vite.config.ts`
- Create: `packages/customer/tsconfig.json`
- Create: `packages/customer/src/main.ts`
- Create: `packages/customer/src/App.vue`
- Create: `packages/customer/src/style.css`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@ai-delivery/customer",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.5.0",
    "vue-router": "^4.5.0",
    "pinia": "^2.3.0",
    "axios": "^1.7.0",
    "socket.io-client": "^4.8.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.2.0",
    "typescript": "^5.7.0",
    "vite": "^6.1.0",
    "vue-tsc": "^2.2.0"
  }
}
```

- [ ] **Step 2: Create index.html, vite.config.ts, tsconfig.json**

Standard Vite + Vue3 + TS config. Proxy `/api` to `http://localhost:3000` in vite.config.ts.

- [ ] **Step 3: Create src/main.ts, App.vue, style.css**

main.ts: `createApp(App).use(router).use(pinia).mount('#app')`

style.css: Mobile-first reset, CSS variables for colors, bottom safe area padding.

- [ ] **Step 4: Install dependencies and verify dev server starts**

Run: `pnpm install` then `pnpm dev:customer`
Expected: Vite dev server on http://localhost:5173

- [ ] **Step 5: Commit**

```
git add -A && git commit -m "feat(customer): scaffold Vue3 + Vite project"
```

---

## Task 2: API Layer

**Files:**
- Create: `packages/customer/src/api/index.ts`
- Create: `packages/customer/src/api/auth.ts`
- Create: `packages/customer/src/api/merchant.ts`
- Create: `packages/customer/src/api/order.ts`
- Create: `packages/customer/src/api/review.ts`
- Create: `packages/customer/src/api/payment.ts`
- Create: `packages/customer/src/api/user.ts`

- [ ] **Step 1: Create Axios instance with interceptors**

api/index.ts: Base URL `/api`, request interceptor adds `Authorization: Bearer <token>`, response interceptor unwraps `{ code, data }` pattern, 401 redirects to login.

- [ ] **Step 2: Create all API modules**

Each module exports functions matching the backend endpoints. Example:
```typescript
// api/merchant.ts
export const getMerchants = (params?: { page?: number; category?: string; keyword?: string }) =>
  request.get('/merchants', { params });
export const getMenu = (merchantId: number) =>
  request.get(`/merchants/${merchantId}/menu`);
```

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add API layer with Axios"
```

---

## Task 3: Pinia Stores

**Files:**
- Create: `packages/customer/src/stores/auth.ts`
- Create: `packages/customer/src/stores/cart.ts`

- [ ] **Step 1: Create auth store**

State: `token`, `user` (id, phone, nickname, avatar, addresses).
Actions: `login(phone, code)`, `logout()`, `loadProfile()`.
Getters: `isLoggedIn`.
Persist token to localStorage.

- [ ] **Step 2: Create cart store**

State: `items` array of `{ dishId, name, price, quantity, merchantId, merchantName }`.
Actions: `addItem(dish)`, `removeItem(dishId)`, `updateQuantity(dishId, qty)`, `clearCart()`.
Getters: `totalPrice`, `totalCount`, `merchantId` (validates single-merchant cart).

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add auth and cart Pinia stores"
```

---

## Task 4: Router + TabBar

**Files:**
- Create: `packages/customer/src/router/index.ts`
- Create: `packages/customer/src/components/TabBar.vue`

- [ ] **Step 1: Create router with guards**

Routes: /, /login, /merchant/:id, /cart, /checkout, /orders, /order/:id, /review/:orderId, /profile.
Navigation guard: redirect to /login if no token (except public routes).

- [ ] **Step 2: Create TabBar component**

4 tabs: Home, Orders, Cart, Profile. Icons use emoji or unicode. Active state highlight.

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add router with guards and TabBar"
```

---

## Task 5: Login Page

**Files:**
- Create: `packages/customer/src/views/Login.vue`

- [ ] **Step 1: Implement login page**

Phone input + send code button (60s cooldown) + code input + login button.
On success: save token/user to auth store, redirect to home.

- [ ] **Step 2: Commit**

```
git commit -m "feat(customer): add login page"
```

---

## Task 6: Home Page

**Files:**
- Create: `packages/customer/src/views/Home.vue`
- Create: `packages/customer/src/components/MerchantCard.vue`

- [ ] **Step 1: Implement home page**

- Search bar at top
- Horizontal scrollable category filter (from MERCHANT_CATEGORIES)
- Merchant list (MerchantCard) with infinite scroll / pagination
- Each card shows: name, category icon, rating, delivery fee, min order

- [ ] **Step 2: Commit**

```
git commit -m "feat(customer): add home page with search and merchant list"
```

---

## Task 7: Merchant Detail Page

**Files:**
- Create: `packages/customer/src/views/MerchantDetail.vue`
- Create: `packages/customer/src/components/DishItem.vue`
- Create: `packages/customer/src/components/CartBar.vue`

- [ ] **Step 1: Implement merchant detail with menu**

- Merchant header: name, rating, delivery info
- Left sidebar: category list (sticky, highlights active category)
- Right area: dishes grouped by category
- Each DishItem: name, description, price, +/- quantity buttons
- CartBar at bottom: item count, total price, "去结算" button

- [ ] **Step 2: Commit**

```
git commit -m "feat(customer): add merchant detail with menu and cart"
```

---

## Task 8: Cart + Checkout + Payment

**Files:**
- Create: `packages/customer/src/views/Cart.vue`
- Create: `packages/customer/src/views/Checkout.vue`

- [ ] **Step 1: Implement cart page**

Show all cart items, allow quantity adjustment, show total. "去结算" button.

- [ ] **Step 2: Implement checkout page**

- Address selector (from user addresses or add new)
- Order items summary
- Remark input
- Total display (items + delivery fee)
- "提交订单" button -> calls POST /api/orders -> calls POST /api/payment/callback (mock pay)

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add cart, checkout and mock payment"
```

---

## Task 9: Order List + Order Detail

**Files:**
- Create: `packages/customer/src/views/OrderList.vue`
- Create: `packages/customer/src/views/OrderDetail.vue`
- Create: `packages/customer/src/components/OrderStatusBadge.vue`

- [ ] **Step 1: Implement order list**

- Tab bar: All / Pending / In Progress / Completed
- Order cards: merchant name, status badge, items preview, total, time

- [ ] **Step 2: Implement order detail**

- Order status timeline (visual progress)
- Items list
- Address info
- "去评价" button if status=completed and not reviewed
- "去支付" button if status=pending_payment

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add order list and detail pages"
```

---

## Task 10: Review + Profile

**Files:**
- Create: `packages/customer/src/views/Review.vue`
- Create: `packages/customer/src/views/Profile.vue`
- Create: `packages/customer/src/components/StarRating.vue`
- Create: `packages/customer/src/components/AddressForm.vue`

- [ ] **Step 1: Implement review page**

Star rating (1-5) + text input + submit.

- [ ] **Step 2: Implement profile page**

- User info display (phone, nickname)
- Address list management (add/delete/set default)
- Logout button

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add review and profile pages"
```

---

## Task 11: WebSocket Integration

**Files:**
- Create: `packages/customer/src/composables/useSocket.ts`

- [ ] **Step 1: Create socket composable**

Connect with user JWT token. Listen for `order_status_changed` event. Update order in order list/detail when status changes. Auto-connect on login, disconnect on logout.

- [ ] **Step 2: Integrate into order pages**

OrderList and OrderDetail listen for real-time updates.

- [ ] **Step 3: Commit**

```
git commit -m "feat(customer): add WebSocket for real-time order updates"
```

---

## Task 12: Root package.json Update + Final Verification

- [ ] **Step 1: Verify dev:customer script works**

Ensure `pnpm dev:customer` starts the Vite dev server correctly.

- [ ] **Step 2: Full flow manual test**

Login -> Browse merchants -> Add to cart -> Checkout -> Pay -> View order -> Review.

- [ ] **Step 3: Final commit**

```
git commit -m "feat(customer): Phase 2 customer frontend complete"
```

---

## Summary

| Task | Description | Key Files |
|------|-------------|-----------|
| 1 | Project scaffolding | package.json, vite.config, main.ts |
| 2 | API layer | api/*.ts |
| 3 | Pinia stores | stores/auth.ts, stores/cart.ts |
| 4 | Router + TabBar | router/index.ts, TabBar.vue |
| 5 | Login page | Login.vue |
| 6 | Home page | Home.vue, MerchantCard.vue |
| 7 | Merchant detail + menu | MerchantDetail.vue, DishItem.vue, CartBar.vue |
| 8 | Cart + checkout + payment | Cart.vue, Checkout.vue |
| 9 | Order list + detail | OrderList.vue, OrderDetail.vue |
| 10 | Review + profile | Review.vue, Profile.vue |
| 11 | WebSocket integration | useSocket.ts |
| 12 | Final verification | Integration test |

**Next phase:** Phase 3 - Merchant Frontend (Vue3)

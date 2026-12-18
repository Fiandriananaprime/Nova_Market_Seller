# Nova Market Seller

Frontend application for sellers on the Nova Market marketplace.

## Overview

Nova Market Seller is the seller portal of Nova Market, a multi-vendor e-commerce platform.

It will allow sellers to manage their shop, products, orders and other seller-related operations.

## Tech Stack

- React
- Vite
- TypeScript
- Tailwind CSS
- React i18next

## Features

### Authentication

- [ ] Login
- [ ] Seller registration
- [ ] Authentication state
- [ ] Protected routes

### Dashboard

- [ ] Seller overview
- [ ] Sales statistics
- [ ] Orders overview
- [ ] Product overview

### Products

- [ ] Product list
- [ ] Create product
- [ ] Edit product
- [ ] Product details
- [ ] Product status

### Orders

- [ ] Order list
- [ ] Order details
- [ ] Order status management

### Shop

- [ ] Shop profile
- [ ] Shop information
- [ ] Shop settings

## Project Structure

```text
src/
├── assets/
├── components/
├── features/
├── layouts/
├── pages/
├── routes/
├── services/
├── i18n/
├── types/
├── App.tsx
└── main.tsx

## Shared contracts

- `@Fiandriananaprime/nova_api_type` is pinned to exact version `2.0.1` for shared API types.
- Product images are uploaded directly to Firebase Storage and only `{ path, isDefault }` is sent to the backend.
- Install with `npm ci` (read access to GitHub Packages required). Verify with `npm test` and `npm run build`. CI runs on pull requests.

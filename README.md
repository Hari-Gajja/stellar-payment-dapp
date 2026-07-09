# Stellar Payments

A polished Stellar Testnet payment dApp built with React, TypeScript, Vite, Motion, Freighter Wallet, and the Stellar SDK.

## Overview

This project demonstrates a real Freighter-based Stellar workflow focused on Testnet payments. It lets a user connect a wallet, inspect the live XLM balance, build a payment, sign it in Freighter, and submit it to Horizon with clear success or error feedback.

## Features

- Freighter wallet connect and disconnect flow
- Automatic Stellar Testnet network detection
- Live XLM balance loading from Horizon
- Testnet payment creation, signing, and submission
- Transaction status, hash output, and error handling
- Responsive, minimal, product-style interface

## Tech Stack

- React 19
- TypeScript
- Vite
- `motion`
- `lucide-react`
- `@stellar/freighter-api`
- `@stellar/stellar-sdk`

## Getting Started

### Prerequisites

- Node.js 18 or newer
- Freighter Wallet browser extension installed
- Freighter switched to Stellar Testnet

### Install dependencies

```bash
npm install
```

### Run locally

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## Screenshots

Add the provided images to the `screenshots/` folder using the filenames below.

### Freighter connection request
![Freighter connection request](./screenshots/freighter-connect-request.png.jpg)

Freighter asks the user to connect the wallet before the app can read the address or start a transaction.

### Freighter transaction confirmation
![Freighter transaction confirmation](./screenshots/freighter-confirm-transaction.png.jpg)

Freighter prompts the user to approve a Testnet payment before signing it.

### Transaction history view
![Transaction history view](./screenshots/freighter-history.png.jpg)

Freighter shows recent wallet activity, including sends and account history.

### Wallet connected payment result
![Wallet connected payment result](./screenshots/wallet-connected-payment-result.jpg)

The app shows a connected wallet, live balance, and a successful submitted payment result.

### Wallet connected dashboard
![Wallet connected dashboard](./screenshots/wallet-connected-dashboard.jpg)

The connected dashboard shows wallet status, balance, and the primary Testnet actions.

## Repository

Public GitHub repository: https://github.com/Hari-Gajja/stellar-payment-dapp.git

## Notes

- Freighter must be set to Stellar Testnet before connecting.
- The app is intentionally testnet-only.
- Keep all screenshots in the `screenshots/` folder at the project root.

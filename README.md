# Gift Shopping App

A simple React Native gift-shopping application built to demonstrate how [Measure](https://measure.sh/) and [Vorflux](https://vorflux.com/) can work together to monitor, investigate and fix production crashes.

The application provides a basic shopping experience where users can browse gifts, add products to their cart and proceed to checkout. It serves as the example project for demonstrating how production monitoring data from Measure can be used by Vorflux to investigate application errors against an existing codebase.

## App Screenshots

The following screenshots show the main screens of the application.

### Discover Screen


![Discover Screen](assets/images/outputs/home.png)

### Checkout Screen

![Checkout Screen](assets/images/outputs/checkout.png)

### Order Confirmation

![Order Confirmation Screen](assets/images/outputs/success.png)

## Features

- Browse available gifts.
- View product details.
- Add products to the shopping cart.
- Manage cart items.
- Calculate order subtotal, delivery fee and total.
- Enter customer and delivery information during checkout.
- Place a demo order and view the order confirmation screen.

> **Note:** This is a demonstration application. Checkout does not process real payments or collect payment details.

## Technologies Used

- **React Native** – Cross-platform mobile application framework.
- **Expo** – React Native development platform.
- **Expo Router** – File-based application navigation.
- **TypeScript** – Application development with static typing.
- **Zustand** – State management for shopping cart functionality.
- **Measure** – Application monitoring and production error investigation.
- **Vorflux** – AI-assisted software development and debugging.

## Getting Started

### Prerequisites

Before running the application, ensure you have the following installed:

- Node.js
- npm or another compatible package manager
- Expo Go or an Android/iOS development environment

### Installation

Clone the repository:

```bash
git clone <repository-url>
```

Navigate into the project directory:

```bash
cd <project-directory>
```

Install the project dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

Follow the instructions displayed in the terminal to run the application on an emulator, simulator or supported physical device.

## Reproduce CI checks

Use Node.js 24 (24.3.0 or later) and the committed npm lockfile:

```bash
npm ci --no-audit --no-fund
npm test
CI=1 npm run lint
CI=1 npm run typecheck
```

Keep install lifecycle scripts enabled. The existing `postinstall` command runs
`patch-package` and applies `patches/expo-modules-jsi+58.0.24.patch`.
Do not replace the locked install with dependency upgrades.

The TypeScript command generates ignored Expo route declarations before checking
types. It uses Expo's documented headless command, `expo customize tsconfig.json`.
Do not commit or cache `.expo/types` or `expo-env.d.ts`.

GitHub Actions runs these checks on pull requests and pushes to `master`.
Pull requests use the exact head commit. The job records the commit and runtime
versions, caches npm downloads only, and has read-only repository permissions.

The existing checkout tests cover malformed carts, cart changes after render,
delivery validation, totals, cart actions, and demo order completion.
These mocked JavaScript checks do not verify a native build, device behavior,
payment processing, or monitoring delivery. CI does not activate collection.

## Measure and Vorflux Integration

This project demonstrates a workflow that connects production monitoring with AI-assisted debugging.

The workflow involves:

1. **Monitor the application with Measure:** Capture application errors and collect relevant runtime information when a crash occurs.
2. **Connect Measure to Vorflux:** Use the Model Context Protocol (MCP) to make relevant monitoring information accessible to Vorflux.
3. **Investigate the crash:** Let Vorflux examine the captured error information and compare it with the existing React Native codebase.
4. **Implement a fix:** Use Vorflux to propose and implement a correction.
5. **Review the changes:** Validate the proposed fix and review the resulting code changes before merging.


## Project Purpose

This application is a practical example of how Measure and Vorflux can complement each other:

- Measure provides visibility into issues occurring during application runtime.
- Vorflux uses the available monitoring context alongside the application codebase to investigate and address those issues.

Together, they demonstrate how production monitoring and AI-assisted development can form a continuous debugging workflow.

## Resources

- [Measure Documentation](https://measure.sh/docs)
- [Measure Website](https://measure.sh/)
- [Vorflux Website](https://vorflux.com/)
- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/docs/getting-started)

---

Built as a demonstration project for exploring production crash investigation with Measure and Vorflux.

# Poly

Autonomous Polymarket pairing bot scaffolding written in TypeScript. The repository captures the high level architecture, configuration, and critical utilities required to implement the strategy described in the functional specification.

## Features

- Config loader with schema validation (YAML + Zod).
- Strategy phase scheduler that maps the current time within an hour to strategy phases and caps.
- Pairing helpers for calculating weak leg targets, pairing-only enforcement, and forced loss logic.
- In-memory inventory manager to track open first legs and transition them through lifecycle states.
- Secret bootstrap utilities for encrypting the trading key material using AES-256-GCM with PBKDF2-derived keys.
- HTTP health server placeholder exposing `/health` and `/metrics` endpoints for ops integration.
- Strategy engine skeleton orchestrating market discovery, order placement hooks, and pairing logic.
- Unit tests covering phase calculations, pairing helpers, and duration parsing.

## Getting started

```bash
npm install
npm run build
npm start
```

During development you can use hot reloading with:

```bash
npm run dev
```

The default configuration lives in `config/config.default.yaml`. Override it by setting `CONFIG_PATH` to an alternate YAML file.

### Secrets bootstrap

On the first run set the following environment variables:

- `PRIVATE_KEY` – raw private key string used for signing orders/transactions.
- `KEYSTORE_PASSWORD` – password used to encrypt the key locally.

The process will encrypt the key into `config/.secrets/key.enc` (path configurable) and instruct you to remove the plain value from the environment.

### Testing

```bash
npm test
```

## Next steps

This repository provides a structured baseline ready to integrate with real Polymarket services. The remaining work involves wiring the placeholders in `StrategyEngine` dependencies to production-grade implementations (Gamma discovery, CLOB execution, MongoDB persistence, MERGE batching, observability, etc.).

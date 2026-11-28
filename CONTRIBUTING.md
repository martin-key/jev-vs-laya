# Contributing to Jev vs Laya

Thanks for helping improve the project! This guide explains how to get set up
and what we look for in a pull request.

## Development setup

1. Install Node.js 22.12 or newer (`.nvmrc` pins the version we use).
2. `npm ci`
3. `npm run dev` and open http://localhost:3000

You do not need API keys to work on the UI: engines without keys run a local
simulation.

## Before you open a pull request

Run the same checks CI runs:

```bash
npm run check   # lint, typecheck, format check, unit tests
npm run build   # static export
```

Please also:

- Keep pull requests focused on one change and describe what and why.
- Add or update tests in `src/lib/__tests__` for logic changes.
- Keep game logic in `src/lib/games` pure and deterministic (no React, no `Math.random`; use the seeded RNG).
- Keep the app frontend-only. Do not add a backend, analytics or anything that sends API keys anywhere except the configured endpoints.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages, e.g. `feat(snake): show path preview`.

## Adding a new demo

1. Put the game or task logic in `src/lib/games/<name>.ts` with a `describe…` function that turns state into text, plus a heuristic for the simulator.
2. Build an `ArenaGame` (see `src/app/snake/SnakeArena.tsx`) and render it with `GameLane`.
3. Add a route under `src/app/<name>/` and a card on the home page.

## Reporting bugs and requesting features

Use the issue templates. For security issues, see [SECURITY.md](SECURITY.md).

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

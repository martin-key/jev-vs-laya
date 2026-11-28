# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them
privately through GitHub: open the repository's **Security** tab and choose
**Report a vulnerability**. Include a description, steps to reproduce and the
affected version or commit. We aim to acknowledge reports within 3 business days.

## How the app handles API keys

- Keys are stored only in the browser's `localStorage` under `jev-vs-laya:settings:v1`.
- Keys are sent only as `Authorization: Bearer` headers to the endpoints the user configures.
- The static build has no backend and no analytics. In development (`npm run dev`) a local proxy route forwards API calls, including the key, to the configured `https://` endpoint and nowhere else.

Anyone with access to the browser profile can read `localStorage`, so avoid
saving production keys on shared machines and use **Forget saved keys** when done.

# Nexora AI Studio

A responsive dark-mode AI studio starter with a server-side Gemini API proxy, chat UI, prompt enhancer, code block rendering, sandboxed HTML preview, model controls, local demo credits, saved prompts, history, and a payment checkout shell.

## Requirements
- Node.js 18+ (Node 20+ recommended)
- A Gemini API key from Google AI Studio

## Run locally
1. Extract the ZIP and open the project folder in a terminal.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Important implementation boundaries
- **Gemini:** API calls go through `server.js`; the key is never sent to the browser. The current implementation sends text conversation turns. The image picker previews an attachment but full image understanding requires implementing Gemini's `inline_data` multimodal request path.
- **Credits:** The 50-credit wallet is a local-device demo counter in `localStorage`, not a secure production wallet. Do not sell credits or treat this as authoritative billing. Production requires authentication and server-side transactional accounting.
- **Payments:** The checkout UI is a non-production shell. The verification endpoint intentionally fails closed and never grants credits. A TID and screenshot are not proof of payment. To enable paid credits, integrate the relevant official EasyPaisa/JazzCash merchant APIs, validate signed server-to-server callbacks, verify merchant account, amount, currency, settlement status, and unique transaction ID, then credit the user's authenticated server-side wallet in one database transaction. Never trust a browser callback or local storage.
- **Production:** Add authentication, a database, CSRF/origin protections as appropriate, observability, backups, provider-specific webhook signature validation, and deployment secrets before launch.

## Included packages
- Starter Pack: 500 credits — Rs. 499
- Pro Creator Pack: 1,500 credits — Rs. 1,199
- Unlimited Studio Pack: 5,000 credits — Rs. 2,999

## Security notes
The HTML preview uses a sandboxed iframe. Avoid adding `allow-same-origin` to the preview sandbox for untrusted generated content.

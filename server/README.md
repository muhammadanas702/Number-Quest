# AI Coach server (Cloudflare Worker)

Lets every signed-in player use the AI Coach without their own key. The Gemini key stays here as a secret.

1. Cloudflare dashboard > Workers & Pages > Create > Worker > name it `number-quest-ai` > Deploy, then Edit code.
2. Replace the code with `ai-worker.js` from this folder and Deploy.
3. Settings > Variables and Secrets: add secret `GEMINI_KEY` (your Gemini key) and text `FIREBASE_PROJECT` = `number-quest-f8615`.
4. Optional: Storage & Databases > KV > create a namespace `number-quest-rate`, then Worker > Settings > Bindings > add KV binding named `RATE`.
5. Put the worker URL in `AI_URL` in `web/index.html`.

Only verified Firebase users can call it, each with a daily limit (`DAILY_LIMIT` in the file). Prompts are built on the server.

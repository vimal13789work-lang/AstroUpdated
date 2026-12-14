# Cloudflare पर होस्टिंग (Workers + Static Assets)

## ढाँचा
- `dist/` (React/Vite बिल्ड) सीधे Cloudflare से static files के रूप में परोसा जाता है।
- सिर्फ़ `/api/*` अनुरोध Worker (`worker/index.ts`) तक जाते हैं, जो वही Express ऐप चलाता है (`server/app.ts`)।
- लोकल/Node के लिए `server.ts` पहले जैसा ही चलता है (`npm run dev`)।

## पहली बार डिप्लॉय
1. `npx wrangler login` (Cloudflare खाते में लॉगिन)
2. `npx wrangler secret put GEMINI_API_KEY` (Gemini कुंजी डालें)
3. `npm run cf:deploy`
4. Firebase Console → Authentication → Settings → Authorized domains में नया `*.workers.dev` या अपना डोमेन जोड़ें।

## लोकल टेस्ट
- `.dev.vars` फ़ाइल बनाएँ: `GEMINI_API_KEY=...`
- `npm run cf:dev` → http://localhost:8787

## ध्यान दें
- AI जवाबों का कैश Cloudflare KV (`AI_CACHE`) में 30 दिन रहता है, सभी यूज़र्स में साझा। `wrangler deploy` यह KV अपने-आप बना देता है।
- KV मुफ़्त प्लान में रोज़ 1,000 writes की सीमा है; सीमा पार होने पर ऐप चलता रहता है, बस नया जवाब कैश नहीं होता।
- rate limiter भी प्रति-Worker-इंस्टेंस है; सख़्त सीमा चाहिए तो Cloudflare Rate Limiting नियम लगाएँ।
- `vercel.json` अब ज़रूरी नहीं, Cloudflare पूरी तरह चलने के बाद हटाया जा सकता है।

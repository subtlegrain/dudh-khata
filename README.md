# दूध खाता · Dudh Khata

<img src="docs/screenshot.png" alt="Today's milk card: बिहान ६.५ लिटर टिपियो, this period रु ५२०" width="300"> <img src="docs/hisab.png" alt="Dairy account: डेरीले दिनुपर्ने रु ५२०, डेरीले दिएको रु ५००, रु २० कम आयो" width="300">

बिहान-बेलुकाको दूध टिप्नुहोस्, डेरीले दिनुपर्ने हिसाब आफैँ थाहा पाउनुहोस्।
Log each milking; know what the dairy owes you before they tell you.

**For** a buffalo or cow farmer who sells milk to a co-op or dairy, keeps only the co-op's handwritten card, and wants to check the fortnightly payment on a cheap Android phone.

## The daily loop

1. Open the app. It is already on today's **बिहान** (before 2 pm) or **बेलुका** card, prefilled with the last same-shift amount.
2. Tap **+ / −** (0.5 L, or 0.1 L on the second row) or type the litres (`6.5` or `6,5`). Fat % and SNF % appear only if you turn them on.
3. Tap **टिप्नुहोस्**. The button turns into a green "✓ बिहान ६.५ लिटर टिपियो", and the "यस पटकको हिसाब" line updates with litres and rupees.

At the end of the period, open **हिसाब**: *डेरीले दिनुपर्ने* is next to what the dairy actually paid, and the difference is highlighted in red or yellow. Below it a day-by-day table (गते | बिहान | बेलुका | रु) mirrors the co-op's handwritten card, so you can point to the exact day that differs. **हिसाब पठाउनुहोस्** sends a picture and plain text, table included, through Viber or WhatsApp. **महिना** shows the BS month with missed milkings in red. You can tap any day to fix it.

## Install on your phone

Open the site in Chrome → ⋮ menu → **Add to Home screen** (**होम स्क्रिनमा थप्नुहोस्**). After the first visit it works without internet.

## How it works

- Each milking is stored as `date + बिहान/बेलुका + millilitres`. Money is whole paisa, so there are no rounding surprises.
- You enter your dairy's own rate. No rates ship with the app. A rate is either flat per litre (the default) or `fat% × fat rate + SNF% × SNF rate`, and it applies from its start date onward.
- Periods follow the Nepali calendar: 1–15 and 16–month end, or the whole BS month (`nepali-date-converter` 3.4.2).
- Expected = sum of priced milkings; difference = paid − expected; net = paid (or expected) − दाना cost.
- Preact + Vite PWA, IndexedDB storage, and a service worker that precaches everything, including the Devanagari font.

## Privacy

Everything stays on your phone, in this browser's storage. There is no account, no server and no tracking. Use **जगेडा (Backup)** on the भाउ screen to save a file or a text/QR code. If you clear browser data without a backup, the khata is lost.

## Develop

```sh
npm ci
npm test          # Vitest: dates, formatting, pricing, periods, backup, share text, i18n
npm run build
npm run smoke     # Chrome at 390×844 against vite preview on port 4182
```

<img src="docs/table.png" alt="Day-by-day table: गते, बिहान, बेलुका, रु" width="300"> <img src="docs/month.png" alt="BS month grid with morning and evening dots" width="300">

MIT licensed.

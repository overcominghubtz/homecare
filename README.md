# Home Care ERP

Mfumo wa kusimamia biashara ya huduma za afya nyumbani: wagonjwa, ziara za
nyumbani, staff, mahudhurio, bookings, invoices, risiti, matumizi, mishahara,
stock, marketing na ripoti za fedha.

Hii ni nakala tupu: **haina data yoyote**. Jina, logo na rangi za brand
bado ziko wazi.

## 1. Weka brand yako

| Nini | Wapi |
|---|---|
| Jina, kauli mbiu, website, email, anwani, simu, namba ya malipo | `src/lib/brand.ts` |
| Logo kuu (mraba, PNG) | `public/logo-mark.png` |
| Logo ndogo ya risiti (PNG) | `public/logo-icon.png` |
| Icon za app ya simu | `public/icons/*.png` (saizi zilezile) |
| Rangi za skrini | `src/app/globals.css` → `--color-brand-*` |
| Rangi za PDF/print | `src/lib/brand.ts` → `COLORS` |
| Rangi ya juu ya simu | `src/app/layout.tsx` na `src/app/manifest.ts` → `themeColor` / `theme_color` |

Simu iliyowekwa: 0627858827 (WhatsApp +255627858827).

## 2. Database mpya (tupu)

Tengeneza database mpya ya PostgreSQL (mf. Neon), kisha endesha muundo
pekee, kwa mpangilio huu:

```bash
psql "$DATABASE_URL" -f prisma/init.sql
for f in prisma/migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
```

Hakuna rekodi itakayoingia. Admin wa kwanza anajisajili kwenye `/register`
kwa kutumia `ADMIN_SIGNUP_SECRET` uliyoweka kwenye `.env.local`.

## 3. Endesha

```bash
cp .env.example .env.local   # jaza thamani zako
npm install
npm run dev
```

Kwa deploy angalia `DEPLOYMENT.md`.

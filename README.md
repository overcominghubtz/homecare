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
for f in 20261114_push_notifications 20261116_password_reset_codes \
         20261118_booking_followups 20261120_staff_attendance \
         20261124_part_time_visits 20261209_an_group 20261209_an_tender_items \
         20261209_attendance_no_gps 20261209_attendance_place \
         20261209_marketing_workspace 20261209_marketing_profession \
         20261209_lead_followups 20261210_lead_to_booking; do
  psql "$DATABASE_URL" -f "prisma/migrations/$f.sql"
done
```

Mpangilio ni muhimu: `lead_followups` inahitaji `marketing_workspace` iwe
imeshaendeshwa.

Database ya Neon iliyounganishwa tayari ina muundo huu wote (bila data).

Hakuna rekodi itakayoingia. Admin wa kwanza anajisajili kwenye `/register`
kwa kutumia `ADMIN_SIGNUP_SECRET` uliyoweka kwenye `.env.local`.

## 3. Endesha

```bash
cp .env.example .env.local   # jaza thamani zako
npm install
npm run dev
```

Kwa deploy angalia `DEPLOYMENT.md`.

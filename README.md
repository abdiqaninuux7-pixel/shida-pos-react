# SHIDA POS — React (Vite) edition

SHIDA Fashion & Lifestyle POS oo laga beddelay hal fayl HTML ah (`SHIDA_POS_SUPERADMIN_CATEGORIES_LENOVO_FIT.html`) loona beddelay mashruuc **Vite + React** ah.

## Sida loo kiciyo (Windows)

1. Ku rakib **Node.js 18+** (https://nodejs.org) haddii uusan kuu jirin.
2. Fur **Command Prompt** ama **PowerShell** gudaha folder-kan:
   ```
   cd %USERPROFILE%\Downloads\shida-pos-react
   npm install
   npm run dev
   ```
3. Browser-ku wuxuu furmayaa `http://localhost:5173`.

Haddii aad rabto nooca production-ka: `npm run build`. Faylasha diyaarka ah waxay galayaan folder-ka `dist/`, waxaadna ku dhejin kartaa Netlify, Vercel ama server kasta.

## Supabase

Furayaasha Supabase-ka asalka ah waxay ku jiraan `src/config/supabase.js`, sidaas darteed app-ku si toos ah ayuu u shaqeynayaa.

Haddii aad rabto project kale, nuqul ka samee `.env.example` oo u bixi `.env`, kadibna ku qor `VITE_SUPABASE_URL` iyo `VITE_SUPABASE_PUBLISHABLE_KEY`. `.env` ayaa ka horreeya `supabase.js`. Marka aad beddesho, dib u kici `npm run dev`.

## Qaab-dhismeedka

```
src/
  App.jsx                    # Root: wuxuu soo bandhigayaa layout-ka oo dhan
  main.jsx                   # React entry (Font Awesome, Tailwind, CSS)
  pages/                     # 14 bog: Dashboard, POS, Inventory, Transfers, Purchases,
                             #   Sales, ClosedShifts, Customers, Debts, Expenses,
                             #   Reports, Accounting, Superadmin, WhatsappSettings
  components/
    auth/LoginScreen.jsx
    layout/                  # Sidebar, AppHeader, AppMain, MobileSidebarOverlay
    modals/                  # 23 modal (Receipt, Cashtype, Register, AddProduct, ...)
    overlays/                # Toasts, customer detail, logo input
  styles/
    tailwind.css             # Tailwind (theme-ka asalka: gold, dark, Cinzel, Plus Jakarta Sans)
    legacy.css               # Dhammaan 29-kii <style> ee asalka, isla siday u kala horreeyeen
  legacy/
    loader.js                # Wuxuu kiciyaa logic-ga asalka ah marka React-ku mount noqdo
    manifest.json            # Kala horreynta faylasha legacy
public/legacy/               # 27 faylka JavaScript ee asalka (iibka, deymaha, Supabase RPC, ...)
```

## Sida uu u shaqeeyo

- **React** ayaa soo bandhiga muuqaalka oo dhan (JSX). Wuxuu la mid yahay HTML-kii asalka 100%: 4,367 element/attribute/qoraal ayaa la barbardhigay, farqina lama helin.
- **Logic-ga ganacsiga** (login, checkout, deymaha, stock transfers, SuperAdmin, WhatsApp, accounting) waa koodkii asalka ahaa oo aan isbeddelin, kuna jira `public/legacy/`. `src/legacy/loader.js` ayaa u kala horreysiiya sidii faylka asalka.
- Event-yada sida `onclick="..."` waxaa JSX-ka loogu kaydiyay `data-legacy-onclick`. Loader-ka ayaa u celiya event native ah si dhaqankoodu u ahaado sidii hore. Tusaale: `onchange` ma shaqeeyo xaraf kasta oo la qoro.
- Supabase iyo Chart.js waxay hadda ka yimaadaan npm, CDN ma aha.

## Talaabada xigta: React state buuxa

Bog walba si gooni ah ayaa loogu beddeli karaa React state/hooks (`useState`, `useEffect`, context) adigoon kuwa kale taaban. Waxaa lagu talinayaa in laga bilaabo **POS** (cart + checkout), kadib Inventory, Sales iyo Debts. Marka bog la beddelo, howlaha legacy ee bogaas waa laga saarayaa `public/legacy/`.

> Fiiro gaar ah: ha ku darin `<StrictMode>` `main.jsx`. Wuxuu laba jeer kicinayaa logic-ga legacy, taasina waxay keenaysaa khaladaad.

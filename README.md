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

## Qaab-dhismeedka (React buuxa)

App-ku hadda waa React buuxa: bog kasta wuxuu isticmaalaa `useState`, `useEffect` iyo context. Koodkii hore ee `public/legacy/` waa laga saaray. Database-ka, RPC-yada iyo RLS-ka Supabase waa sidoodii, wax lagama beddelin.

```
src/
  main.jsx                  # React entry (StrictMode, Font Awesome, Tailwind, CSS)
  App.jsx                   # ToastProvider → SessionProvider → Login ama Shell
  context/SessionContext.jsx # Login, user, branches, branch-ka firfircoon, shift-ka, theme, Support Access
  lib/                      # supabase, money (lacagaha/sicirka), toast, sound, print, salesData,
                            #   productImages, whatsapp, i18n (EN/SO)
  components/
    auth/Login.jsx
    layout/Shell.jsx        # Sidebar + header + bogga firfircoon (ogolaanshaha user-ka)
    tools/                  # Calculator, Change Password
    ui/                     # Modal, ConfirmModal, ChartCanvas (Chart.js)
  pages/
    pos/                    # Iibka: cart, lacag-bixin, dayn, quotation, rasiid, shift
    dashboard/ inventory/ transfers/ purchases/ sales/ shifts/ customers/
    debts/ expenses/ reports/ accounting/ superadmin/ whatsapp/
  styles/
    tailwind.css            # Tailwind (gold, dark, Cinzel, Plus Jakarta Sans)
    legacy.css              # CSS-kii asalka (naqshadda iyo print-ka) oo aan isbeddelin
public/fallbacks/           # Sawirada default-ka ah ee alaabta aan sawir lahayn
```

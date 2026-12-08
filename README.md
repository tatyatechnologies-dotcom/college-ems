# Rollcall — college staff management

Staff attendance, leave and payroll for a college, with face / RFID terminals, a staff phone app,
and an Apple-style interface. Built from the vendor demo call, adapted to how a college runs.

## Run it

Needs Node 22.5 or newer. No packages to install for the server.

```bash
npm start
```

To use the Next.js front end, build it once (`cd web && npm install && npm run build`); the server then serves
the landing page at http://localhost:8080, the app at http://localhost:8080/app and the original single-file app at
`/classic`. Without a `web/out` build, http://localhost:8080 opens the original app. On first start the terminal prints the sign-in details. With example data
switched on (the default) it also creates HR, Accounts, HOD and Staff logins that share the same password.

| Setting | Default | What it does |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on |
| `ROLLCALL_DB` | `data/rollcall.db` | SQLite database file |
| `ROLLCALL_EXAMPLE` | `1` | `0` starts with no staff or attendance, ready for real data |
| `ROLLCALL_ADMIN_EMAIL` / `ROLLCALL_ADMIN_PASSWORD` | `admin@rollcall.local` / random | First administrator login |
| `TZ` | `Asia/Kolkata` | The college's time zone; every screen follows it |
| `AI_BASE_URL` / `AI_MODEL` / `AI_API_KEY` | off | Turns on "Write with AI" for announcements and letters. Any OpenAI-compatible endpoint, e.g. [OmniRoute](https://github.com/diegosouzapw/OmniRoute) at `http://localhost:20128/v1` |
| `IFSC_API` | `https://ifsc.razorpay.com` | Bank branch lookup from IFSC (or your own copy of [razorpay/ifsc](https://github.com/razorpay/ifsc)) |
| `PIN_API` | `https://api.postalpincode.in` | District and state lookup from PIN code |

Put it behind HTTPS (nginx, Caddy or a cloud load balancer) for real use. Sign-in cookies are marked
`Secure` when the proxy sends `X-Forwarded-Proto: https`. Back up the `data/` folder.

**Netlify:** connect the repository and `netlify.toml` does the rest (it builds `web/` and publishes `web/out`).
There is no Rollcall server on Netlify, so the app runs in offline mode on example data saved in each visitor's browser.

Opening `dist/index.html` directly (no server) runs the same app on example data saved in the browser.

## What the server adds
- **Sign-in and roles**: Principal, HR, Accounts, HOD, Staff. Menus and the server both enforce each role's
  rights from Roles & Access. Staff see only their own records.
- **Live multi-user sync**: changes are sent as small patches and every open screen refreshes within seconds.
- **Terminals**:
  - ZKTeco / eSSL and other ADMS-push devices: point the device's cloud server at this host and enter its
    serial number in ID Cards & Devices → Devices. Staff code on the device = staff code in Rollcall.
  - Anything else: `POST /api/device/punch` with header `X-Device-Key` and `{"card":"04:A1:B2:C3"}` or
    `{"code":1004,"time":"2026-12-07T09:31:00"}`; send `{"punches":[...]}` to upload punches held offline.
  - Every punch is kept in the `punches` table. First punch = in, last = out, gaps in between = breaks.
- **Phone punching** with a campus geofence (set each campus location in Settings).
- **Auto punch-out** at shift end for staff who have it switched on.
- **Address and bank auto-fill**: typing an IFSC fills in the bank and branch, and a PIN code fills in the district
  and state. The server looks them up and caches them for a week. If the services can't be reached, the fields
  are typed in by hand.
- **Bank transfer list**: Payroll → Bank transfer lists who is ready to pay and who is missing bank details, and
  copies name, account, IFSC, amount and narration for your bank's bulk-payment upload.
- **Write with AI** (optional): drafts announcements and letters through your AI gateway. Only roles that can
  write those may use it, with a limit of 20 drafts per person every 10 minutes. Without `AI_BASE_URL` the
  button doesn't appear.

## Modules
Dashboard, Employees, Attendance (daily log, muster roll, permissions), Shifts & Roster, Leave & Holidays,
Approvals, Payroll (PF, ESI, PT, TDS, late fines, loan EMIs, payslips), Loans & Advances, ID Cards & Devices,
Announcements, Letters, Reports, Staff App, Roles & Access (with user logins), Activity Log, Settings.

## Source
- `web/` the Next.js 16 + React 19 front end (TypeScript, App Router, static export to `web/out`):
  - `app/(site)/` the marketing landing page at `/`; `app/app/` the app, one route per screen (`/app/payroll`, …).
  - `lib/` the store (one external store read with `useSyncExternalStore`, patches sent to `/api/patch`), pure
    domain functions (attendance, payroll, leave) and the API client. `components/` shared UI; `views/` the screens.
  - `npm run dev` (port 3100) sends `/api` to a running server (`ROLLCALL_API`, default `http://localhost:8080`).
  - `npm run build` writes `web/out`; `npm run typecheck` runs `tsc`.
- `src/` the original single-file front end (CSS + JS), served at `/classic`. `npm run build` bundles it into `dist/index.html`.
- `server.js` the server (Node built-ins only, SQLite via `node:sqlite`).
- `gradient/` builds `dist/gradient.js` (rebuild with `npm run build:gradient`). It holds the visual effects:
  - the animated background on the sign-in screen and dashboard: [ShaderGradient](https://github.com/ruucm/shadergradient)
    (MIT) on [react-three-fiber](https://github.com/pmndrs/react-three-fiber) (MIT), React 19;
  - the glass sign-in card: [liquid-glass-react](https://github.com/rdev/liquid-glass-react) (MIT). Turned off on
    small screens, where the plain frosted card is used;
  - the liquid-metal cap logo: a WebGL2 port of [paper-design/liquid-logo](https://github.com/paper-design/liquid-logo)
    (PolyForm Shield 1.0.0, notice in `gradient/vendor/liquid-logo/LICENSE`).

  Without WebGL each falls back to the still design. With reduced motion switched on, nothing animates.
- Smoke tests with [agent-browser](https://github.com/vercel-labs/agent-browser) (Apache-2.0). Each starts the server on a
  throwaway database, signs in, opens the screens and checks for errors. `scripts/smoke.mjs` covers `/classic`;
  `scripts/smoke-web.mjs` covers the Next.js app (every screen by direct link, search, approving a request, sign-out)
  and needs a `web/out` build. Run `npx agent-browser install` once, then:

  ```bash
  npm install
  npm run test:smoke
  npm run test:smoke:web
  ```
- `DESIGN.md` the design rules (colour, type, motion, chrome) and the checks to run before shipping UI.
- `.mcp.json` loads the Playwright, Figma and [MotionSites](https://studio.motionsites.ai) MCP servers in Claude Code.
  Figma and MotionSites ask you to sign in the first time.
- Figma file "Rollcall — Design System & Screens": colour (light and dark), radius and spacing variables, text styles,
  Button / Pill / Tile / Nav item / Attendance row / Text field components, and the Dashboard and Sign-in screens.
- `.claude/skills/` Claude Code skills for working on this code: [impeccable](https://github.com/pbakaus/impeccable)
  (Apache-2.0), [taste-skill](https://github.com/leonxlnx/taste-skill) (MIT), all of
  [emilkowalski/skills](https://github.com/emilkowalski/skills) and 14 picked from
  [ECC](https://github.com/affaan-m/ECC/tree/main/skills), both MIT. The list and licences are in `.claude/third-party/`.
- The IFSC and PIN code services come from the [public-apis](https://github.com/public-apis/public-apis) list.

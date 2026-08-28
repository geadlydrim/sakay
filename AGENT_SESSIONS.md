# Tabi — agent session plan

**Repo:** `roadside-taxi`  
**Product name:** Tabi  
**Tagline:** Flag a taxi that’s already coming your way.  
**Constraint:** Local demo, under ~1 hour of agent work, two browser tabs, no accounts, no cloud.

This file is the source of truth. Later sessions should follow it instead of inventing a new product. Do not expand scope. Do not add auth, backends, API keys, or real GPS.

---

## 1. Why this exists

A commuter in the Philippines waited a long time for Grab, then flagged a regular white taxi. Grab was about **₱200**. The government-metered taxi was about **₱85**.

Grab-style apps make the *driver come to you*. That costs time (reroute to pickup) and money (booking/platform pricing). Regular taxis already cruise the roadside looking for raised hands. Tabi only makes that existing behavior visible:

- Commuter: “I am here, I am going *there*.”
- Driver: only see people **ahead on the current heading**, so there is no detour and no pickup if the destination is the wrong way.

This is **street hail with a signal**, not ride-hailing.

---

## 2. Locked decisions (do not reopen)

| Topic | Decision |
|---|---|
| App type | Single-page website |
| Stack | Vite + React + TypeScript |
| Map | Leaflet + OpenStreetMap raster tiles (no Mapbox/Google key) |
| Area | Metro Manila sample, centered on **Makati / Ayala–BGC corridor** |
| Sync | `BroadcastChannel` + `localStorage` (two tabs on one machine) |
| Auth | None. Landing page: **Commuter** or **Driver** |
| Identity | Random display name + id in `sessionStorage` (e.g. “Commuter 4F2A”, “Taxi 918”) |
| Pickup | Commuter clicks the map (or a “I’m here” preset). No geolocation permission required |
| Driver motion | Click map to place taxi, drag/set a heading arrow. Optional “cruise” animation along heading |
| Matching | Forward cone only. Never show hails behind the taxi |
| Booking | No dispatch. Driver taps **Sakay** (I’ll pick you up). Commuter sees “taxi approaching” |
| Fares | LTFRB-style **estimate only**. Meter still “wins” in the real world; UI is honest about that |
| Payments / chat / ratings | Out of scope |
| Backend | None |
| Sample traffic | Seed 3 fake hails so a lone driver tab is not empty |
| Language | Philippine English with light Tagalog UI labels (`Sakay`, `Unos`, `Tabi`) |
| Visual | Mobile-first column, works on desktop two-window demo. Warm night-street / taxi-yellow, not Grab green |

### Fare constants (hardcode in `src/lib/fare.ts`)

Regular **white metered taxi** (LTFRB-style, Metro Manila), used for the estimate:

- Flag-down: **₱45** for the first **500 m**
- Distance: **₱13.50** per succeeding **kilometer**
- Waiting: **₱2** per minute
- Demo wait estimate: `minutes = max(2, distanceKm * 2.4)` (standstill-ish Manila traffic, not live)

**Grab comparison** is *illustrative*, not live:

- `grabEstimate = 65 + 18 * distanceKm` then round to nearest ₱5
- Purpose: recreate the friend’s ~₱85 vs ~₱200 story on a short Makati–BGC hop

Show copy: *“Estimate only. Real taxi uses the government meter.”*

### Sample map center

```
center: [14.5547, 121.0244]  // Ayala Ave / Makati
zoom: 15
```

Preset places (pickup/destination chips):

| id | label | lat | lng |
|---|---|---|---|
| ayala | Ayala Triangle | 14.5570 | 121.0218 |
| guadalupe | Guadalupe | 14.5665 | 121.0454 |
| bgc | BGC High Street | 14.5515 | 121.0510 |
| magallanes | Magallanes | 14.5418 | 121.0190 |
| ortigas | Ortigas | 14.5869 | 121.0583 |
| moa | MOA | 14.5352 | 120.9822 |

---

## 3. Product flows

### 3.1 Landing

Two large cards. No form.

- **I’m waiting on the roadside** → commuter
- **I’m driving a taxi** → driver

Footer one-liner: *Metered white taxis. No booking fee. Drivers only see people ahead.*

### 3.2 Commuter

1. Map with “You” pin. Default: Ayala Triangle. Click map to move pickup.
2. Destination: chips + optional second map click.
3. Card: distance, **metered estimate**, **typical Grab estimate**, savings.
4. Button **Unos taxi** (signal). Status becomes `hailing`.
5. While hailing: pulse on pickup; list of cruising taxis that can see this hail (heading toward them).
6. When a driver taps Sakay: banner *White taxi approaching · ~Xm ahead · still metered*.
7. **Cancel signal** anytime.

Commuter does **not** choose a driver. That would be booking. They signal; a taxi already coming this way picks them up like a raised hand.

### 3.3 Driver

1. Place taxi on map. Set heading with a rotate control (0–359°) or “point toward” a preset.
2. Toggle **Cruise** — taxi inches forward along heading so the cone updates (demo candy).
3. Map overlay: translucent forward cone (~70° total, 1.5 km).
4. Hail markers **only if `isAhead`**. Markers behind / beside-behind are hidden.
5. Hail card: meters ahead, destination name, whether destination is also generally forward (`Along your way` vs `Going the other way`).
6. If destination is opposite, still show the hail (they’re on the road) but warn: *Passenger is not along your heading — pickup may not be worth it.* Driver can skip. This is the “no wasted agreement” part.
7. **Sakay** claims the hail. Other driver tabs drop it. Commuter tab updates.

### 3.4 Two-tab demo (definition of success)

Open `http://localhost:5173` twice, side by side.

1. Left = commuter at Ayala, destination BGC, Unos.
2. Right = driver on Ayala Avenue heading **east toward BGC** → hail appears.
3. Rotate driver heading **west** → hail disappears from driver list.
4. Face east again, tap Sakay → commuter sees approaching.
5. Fare card on commuter shows metered much cheaper than Grab-like estimate.

---

## 4. Matching algorithm

File: `src/lib/geo.ts`

```
CONE_HALF_ANGLE_DEG = 35        // 70° cone
MAX_AHEAD_M = 1500
BESIDE_M = 40                   // already next to them

isAhead(driver, hailPickup):
  v = hailPickup - driver.pos     // meters, local tangent plane is fine at this scale
  dist = |v|
  if dist > MAX_AHEAD_M: false
  if dist <= BESIDE_M: true
  heading = unit vector from driver.headingDeg
  return dot(heading, v/dist) >= cos(35°)

destinationAlongHeading(driver, hailDest):
  v = hailDest - driver.pos
  heading = unit vector from driver.headingDeg
  return dot(heading, v) > 0
```

Use a simple equirectangular offset from the map center (not a routing engine). No OSRM, no GraphHopper.

---

## 5. Data model

`src/lib/types.ts`

```ts
type Role = "commuter" | "driver"

type LatLng = { lat: number; lng: number }

type Hail = {
  id: string
  commuterId: string
  commuterName: string
  pickup: LatLng
  dest: LatLng
  destLabel: string
  createdAt: number
  status: "open" | "claimed" | "canceled"
  claimedByDriverId?: string
}

type DriverState = {
  id: string
  name: string
  pos: LatLng
  headingDeg: number   // 0 = north, 90 = east
  cruising: boolean
  claimedHailId?: string
}

type WireEvent =
  | { type: "hail:upsert"; hail: Hail }
  | { type: "hail:cancel"; id: string }
  | { type: "driver:upsert"; driver: DriverState }
  | { type: "driver:leave"; id: string }
  | { type: "claim"; hailId: string; driverId: string }
```

Channel name: `tabi-v1`.  
`localStorage` key `tabi-v1-state` holds `{ hails, drivers }` so a tab that opens late still hydrates.  
On `beforeunload`, the tab removes its own hail/driver.

Seed hails (always present, `id` prefix `seed-`, cannot be claimed or claimed visually as “other commuters”):

- Guadalupe → Ortigas, slightly east of Ayala
- Magallanes → Ayala, south
- BGC → Ayala, east of High Street

---

## 6. Suggested file tree

Create only these. No extra folders, no UI library.

```
roadside-taxi/
  AGENT_SESSIONS.md          ← this file
  README.md
  index.html
  package.json
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  vite.config.ts
  src/
    main.tsx
    App.tsx
    index.css
    data/places.ts
    lib/
      types.ts
      geo.ts
      fare.ts
      store.ts               ← BroadcastChannel + localStorage
    components/
      RoleGate.tsx
      MapView.tsx            ← Leaflet map, pins, cone polygon
      CommuterPanel.tsx
      DriverPanel.tsx
      FareCard.tsx
      HailList.tsx
```

Keep CSS in `index.css` plus a few module-free class names. Leaflet CSS imported once in `main.tsx`.

---

## 7. UI notes (enough to stay consistent)

- Font: system UI. Headings can use something like `"IBM Plex Sans"` from Google Fonts if already cached; otherwise system is fine.
- Color: background `#11110f`, taxi yellow `#f5c518`, paper `#f4efe4`, meter green `#1f8a4c`.
- Map: Carto Dark or default OSM. If using Carto Dark tiles: `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` with Carto attribution. OSM default is the safe fallback.
- Commuter pickup marker: yellow pulse.
- Driver marker: white cab emoji or a simple triangle pointing heading.
- Cone: `rgba(245, 197, 24, 0.18)` fill.
- Panels: overlay bottom sheet on mobile, right sheet ~360px on desktop.

Copy snippets:

- Unos taxi
- Cancel signal
- Sakay
- Along your way
- Going the other way — skip unless they’re right in front
- Estimate only. Real fare is the government meter.
- Grab-style apps charge more because the car comes to you. Tabi uses taxis already on this road.

---

## 8. Work split — how to run sessions

Run sessions **in order**. Each session is a fresh agent chat in this repo. Paste the **Prompt** block. The agent must read this file first.

Time budget is ~12–15 minutes per session. If one session slips, later ones still have a complete interface to code against.

| Session | Goal | Depends on | Time |
|---|---|---|---|
| 1 | Scaffold + map + role gate | — | 12 min |
| 2 | Geo, fare, shared store | 1 | 12 min |
| 3 | Commuter hail UX | 1–2 | 12 min |
| 4 | Driver cone + Sakay handshake | 1–3 | 15 min |
| 5 | Seed data, cruise, polish, README demo script | 1–4 | 10 min |

If a later agent must work alone, it may implement missing earlier files, but must not change the decisions in §2.

---

## 9. Session 1 — scaffold, map, role gate

**Done when:** `npm run dev` shows a landing page; picking a role shows a Makati OSM map with preset chips that fly the view; role survives refresh via `sessionStorage`.

**Create**

- Vite React TS app (`npm create vite@latest . -- --template react-ts` if the folder is empty of an app; keep `AGENT_SESSIONS.md`).
- Leaflet + `@types/leaflet` + `leaflet`.
- `src/data/places.ts`
- `src/components/RoleGate.tsx`
- `src/components/MapView.tsx` — map + one movable “you are here” marker (click map).
- `src/App.tsx` — gate then shell.
- Basic `index.css` (dark street + yellow).

**Do not** build matching, BroadcastChannel, or fare UI yet.

**Prompt**

```
Read AGENT_SESSIONS.md. Implement Session 1 only.

Scaffold a Vite + React + TypeScript app in this repo without deleting AGENT_SESSIONS.md.
Install leaflet. Center the map on Makati (14.5547, 121.0244).

Landing: two role cards (commuter / driver). Persist role + generated id/name in sessionStorage.

After role pick, show MapView: click-to-place marker, preset place chips from src/data/places.ts that pan the map.

Mobile-first dark UI with taxi yellow. No matching, no sync, no fare math.

When finished, print how to run (npm i && npm run dev) and list files you added.
```

**Verify**

- `npm run dev` starts with no errors.
- Role picker works; refresh keeps role.
- Map tiles load; click moves pin; chips pan.

---

## 10. Session 2 — geo, fare, store

**Done when:** unit-free functions exist and a tiny in-app “debug strip” (or console) proves two tabs share a hail.

**Create**

- `src/lib/types.ts` — exact shapes from §5.
- `src/lib/geo.ts` — `metersBetween`, `headingUnit`, `isAhead`, `destinationAlongHeading`, `conePolygon(pos, headingDeg, rangeM, halfAngleDeg)` returning Leaflet latlngs.
- `src/lib/fare.ts` — `meteredEstimate(distanceKm)`, `grabEstimate(distanceKm)`, both returning pesos as integers.
- `src/lib/store.ts` — subscribe/publish using `BroadcastChannel('tabi-v1')` and `localStorage['tabi-v1-state']`. Export:
  - `getState()` / `subscribe(fn)`
  - `upsertHail` `cancelHail`
  - `upsertDriver` `leaveDriver`
  - `claimHail`
- Wire `leaveDriver` / `cancelHail` on `beforeunload` for *this tab’s* ids.

Sanity check for `isAhead` (can be a comment + `console.assert` in geo.ts during this session):

- Driver at Ayala heading east (90°), hail 400 m east → true
- Same hail, driver heading west (270°) → false
- Hail 2 km east → false (beyond 1.5 km)

**Prompt**

```
Read AGENT_SESSIONS.md. Implement Session 2 only. Do not restyle the map.

Add src/lib/types.ts, geo.ts, fare.ts, store.ts exactly as specified.

Matching: 70° forward cone, 1.5 km max, 40 m beside = ahead.
Fare: ₱45 / first 500 m, ₱13.50 per extra km, ₱2/min with minutes = max(2, km*2.4).
Grab-like: 65 + 18*km, round to ₱5.

BroadcastChannel tabi-v1 + localStorage hydrate. Two tabs must see the same hails.

Add a temporary 1-line debug in App that shows hail count so we can confirm sync.
Do not build full commuter/driver panels yet.
```

**Verify**

- Two tabs: calling `upsertHail` from the console or a hidden button increments count on both.
- Fare(2 km) is in the ballpark of ₱45 + 1.5*13.50 + wait ≈ ₱70–90, Grab-like ≈ ₱100+.

---

## 11. Session 3 — commuter experience

**Done when:** commuter can set pickup + dest, see fare comparison, Unos, cancel, and the hail appears in shared state.

**Create / fill**

- `src/components/CommuterPanel.tsx`
- `src/components/FareCard.tsx`
- Pickup = map marker. Dest = chip or second click (mode toggle: “Set pickup” / “Set destination”).
- Unos writes `Hail` with `status: "open"`.
- If a claim arrives for this hail, panel switches to “Taxi approaching”.
- Remove Session 2 debug strip if the panel supersedes it.

**Prompt**

```
Read AGENT_SESSIONS.md. Implement Session 3 only (commuter side).

CommuterPanel + FareCard. Pickup and destination via map click modes + place chips.
Show metered vs Grab-like estimate and a savings line.
Unos taxi publishes a hail; Cancel removes it.
When the hail is claimed, show “White taxi approaching”.
Use the existing store. Do not implement driver cone UI in this session.
Copy: Philippine English, buttons Unos taxi / Cancel signal.
```

**Verify**

- Commuter tab: Ayala → BGC shows metered clearly cheaper than Grab-like.
- Unos → hail count/store updates; cancel clears it.
- Second tab opened as commuter can also hail independently.

---

## 12. Session 4 — driver cone, list, Sakay

**Done when:** driver heading filters hails; Sakay claims across tabs.

**Create / fill**

- `src/components/DriverPanel.tsx`
- `src/components/HailList.tsx`
- `MapView` draws cone polygon from `conePolygon()` and a heading triangle.
- Heading control: slider 0–359 plus four snaps (N/E/S/W) and “Point at [chip]”.
- Hail markers only for `isAhead`.
- Cards: meters ahead, dest label, Along your way / Going the other way.
- Sakay → `claimHail`. Disable if already claimed.
- Publish `DriverState` on move/heading/cruise.

**Prompt**

```
Read AGENT_SESSIONS.md. Implement Session 4 only (driver side + handshake).

Driver places cab, sets heading, sees a 70° / 1.5 km cone.
Only forward hails render. HailList with distance, destination, along-way badge.
Warn when destination is opposite heading.
Sakay claims the hail in the shared store so the commuter tab shows approaching.
Do not add cruise animation yet (that’s session 5).
Two-tab demo in §3.4 must work after this session.
```

**Verify the money demo**

1. Tab A commuter: Ayala pickup, BGC dest, Unos.
2. Tab B driver: place slightly west of Ayala, heading 90° (east) → hail visible.
3. Heading 270° → hail gone.
4. Heading 90°, Sakay → Tab A shows approaching.

---

## 13. Session 5 — demo candy, seeds, README

**Done when:** a stranger can run the demo from README in two minutes.

**Do**

- Seed 3 fake open hails from §5 (render as muted pins, not claimable — or claimable but labeled SAMPLE).
- Cruise toggle: ~25 km/h along heading, update driver pos on an interval, cone follows.
- Empty states: commuter “No taxi has seen you yet — they’re cruising, not being dispatched.” Driver “No one ahead on this heading. Try rotating.”
- README: what Tabi is, why not Grab, `npm i && npm run dev`, two-tab script from §3.4, fare disclaimer.
- Remove leftover debug UI.
- Make sure `npm run build` succeeds.

**Prompt**

```
Read AGENT_SESSIONS.md. Implement Session 5 only.

Add seed hails, driver Cruise animation (~25 km/h along heading), empty-state copy, and a README with install + two-tab demo script from §3.4.
Do not add auth, backend, routing engines, or new pages.
npm run build must pass.
```

**Verify**

- Fresh `npm i && npm run dev`.
- Driver-only tab still shows seed hails in-cone.
- README is enough for a live walkthrough.

---

## 14. Out of scope (reject if a session tries)

- Login, phone OTP, profiles
- Real GPS / watchPosition as a requirement (optional extra is ok, not default)
- Turn-by-turn routing, traffic APIs
- Payments, tips, e-wallet
- Chat / in-app call
- Ratings, plate verification, LTFRB IDs
- Airport yellow/coupon taxis
- Night surcharge toggle (nice later, not now)
- Deploying to a host (local only)
- React Router with many pages — keep one `App.tsx` shell
- Component libraries (MUI, Chakra, etc.)

---

## 15. Single-agent fast path

If one agent must ship the whole demo in one sitting, do sessions 1→5 in the same chat, still in order, and stop at the Session 5 verify list. Do not “improve” matching to use real roads.

---

## 16. Pitch lines (for the live demo)

1. *Grab waited too long and cost ₱200. The white taxi on the same road was ₱85.*
2. *Taxi drivers already hunt on the roadside. Apps that pull them off-route waste the meter and the queue.*
3. *Commuter unos. Driver only sees people in front. If you’re going the other way, you never meet — no bad pickup.*
4. *The government meter stays the price. Tabi is just a brighter raised hand.*

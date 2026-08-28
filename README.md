# Tabi

Flag a taxi that’s already coming your way.

Regular white taxis in the Philippines already cruise the roadside. Grab-style apps pull a car off-route to you — that’s time on the meter you didn’t need, and a higher fare. Tabi only makes street hail visible: commuters send a signal, drivers only see people **ahead on their current heading**.

This is a local demo. No accounts, no backend, no live GPS.

## Run

```bash
npm i
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Two-tab demo

Open the site twice, side by side.

1. **Left tab — commuter.** Pick *I’m waiting on the roadside*. Pickup defaults to Ayala Triangle, destination to BGC High Street. Check the metered estimate vs the Grab-like number, then tap **Unos taxi**.
2. **Right tab — driver.** Pick *I’m driving a taxi*. The cab starts just west of Ayala, heading east. The yellow cone is what the driver can “see.” The Ayala hail should appear.
3. Drag **Heading** to **W** (270°). The hail disappears — it’s behind the taxi now.
4. Point **E** again, tap **Sakay**. The commuter tab shows *White taxi approaching*.

Optional: turn on **Cruise** so the cab inches forward and the cone moves with it. Grey SAMPLE pins are fake roadside hails so a driver-only tab isn’t empty.

## Fare disclaimer

Metered numbers use LTFRB-style white taxi constants (₱45 flag-down for 500 m, ₱13.50 per extra km, ₱2/min waiting). Grab-like numbers are illustrative, not live quotes. Real taxis still charge the government meter.

## How matching works

Drivers see a hail only if it sits in a 70° forward cone, within 1.5 km. No dispatch, no reroute. If the passenger’s destination is generally behind the cab, the card warns *Going the other way*.

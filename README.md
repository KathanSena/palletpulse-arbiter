# PalletPulse — Cold-Chain Markdown & Food Rescue Router (Prototype)

> **Arbiter Hacks V1 · Theme Track: Rethinking Waste**  
> **Live Prototype Demo:** https://palletpulse-waste-router.vercel.app  
> **Prototype Notice:** PalletPulse is a client-side **synthetic-data prototype**. All pallet batches (`PL-401`–`PL-406`), partner food banks, dispatches, and impact numbers (kg, meals, CO₂e, USD) are **simulated estimates** for demonstration—not real grocery inventory or measured field rescues.

PalletPulse demonstrates how grocery and cold-chain teams can move beyond static printed expiry dates by modeling perishable shelf-life decay with **Arrhenius Q₁₀ temperature-excursion math**, estimating projected unsold surplus (`kg`), and simulating routing decisions between timed dynamic markdowns and partner food-bank pickups.

## Screenshots
- [01_control_board.png](screenshots/01_control_board.png) — Rescue Control Board with simulated KPI strip and prioritized synthetic pallet queue
- [02_after_dispatch.png](screenshots/02_after_dispatch.png) — Simulated KPI update after 1-click food-bank dispatch
- [03_temp_excursion_simulator.png](screenshots/03_temp_excursion_simulator.png) — Cold-chain temperature excursion Q₁₀ simulator

## Quick Start (Zero Dependencies)
No build step, backend server, or package installs required:
```bash
python -m http.server 8083
```
Open `http://127.0.0.1:8083` (or open `index.html` directly in any browser).

## Core Features
1. **Rescue Control Board:** Displays simulated KPIs (estimated at-risk kg, routed kg, CO₂e avoided, and retail value recovered), a filterable queue (`Donate Now`, `Dynamic Markdown`, `Normal Cold Hold`), a 3-stage markdown/rescue ladder, and 1-click **Apply Markdown** / **Dispatch to Food Bank** actions.
2. **Cold-Chain Excursion Simulator:** Models how refrigeration spikes above `4°C` accelerate spoilage (`Q₁₀ = 2.0` per `+10°C`) and estimates unsold surplus against daily store sell-through velocity.
3. **Simulated Dispatch Manifest Export:** Exports a CSV manifest (`palletpulse_rescue_manifest.csv`) matching synthetic surplus pallets to simulated partner food banks.

## Modeling Assumptions & Known Limitations
- **Synthetic Data Only:** Initial pallet lots (`PL-401`–`PL-406`) and partner food banks are fictional placeholder data; no real food deliveries or store POS connections occur.
- **Estimated Impact Factors:** Meals equivalent uses `0.45 kg` (~1.0 lb) per meal (note: Feeding America's 1.2 lb standard is ~`0.544 kg`/meal). Upstream CO₂e avoided uses `2.5 kg CO₂e / kg` (within EPA WARM's ~`2.0–3.5+ kg CO₂e/kg` source-reduction range).
- **Session-Only State:** State is stored in browser memory only; production deployment would require live BLE reefer temperature webhooks, store POS sell-through feeds, and verified nonprofit dispatch APIs.

## Credits & AI Disclosure
- Built with pure HTML5, CSS3, and vanilla JavaScript (zero external libraries, frameworks, or reused code).
- AI coding assistance (Antigravity / Gemini) was used to scaffold the UI and Q₁₀ simulation logic.

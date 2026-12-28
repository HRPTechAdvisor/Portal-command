# Portal Command
An original, dependency-free browser RTS by HRP Game Studios.

## Run
Open `dist/index.html` or serve `dist/` with any static HTTP server.

## Gameplay
Select units by tapping or clicking. Drag a selection box, tap a destination, or right-click to issue orders. Attack-move toggles autonomous engagement. All Army selects combat units. Construct near friendly buildings; build Fusion Reactors to support additional structures. Deploy units through production facilities. Gather alloy using automatic haulers. Destroy the opposing command core to win.

Mouse wheel / +/- zoom; minimap centers camera; arrow keys pan; A selects army; Space pauses; F centers home. Touch supports pinch zoom, tap orders and minimap navigation.

Original procedural map, graphics, names and interface. No external assets or runtime dependencies. Single-player AI skirmish.

## V1.1 — Fortification & Skyfront
- Fortify: draw or tap two endpoints for wall chains; tap the same point twice for a single segment. Replace a wall with a gate, or place standalone gates. Select a gate and toggle its lock (keyboard G). Enemy ground units cannot cross closed barriers; allies use automatic gates.
- Türkiye Outpost: forward building range and passive alloy. Select the outpost and set a forward rally to deliver Rapid Response reinforcements there.
- Air: construct Skyport Airfield after the Armor Foundry, then deploy interceptors, gunships and bombers. Skyguard towers and Skyhunter rovers counter aircraft.
- Support: Portal Relay and adequate power unlock Nuclear Command Silo. A fictional Nova Nuke has a charge timer, cost, visible target warning, cooldown, and arcade shockwave. Aegis towers reduce strike damage to nearby allies. The original orbital strike remains available.
- Defenses: automated Sentinel and Titan defense towers, armored walls, and field engineers that repair nearby assets. AI expands its defenses, deploys aircraft, and can launch telegraphed fictional superweapons on Commander and Veteran difficulty.
- Touch: dedicated Fortify, Air and Support tabs, cancel placement, tap-to-build wall chains, and touchscreen gate controls.

## V1.2 — Command Interface
- Reworked tactical HUD: health of both command cores, raid countdown, passive alloy income, remaining power, force capacity and production load.
- A larger camera-first battlefield, tactical minimap, explicit fit-map, base focus, focus selection, zoom, and collapsible command dock.
- Touch drag pans even when units are selected; use Select mode to box-select or add units. Pinch supports zoom and pan together. Desktop retains drag box selection and right-click orders.
- Assign and recall three control groups from the dock, or Shift+1–3 / 1–3. Q/W/E/R/T choose the production tabs.
- Responsive unit cards with costs, construction prerequisites, cooldowns, production times and power requirements; cancellable queue with an 80% alloy refund.
- Pause-safe control manual/settings, restart confirmation, rendering quality, reduced effects, team color contrast, and range ring settings saved locally.

## V1.3 — Cinematic Edition
- Original high-detail procedural battlefield: layered earth and stone, roads, dry creek, segmented base pads and alloy fields.
- Cached high-resolution metallic sprites for every existing building and unit, dynamic turrets, gate states, rotor animation, faction lighting, shadows, selection brackets and asset portraits.
- Rebuilt tactical panels, construction cards, HUD and briefing presentation with adaptive layouts and the existing rendering preferences.
- Retains the v1.2 simulation, controls, AI, combat, construction and support systems. Browser Canvas 2D, not an external 3D engine.

## V1.4 — Quantum Frontiers
- A fictional quantum-tech branch, accessible from the Quantum command tab (Y). Powered Portal Relays generate flux (cap 300); a Quantum Nexus unlocks at tier 2 and supplies two links. A network has up to four productive links.
- Seven paid, timed research tiers. Income compounds at **1.55^tier × 1.18^(active links − 1)**, capped at 32×. Research costs rise by 1.75× alloy and 1.45× flux each tier, with time requirements. Power deficits or relay destruction suspend research and bonuses; the research can be aborted for a 75% refund.
- Tier 1 Phase Jump teleports up to 12 selected combat units, with atomic collision and range checks. Tier 2 Entangled Shield absorbs 45% of damage for 12s. Tier 3 Chrono Forge grants 2.5× deployment for 18s. Tier 4 Fabrication Echo replicates up to six units at 60% HP for 35% alloy plus flux, subject to unit limits.
- The rival faction researches using the same costs and powered relay prerequisites, with difficulty-bound tier caps. Its economy bonus is limited to 3×.
- Live flux, growth, tier track and progress in the existing HUD, violet network/ability effects, responsive quantum catalog and match debrief.

## V1.5 — Dominion Operations
- Three selectable battle modes: original Classic Skirmish, Territory Dominion (hold three of five secured sectors for 45 seconds), and Last Bastion Survival (defend the command core for five minutes under accelerating raids).
- Ground combat units capture territory; aircraft and haulers do not. Contested sectors stall capture, suppress their economic bonuses, and break the victory hold timer. Captured sectors add six passive alloy per second and 12% quantum flux generation before existing multipliers. Enemy AI sends ground armies to contest sectors and reserves captured-sector defenders.
- Battlefield/minimap beacons, live hold timer, sector camera focus controls, and responsive mission UI.
- A local commander career gives XP and medals after a completed battle, with seven cosmetic ranks. Progress saves to this browser's localStorage and is not a cloud account or multiplayer leaderboard.
- Versioned asset URLs keep the HTML, styles and gameplay code synchronized when updating cached clients.

### v1.6 — Global Operations

- 20 built-in locale packs (English, Spanish, French, German, Portuguese, Italian, Russian, Simplified Chinese, Japanese, Korean, Arabic, Hindi, Hebrew, Turkish, Ukrainian, Indonesian, Polish, Vietnamese, Bengali, Persian): 16 have 189 shared core message keys; the four additional packs have 113 key messages. These cover the briefing and core mission controls, catalog names, resource HUD, many settings and action messages. Untranslated text intentionally falls back to English.
- Native language names; browser-locale negotiation; session-preserving language switch from the briefing or the globe control during gameplay; saved preference. Arabic, Hebrew and Persian mirror text panels while leaving the map and coordinate system intact.
- Additional local JSON language packs: open More languages, download an English-key template, change its code/name/direction, translate values without changing placeholders, and import it. A missing message falls back to its English source. Custom packs remain in the player's browser; 12 additional packs of up to 750 KB each may be imported. Use a distinct code for a regional variant.
- Python 3 standard-library translation compiler and validation, JavaScript runtime, semantic HTML, CSS responsive/RTL layout, and JSON-structured packs. No API, external translation service, or paid dependency. Rebuild with `python3 scripts/build_locales.py`; run `python3 scripts/build_locales.py --check` and `node --test tests/*.test.cjs`.
- Existing simulation, terrain renderer, mission rules, research and career storage are preserved. This is partial localization, not a claim of professional linguistic QA or automatic translation into all languages. Baked map decorations remain English.

- A verified 139-byte WebAssembly capture kernel (WAT) accelerates no claimed benchmark but executes the actual radius and capture-progress math when browser support is available. JavaScript fallback preserves gameplay if loading fails; native C/C++ independent verification runs 100,000 deterministic tactical cases. Build using `python3 scripts/build_wasm.py` and verify it with `python3 scripts/build_wasm.py --check`, `bash scripts/verify_native.sh`, and the Node test suite.
- The quantum tab now projects the next tier's passive alloy income with current holdings and an active, unchanged relay network; compact briefing and mobile language layout. No estimate when offline or max tier.

## V1.7 — Tactical Ascension
- Four operations: classic conquest, territory control, last-stand survival, and Supply War, a race to deliver 1,800 alloy via actual haulers. Enemy logistics have the same delivery objective.
- Optional fog of war (enabled by default at briefing). Scouts, aircraft and friendly structures reveal the battlefield; enemy models, minimap contacts, direct target selection and unseen core health are concealed. Explored regions stay shaded; current visibility refreshes every 0.22 seconds using a cached smoothed mask.
- Tactical command panel: directional battle-line, wedge and column formations; engage, armor guard and hold-fire stances; disengage orders; production facility rally points; battle intelligence and a local save checkpoint.
- Role-based weapon counters, three veterancy ranks at 2/4/8 eliminations, and combat statistics in the debrief. Guard reduces weapon damage by 12%; veterancy gives +12% weapon damage per rank.
- Rival units now pay actual alloy for production, withdraw wounded forces, pay for repairs at home and defend threatened cores.
- Resume checkpoint restores mission, economy, forces, structures, squad assignments, queues, target references, projectile references, quantum state, active strike timers, rally points, and explored terrain from localStorage. New battles replace the checkpoint; completed battles clear it. No cloud saves or multiplayer.
- Original procedural assets retained; refreshed visual reconnaissance and marker overlay. No external dependencies.

## V1.8 — Unified master release
- Combines the complete Tactical Ascension Site release with the GitHub station features: half-speed practice (1× → 0.5× → 2× → 3×), printable field manual and match debrief, individual and session CSV exports, and fastest wins grouped by mission and difficulty.
- Half-speed practice uses fractional simulation time and survives save/resume. Match CSV includes the operation mode as well as outcome, difficulty and battle seconds. Career XP and tactical reporting remain intact.
- All runtime files are in `dist/`; publish that exact directory to both hosts. GitHub Pages keeps its legacy root copies synchronized for compatibility. Do not edit those mirrors independently.
- The original HRP Asset Foundry Collection 02 is preserved in `assets/hrp-foundry-02/` as editable 3D source and validated GLB files. They are not loaded by the current Canvas 2D renderer.

### Release synchronization
The Site v1.7 source was selected as the master because it contained the most complete gameplay, then merged with GitHub's newer station features. This unified v1.8 release is canonical in `dist/`. Both hosts must deploy the same runtime bytes, verified with `dist/release.json`. After merging future changes, run all regression checks, regenerate the manifest with `python3 scripts/verify_release.py --write`, and publish that same directory to both hosts. Do not overwrite the Site with an older GitHub build or edit the two live games independently. Browser-local career progress, checkpoints and language preferences are origin-specific and are not automatically shared between hosts.

## V1.9 — Developer branding and hiring
Created by **DjTrippiePea · HRPTechAdvisor**, published through HRP Game Studios. The briefing, game masthead and debrief provide accessible entry points to a developer and hiring profile. View the [GitHub portfolio](https://github.com/HRPTechAdvisor) or use the game's project-inquiry link. The profile pauses and restores the current game when opened during a battle. No personal information is collected by Portal Command.

# Mist Maze

This folder contains the full game, including game source, APIs, music, database scripts, and build configuration. Copy its contents into the repository root beside `package.json`, and allow files to merge. Keep your existing `.env.local` and Vercel environment settings.

The Cube uses only walking ramps, with randomized positions, directions, and climbs of 1–10 stories. Walk onto a slope to climb or descend. The interactive 3D minimap remains available with M.

## Winter Climb

Choose **Winter Climb** on the level menu. Move with A/D or ←/→, jump with Space, W or ↑, drop a torch with E, and pause with Esc. Phones and tablets have on-screen controls.

- At the start of level 1, the old man gives you ice water. Press C or tap **Water** to remove 10 heat immediately. Each press works, even in quick succession. The water is also available when starting a later level directly.
- Walk through an igloo doorway to warm up to 99. Your torch goes out on entry. The empty interior stays visible until you move away, and stepping back inside restores warmth again.
- After level 3, the lodge keeper gives you spring-loaded boots. Jump again near the top of your first leap to clear the higher ledges on levels 4–10.
- After level 6, speedy boots keep the double jump. Press ↓ (Boost on touchscreens) together with a direction or jump for two seconds of double speed. Turning around cancels the boost. Wait five seconds after it ends, then press the combination again.
- On levels 7–10, shelter under a ledge or move out of the falling snow. An avalanche costs 20 heat, puts out your torch and stops you moving for two seconds.

Selecting a level directly equips its boots. Clearing a level saves your progress locally for that player. Run `node --test scripts/tests/winter-climb.test.mjs` to check the controls, hazards and generated routes.

## Folder structure

```text
mist-maze/
├── api/
│   ├── country.js
│   └── developer-analytics.js
├── src/
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   ├── setup.sql
│   └── developer-analytics.sql
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## First-time setup

1. Install Node.js 20.19+ or 22.12+ (or newer) for Vite 8.
2. Open a terminal in this folder.
3. Run:

```bash
npm install
```

4. Copy `.env.example` to `.env.local`.
5. Put your real Supabase Project URL and Publishable Key in `.env.local`.
6. In Supabase, enable **Authentication -> Anonymous Sign-Ins**.
7. In Supabase **SQL Editor**, run `supabase/setup.sql`.
8. Start locally:

```bash
npm run dev
```

9. Test a production build:

```bash
npm run build
```

## GitHub

Do not upload `.env.local`.

```bash
git init
git add .
git commit -m "Rebrand game as Mist Maze"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/maze-arsenal.git
git push -u origin main
```

## Vercel

1. Import the GitHub repository into Vercel.
2. Vercel should detect **Vite** automatically.
3. Add these environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
   - `DEVELOPER_DASHBOARD_KEY`

`SUPABASE_SECRET_KEY` and `DEVELOPER_DASHBOARD_KEY` are server-only. Never
prefix either one with `VITE_`.
4. Deploy.
5. Test the generated `.vercel.app` address.
6. Add your custom domain under Vercel Project -> Settings -> Domains.
7. Copy the DNS records Vercel shows into the DNS settings at your domain registrar.

`api/country.js` is a Vercel Function used for leaderboard country flags.

## Vercel Web Analytics

The project includes `@vercel/analytics` and mounts `<Analytics />` in
`src/main.jsx`.

In Vercel, open the project and enable **Analytics**. After the updated
deployment is live, visit the production site and Vercel will begin collecting
traffic data.


## Thanksgiving: Free the flock

The **Only until Thanksgiving** card on the opening page leads to a separate
farm lobby and farm supply store, with a **Back to first page** button. This
season runs through U.S. Thanksgiving, **November 26, 2026**, in the player's
local time. New runs close at midnight afterward; a run already in progress
can finish. The deadline lives in `src/services/thanksgivingSeason.js`.

The farm is a randomized 66 × 66 mesh of tangled paths, matching Abandoned
City's footprint. Irregular crop pens, bent chicken-wire walls, barns, hay
bales, crates, barrels, and carts create tight turns and confusing junctions.
Every open area remains connected; the layout changes on each run. You play
as a turkey; you and the farmer start at random, safely separated locations.
The farmer navigates the obstacles at 1.1× the turkey's normal movement speed.
Rescue as many caged turkeys as possible before being caught. Cages, corn, and
power-ups continuously replenish in random open locations, with population
caps to keep long runs stable.

- Move with **WASD / arrows** or the touch joystick.
- Hold **E / Space** or **FREE** near a cage to rescue its turkey.
- Walk over corn to earn **1 hux per piece**.
- Press **1–5** or tap a supply: Turkey Trot, Mud Trap, Haystack Hop, Feather Gust, or Fence Slip.
- Mud Trap slows the farmer when crossed; Feather Gust pushes a nearby farmer away; Fence Slip crosses chicken wire briefly. These replace Farmer Stunner, Scarecrow Decoy, and Cornfield Cover, keeping saved charges.
- Press **Escape** to pause; losing focus also pauses the chase.

Hux buys single-use farm supplies. Free supplies are much denser: 45 on entry,
up to 60 at once, with new pickups every second. As you move, the game keeps
at least three supplies within 12 walking tiles, using actual open paths.

| Farm supply | Effect |
| --- | --- |
| Turkey Trot | Double movement speed for 12 seconds |
| Mud Trap | A 25-second puddle slows the farmer by 80% for 10 seconds when crossed |
| Haystack Hop | Teleport at least 20 tiles away and 28 tiles from the farmer, plus 4 seconds of double speed |
| Feather Gust | From up to 14 clear tiles away, push the farmer up to 10 tiles and stagger him for 2.5 seconds |
| Fence Slip | Cross chicken wire for 12 seconds; solid obstacles and outer bounds remain solid |

Hux, unused supplies, best rescue count, and total rescued turkeys are saved
in browser storage separately from Miz and the original game's progression.
Getting caught or returning to the menu keeps all earned rewards.

**Turkey Disguise costs 1,000 hux; Blobby Alien costs 10,000 MIZ**, with one character equipped at a time. Both are plain in Abandoned
City, wear a space helmet in Orbital Ruins, a jungle hat in Emerald Wilds,
and a metal helmet in Fallen Keep. Buy and equip them in Myst's Store or the
farm store. In 2D they replace the character sprite; 3D shows the character
in the existing status display. Equipped skins now grant one small passive perk in combat mazes;
collision and starting stats stay the same. Existing hux-bought turkey unlocks and
their equipped state migrate automatically without charging again.

Three additional permanent player skins are available in Myst's Store:
**Shadow Wisp (3,500 MIZ)**, **Ember Spirit (6,000 MIZ)**, and **Crystal Guardian
(8,000 MIZ)**. Their full player silhouettes, themed details, and 3D status
portraits change the character itself. These share the single equipped
character slot with turkey and alien, persist across reloads, and keep
the same starting stats. Each skin grants one small passive perk. The store groups player cosmetics separately from coin
and counter decorations.

The farm retains its autumn style and randomized connected paths, with fewer
pens, walls, and solid obstacles to create more room for evasion.

Farm regression checks:

```bash
node --test scripts/tests/thanksgiving.test.mjs scripts/tests/hux-economy.test.mjs
# With the dev server running and Playwright available:
GAME_TEST_URL=http://127.0.0.1:5189 node scripts/tests/thanksgiving-browser.mjs
GAME_TEST_URL=http://127.0.0.1:5189 node scripts/tests/turkey-cosmetic-browser.mjs
GAME_TEST_URL=http://127.0.0.1:5189 node scripts/tests/october-update-browser.mjs
GAME_TEST_URL=http://127.0.0.1:5189 node scripts/tests/cosmetic-perks-browser.mjs
```

## October update

The calm blue update board on the first page lists the current release's
changes. The existing menus, themes, and Free the Flock artwork are retained.

- Every combat maze has **50 additional ammo pickups and 50 additional medkits**, on distinct reachable tiles. Labyrinth remains free of combat supplies.
- Every Labyrinth difficulty now shifts at **30-second intervals**.
- Rankings show unnamed opponents as **Random Player**. Your custom name includes **(you)**; an entry already named You does not repeat the suffix.
- 3D environments use perspective floor textures, stable world-anchored wall materials, and wall-depth clipping for sprites. Abandoned City has skyscrapers of varying heights, windowed facades, foundations, and textured asphalt. Orbital Ruins has translucent connected routes suspended above stars, a nebula, and an asteroid belt. Emerald Wilds has individual trees with thick trunks, roots, and leafy canopies. Fallen Keep has large, weathered flagstones.
- Coin cosmetics cost **20–180 MIZ**. Blobby Alien costs **10,000 MIZ**; Turkey Disguise costs **1,000 hux**. One-use powers cost **250–2,500 MIZ**.

The **MYST POWERS** control in a combat run activates purchased charges. A
charge is spent only when its effect can apply. Mist Guard replaces Null
Pulse; existing Null Pulse inventory becomes Mist Guard inventory.

| Power | MIZ | Effect |
| --- | ---: | --- |
| Vital Restore | 350 | Restore health to maximum |
| Ammo Refill | 250 | Refill ammo to maximum |
| Mist Guard | 800 | Eight seconds of immunity and clear hostile projectiles |
| Velocity Bloom | 650 | 75% faster movement for 30 seconds |
| Field Armor | 600 | Half incoming damage for 30 seconds |
| Cartographer Flash | 1000 | Reveal the map without awarding exploration coins |
| Arsenal Key | 1500 | Unlock standard weapons for this run |
| Purge Orb | 1250 | Defeat the eight nearest standard enemies; bosses are excluded |
| Phoenix Spark | 2000 | Revive after defeat at half health with eight seconds of protection |
| Exit Fold | 2500 | Move directly to the exit |

Phoenix Spark is available through MYST POWERS on the defeat screen. Revival
and Exit Fold make the run unranked. All purchased and unused charges remain
saved between runs.

## Touch controls

Touchscreen devices automatically receive an in-game control overlay:

- Left joystick: move / strafe.
- Right joystick: aim in 2D or look in 3D; on combat levels, touching it also attacks.
- WEAPON: cycles to the next owned weapon.
- P1 / P2: activate stored power-up slots.
- Labyrinth replaces combat buttons with LIGHT and BREAKER controls.

Keyboard and mouse controls remain enabled on desktop and touchscreen laptops.

## Labyrinth

The fourth opening-page option is **Labyrinth: The Shifting Dark**.

Before a run, choose:

- Difficulty: Easy, Normal, Hard, or Nightmare.
- Time limit: 1–10 minutes. Longer limits generate larger, harder mazes.

Labyrinth rules:

- No enemies, weapons, ammo, medkits, or standard power-ups.
- Every shift generates an entirely new maze topology while preserving the player's exact position and the fixed exit position.
- Collected lights, the equipped light, stored Wall Breakers, the active Breaker timer, and the run timer survive each full rebuild.
- Ten collectible light tools replace weapons: Candle, Glowstick, Flashlight, Lantern, Headlamp, Floodlight, Searchlight, Twin Beam, Prism Lamp, and Watcher's Lantern.
- The original Labyrinth base light is always present. Collected lights add circular or directional illumination on top of it.
- Purple Wall Breaker pickups can be stored up to 10 at a time.
- Activating one gives 10 seconds of wall smashing.
- Silver braced steel walls are generated as complete logical wall segments and cannot be smashed.
- There is no revealing minimap. The locator shows only a blue player dot and green exit dot.
- Labyrinth has its own dark lighting and procedural music theme.
- Reach the exit before the countdown reaches zero.
- Labyrinth runs are not submitted to the combat leaderboards.

## Mobile visibility upgrade

The current build includes:

- Vercel Web Analytics.
- Automatic touchscreen controls.
- Left joystick for movement.
- Right AIM/LOOK joystick uses absolute aiming in 2D and finger-delta looking in 3D; releasing or canceling the touch immediately clears the control.
- 1.7x player-following camera zoom in 2D on touch devices.
- Full-viewport mobile gameplay.
- Landscape-first layout with a rotate-phone prompt in portrait.
- Compact mobile health/ammo/weapon/time HUD.
- Combat levels retain the mobile minimap and Sonar enemy markers.
- Labyrinth uses LIGHT and BREAKER actions, keeps the original base light at all times, and uses only the blue/green-dot locator without storing discovered-map tiles.
- Higher canvas contrast on mobile.
- Fullscreen/landscape button where the browser supports it.
- Desktop keyboard and mouse controls remain unchanged.

## View settings and run summary

The **VIEW** section in Settings includes three persistent controls, all on by
default:

- **Labels** — shows or hides in-world labels.
- **Minimap** — shows or hides the minimap in both 2D and 3D.
- **Pointer** — shows or hides the exit guide. The guide compares 16 directions
  and lights the closest direction toward the exit.

The minimap is rendered through a stable buffered canvas so a completed frame
replaces the previous frame without exposing a cleared canvas.

At the end of every run, the game displays enemies killed, maze discovered,
and the remaining straight-line distance to the exit as a percentage of the
spawn-to-exit distance. **Play Again** starts a fresh run with the same level
settings, while **Main Menu** returns to level selection.

Run the production build and the Vite-alias import-cycle audit together with:

```bash
npm run verify
```


## Combat behavior

- Once an enemy begins pursuing the player, its pursuit speed multiplier ramps linearly from 1x to 3x over 10 seconds and remains at 3x for that pursuit.
- Charger charge speed stacks multiplicatively with the pursuit multiplier.
- Frost still halves the resulting enemy movement speed.
- Temporary maximum-capacity effects never confiscate resources already earned when they expire. Juggernaut can therefore leave health above the normal maximum until damage reduces it naturally.
- Healing and ammo-grant paths preserve existing overflow rather than clamping it downward.



## Developer analytics

Run `supabase/developer-analytics.sql` if the original database setup was
already completed before this feature was added. Fresh installs can simply run
the current `supabase/setup.sql`.

The private dashboard is available at:

```text
/?developer=1
```

Enter the value configured as `DEVELOPER_DASHBOARD_KEY`.

The dashboard shows per anonymous Supabase user:

- games started and finished,
- total active play minutes,
- `$1`, `$2`, `$5`, and custom support-button click attempts,
- latest in-game player name and last-seen time.

The paper-and-pencil button beside Settings lets players send private letters
to the developer. Existing Supabase projects must run
`supabase/developer-letters.sql` once. Letters then appear in the Developer
Inbox on `/?developer=1`.

Support counts are click attempts, not confirmed payments. The client has no
SELECT permission on the analytics table; dashboard reads go through the
server-only Vercel function.

## Equipped skin perks

Only the equipped character grants its perk, in any of the four combat mazes.
Hats stay visual. The effects use run time, pause with the game, and reset on
a new run. Labyrinth and Free the Flock do not use these combat-skin perks.

Each owned skin has **three permanent buff upgrades**, costing **10,000 MIZ
each**, including Turkey Disguise. Buying an upgrade preserves your equipped
skin. Its card shows the current buff and the next tier before purchase;
upgrades apply when you start your next maze. Levels save with your wallet.

| Skin | Base buff | Upgrade 1 | Upgrade 2 | Upgrade 3 |
| --- | --- | --- | --- | --- |
| Turkey Disguise | +10% ammo from pickups | +15% | +20% | +25% |
| Blobby Alien | +10% medkit healing | +15% | +20% | +25% |
| Shadow Wisp | +15% speed for 2s; 20s cooldown | +20% for 2.5s; 18s cooldown | +25% for 3s; 16s cooldown | +30% for 3.5s; 14s cooldown |
| Ember Spirit | +3 fire damage every 10 hits | +5 every 9 hits | +7 every 8 hits | +10 every 7 hits |
| Crystal Guardian | Absorb 5 damage; 25s cooldown | Absorb 7; 23s cooldown | Absorb 9; 21s cooldown | Absorb 12; 18s cooldown |

Ammo/health perks affect ground pickups only. Wisp and Crystal do not spend
their effects on immune hits. Ember counts real melee and projectile hits,
not misses, defeated enemies, or reflected enemy attacks.

3D scene update, October 26: Emerald Wilds barriers use thick trees with broad
roots, substantial trunks, and canopies. Orbital Ruins uses rounded suspended
asteroid barriers and continuous translucent routes. Stars, a world-positioned
nebula, and a 3D asteroid belt remain visible beneath the paths. Moving changes
their perspective and parallax. The routes follow the existing walkable map.
World-space triangles, camera clipping, and per-pixel depth fix the stretched
strips seen when approaching or turning beside walls. Pickups are shaded 3D
boxes/cubes with faces that change naturally as the camera moves. Pickup feet,
enemies, exits, and decorations use the same floor projection. The old browser
decoration overlay is now disabled in 3D; its scenery draws inside the normal
entity pass with shared obstacle clipping and depth ordering. The original 2D
overlay and artwork are preserved. Maze collision and routes remain the same.

## Player name — November 2 update

New players choose a name once before the first page. It saves on this device
and is used in every mode. Existing named profiles migrate automatically.
Existing anonymous playtime transfers once using the higher of anonymous and
named playtime, preserving earned unlocks without duplicating hours or rewards.
Rename using Player name / Use name on the first page. Normal combat mazes
start directly; Labyrinth keeps its settings dialog without asking for a name.

The existing developer analytics endpoint receives the named visitor as soon
as the name is chosen, before any game starts. Blank analytics events retain
the saved name. The existing developer dashboard reads that player name;
no new database migration is required. The existing Supabase/Vercel analytics
configuration is still used.

## Playtime modes — November 2 update

**Powerup Defense** unlocks after one hour of active play. It now includes all
**20 original powerups**, with **14 damaging defenses**, six upgrade tiers,
and **60 increasingly difficult waves** on each of four selectable levels:
Abandoned City, Orbital Ruins, Emerald Wilds, and Fallen Keep. Each level has
its own route, obstacles, native maze artwork, enemies, and defender artwork.
Changing maps asks before discarding an active battle. Currencies and other
mode progress remain untouched. Use 1–9, 0, minus, and the displayed letters
to choose defenses; S cycles 1× / 2× / 3×. Current and next statistics remain
visible before an upgrade. Playtime counts real active seconds at every speed.

Tower Defense artwork now includes twenty distinct defense machines and
matching sharp shop icons, visible upgrade fittings, aiming and recoil,
clearer routes, themed cores, and more readable enemy health and status effects.
Terrain keeps each original maze's palette. Orbital Ruins has floating pads
and bridges over stars; Emerald Wilds has thicker trees around its terrain.

Long Arms now deals **13 damage per sweep** with a **0.95-second base cooldown**
(previously 18 damage every 0.7 seconds). It still hits every enemy in range,
costs 155 energy, and has six upgrade tiers. The same slower attack rate and
reduced damage carry through its upgrades.

Pausing shades the frozen battlefield without a pause dialog or text. Use
Resume in the sidebar, or Space / P with the board focused, to continue.
Selecting an aimed defense exposes four target priorities:

- **Strongest:** highest remaining health within range.
- **Weakest:** lowest remaining health within range.
- **First:** furthest along the route, closest to the core.
- **Last:** least progress along the route, closest to the spawn.

Each defense keeps its own selection, including after upgrading. The default
is First. You can adjust priorities while paused; building, upgrading, selling,
and simulation remain paused. Scattershot sprays, Long Arms sweeps, and support
fields keep their area effects without a target selector. Targeted explosions
and chains choose their initial enemy using the selected priority.

**The Cube** unlocks after two hours. It is one connected **100 × 100 × 100**
maze, with four units per story (25 stories). Randomized ramps connect the
stories with climbs of 1–10 stories. Every climb is walked continuously.
A new Cube randomizes ramp locations, directions, lengths, and heights;
a saved Cube retains its layout. Floors, ceilings, passage portals, and
the outer shell remain sealed.

The Cube fills the viewport and has no status dock or compass.
Its compact **3D minimap** remains; expand it with M to orbit, pan, zoom, inspect
altitude slices, follow the player, or see the whole volume. Cyan lines are ramps.
The map does not move the player.

Cube controls:

- **Click once** to capture mouse look; move the mouse without holding a button.
- **First Escape** releases the cursor and suspends movement. **Second Escape**
  saves and returns to the first page. Clicking the maze captures the mouse again.
- **WASD** walks; arrows move/turn. **Page Up / Page Down** look vertically.
- Walk onto ramps to ascend or descend.
- **M** opens/closes the navigable 3D map and releases the cursor for its controls.
- On touchscreens, use the MOVE and LOOK joysticks and Back.
  Continue maze resumes after the app loses focus.

Position, collected powers, and explored junctions save every five active
seconds and on release or exit. Previous Cube saves keep their progress;
positions affected by the new layout move to a safe nearby landing.
The original mazes, wallets, cosmetics, music, and Free the Flock remain intact.

Entering **oibougvovov** as the player name unlocks both modes immediately and
adds **1,000,000 MIZ + 10,000 hux** once per wallet. Retyping or reloading does
not repeat the reward. Existing items and inventories remain unchanged.

Validation:

```bash
npm run verify
node --test scripts/tests/*.test.mjs
```

Optional native Canvas visual checks for all four Tower Defense maps and all
twenty icons are in `scripts/tests/tower-defense-rendering.mjs`. Set
`GAME_CANVAS_MODULE_PATH` to a separately installed `@napi-rs/canvas/index.js`
to run them; the game itself has no native Canvas dependency.

Browser scenarios use a locally available Playwright installation through
`PLAYWRIGHT_MODULE_PATH`: `first-player-identity-browser.mjs`,
`expedition-browser.mjs`, and `cube-mouse-controls-browser.mjs` in scripts/tests.
Checks include all 20 power mechanics, four earned-budget 60-wave victories,
first-time identity and the developer API boundary, connected compact topology,
random ramp placement and climbs, saved ramp positions, sealed geometry,
mouse release/two-Escape exit, and real desktop/mobile controls and map navigation.

## Controller support: the five base games

Connect a standard-mapped Xbox or PlayStation controller and press a button.
Controller support covers Abandoned City, Orbital Ruins, Emerald Wilds,
Fallen Keep, and Labyrinth, in both 2D and 3D, plus their level menu,
settings, and Myst Store. Cube, Powerup Defense, and Free the Flock keep
their existing controls.

| Control (PlayStation / Xbox) | While playing a base maze |
| --- | --- |
| Left stick | Analog movement |
| Right stick | Aim in 2D; turn in 3D |
| R2 / RT | Attack; activate one Wall Breaker in Labyrinth |
| L1–R1 / LB–RB | Previous/next owned weapon or Labyrinth light |
| Square / X | Use stored power-up slot 1 |
| Triangle / Y | Use stored power-up slot 2 |
| Cross / A | Use stored power-up slot 3 |
| Circle / B | Scroll the in-game sidebar down; hold to continue scrolling |
| L2 / LT | Leave the current maze and return to level selection |
| D-pad Up | Toggle minimap |
| Options / Menu | Pause/resume and open settings or purchased powers |

The three stored slots apply to the four combat mazes. Labyrinth keeps its
existing light and Wall Breaker inventory. In 3D, Circle opens the existing
settings popover if it is closed and scrolls it when its contents overflow.

In menus and shops, the D-pad moves focus or scrolls vertically; left/right
adjusts a focused slider or selection. Cross/A selects and Circle/B closes
the current menu. The shop can scroll even when all purchases are disabled.
Owned Myst Store consumables are available from **Options → Purchased powers**;
they stay separate from the three collected power-up slots.

Look sensitivity and stick deadzone are saved under controller settings.
Opening the pause menu stops the maze timer and active playtime. Disconnecting
or leaving the browser pauses controller play; held controls must be released
before a newly entered game or resumed run accepts input. Keyboard, mouse,
touch, artwork, prices, maze balance, and saved progress retain their behavior.

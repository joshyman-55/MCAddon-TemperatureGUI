# TemperatureGUI — Minecraft Bedrock Temperature Addon

**By Joshyman55** · Current version: **26.5.7** · Script API `@minecraft/server` 2.10.0

TemperatureGUI adds a dynamic temperature and survival system to Minecraft Bedrock Edition. Every biome has its own climate with a day/night swing, weather and shelter change how hot or cold it feels, and your body reacts over time with frostbite, heatstroke and thirst.

> [!WARNING]
> **Only download TemperatureGUI from the `main` branch.** Every other branch is off limits, including old version branches like `26.4` and `26.5`, which are outdated and no longer supported, and development branches, which can be unfinished or broken. The `main` branch always has the current official release.

> [!IMPORTANT]
> **New in 26.6: the Air Conditioning Update ❄️ (now in testing)**
> Cool or heat your base with a working mini-split AC. [See what's in it](#266--air-conditioning-update).
>
> **26.6 isn't released yet.** Only the developers are testing it right now, so there's no download yet, and some details may change. The planned release date is December 30, 2026. Until then, use 26.5.7, the current version.

---

## Features

- **Three-temperature model**
  - **Actual Temp:** environment only (biome, time of day, weather, altitude, shelter, hazards)
  - **Body Temp:** your physiological temperature (32.0–43.0 °C / 89.6–109.4 °F), which slowly follows the environment
  - **Feels Like:** Actual Temp adjusted for humidity and direct contact (fire, lava, snow, ice)
- **Biome climates:** every biome has a default, minimum and maximum temperature, with daily variation in intensity
- **Underground caves stay steady:** cave biomes with a ceiling overhead barely change between day and night
- **Weather, UV and shelter:** rain and thunder cool you down, sunlight builds UV heat, and a roof overhead moderates the temperature
- **Altitude cooling:** gets colder above Y 300
- **Humidity:** humid biomes (jungle, swamp, oceans, sulfur caves…) feel hotter, and dry air makes you thirsty faster
- **Frostbite and heatstroke:** escalating effects, damage and screen overlays
- **Thirst:** 0–20 bar; sprinting, mining, damage and dry air drain it, and water bottles, potions and milk refill it
- **Armor and enchantments:** armor insulation, Fire Resistance, Fire Protection and Frost Walker
- **Combat effects:** snowballs chill you; Fire Aspect, Flame arrows and fireballs heat you up
- **Persistent:** temperature, body temp, humidity, thirst and settings save across relogs

---

## Commands

There are two ways to run each command. Both do the same thing.

| Chat command | Function command | Effect |
|---|---|---|
| `;temp celsius` | `/function temp/celsius` | Show temperatures in °C |
| `;temp fahrenheit` | `/function temp/fahrenheit` | Show temperatures in °F |
| `;time 12h` | `/function time/12hr` | 12-hour clock (3:45 PM) |
| `;time 24h` | `/function time/24hr` | 24-hour clock (15:45) |
| `;time military` | `/function time/military` | Military clock (09:05) |

- **Chat commands** need **Beta APIs** turned on in the world, because the chat event (`chatSend`) is still a beta feature.
- **Function commands** work without Beta APIs but need **cheats** turned on. They're the stand-in until `chatSend` reaches the stable API.

**Debug (for testing):** `/tag @s add tempgui_debug`, then use a **stick** on a block to print debug info, including the raw biome ID.

---

## Installation

Get the `.mcaddon` from the **`main`** branch only (see the warning at the top).

1. Double-click `TemperatureGUI_26.5.7.mcaddon`. Minecraft imports both packs.
2. In your world settings, turn on the **Temperature System BP** and **Temperature System RP**.
3. Under **Experiments**, turn on **Beta APIs** for the `;temp` / `;time` chat commands, or turn on **cheats** to use the `/function` commands instead.

**Requirements:** Minecraft Bedrock Edition 1.21.0 or newer.

---

## Biome Temperatures (°C / °F)

| Biome | Default | Min | Max |
|---|---|---|---|
| Frozen (ice spikes, frozen peaks…) | −18 °C / 0 °F | −30 °C / −22 °F | −10 °C / 14 °F |
| Snowy | −10 °C / 14 °F | −20 °C / −4 °F | −2 °C / 28 °F |
| **Ice Caves** *(new)* | −5 °C / 23 °F | −10 °C / 14 °F | −1 °C / 30 °F |
| Taiga | 5 °C / 41 °F | −8 °C / 18 °F | 12 °C / 54 °F |
| Hills | 8 °C / 46 °F | −2 °C / 28 °F | 16 °C / 61 °F |
| Pale Garden | 10 °C / 50 °F | 0 °C / 32 °F | 16 °C / 61 °F |
| Ocean | 10 °C / 50 °F | 2 °C / 36 °F | 16 °C / 61 °F |
| Dappled Forest | 11 °C / 52 °F | 2 °C / 36 °F | 18 °C / 64 °F |
| Plains | 12 °C / 54 °F | 5 °C / 41 °F | 22 °C / 72 °F |
| Forest | 13 °C / 55 °F | 4 °C / 39 °F | 20 °C / 68 °F |
| Deep Dark | 13 °C / 55 °F | 6 °C / 43 °F | 18 °C / 64 °F |
| Dark Forest | 14 °C / 57 °F | 4 °C / 39 °F | 20 °C / 68 °F |
| Dripstone Caves | 14 °C / 57 °F | 5 °C / 41 °F | 20 °C / 68 °F |
| Birch Forest | 16 °C / 61 °F | 6 °C / 43 °F | 22 °C / 72 °F |
| Mushroom Fields | 16 °C / 61 °F | 8 °C / 46 °F | 22 °C / 72 °F |
| Lush Caves | 18 °C / 64 °F | 10 °C / 50 °F | 24 °C / 75 °F |
| Swamp | 20 °C / 68 °F | 12 °C / 54 °F | 28 °C / 82 °F |
| Cherry Grove | 20 °C / 68 °F | 10 °C / 50 °F | 26 °C / 79 °F |
| Beach | 22 °C / 72 °F | 16 °C / 61 °F | 30 °C / 86 °F |
| Sulfur Caves | 25 °C / 77 °F | 21 °C / 70 °F | 31 °C / 88 °F |
| Warm Ocean | 26 °C / 79 °F | 16 °C / 61 °F | 32 °C / 90 °F |
| Jungle | 28 °C / 82 °F | 20 °C / 68 °F | 36 °C / 97 °F |
| Savanna | 33 °C / 91 °F | 24 °C / 75 °F | 40 °C / 104 °F |
| Badlands | 35 °C / 95 °F | 26 °C / 79 °F | 44 °C / 111 °F |
| Desert | 42 °C / 108 °F | 38 °C / 100 °F | 56 °C / 133 °F |
| Nether | 75 °C / 167 °F | 55 °C / 131 °F | 100 °C / 212 °F |
| The End | −120 °C / −184 °F | −150 °C / −238 °F | −90 °C / −130 °F |

---

## °C ↔ °F

TemperatureGUI calculates everything in °C. Switch the HUD to °F with `;temp fahrenheit`.

- **°F = °C × 9/5 + 32**
- **°C = (°F − 32) × 5/9**

| °C | °F | Feels |
|---|---|---|
| −40 | −40 | Extreme cold |
| −18 | 0 | Frostbite risk |
| 0 | 32 | Freezing |
| 10 | 50 | Cool |
| 20 | 68 | Comfortable |
| 30 | 86 | Hot |
| 37 | 98.6 | Normal body temp |
| 40 | 104 | Heatstroke range |
| 100 | 212 | Boiling / lava |

---

## HUD Color Legend

The temperature on the action bar changes color with how hot or cold it is.

| Color | °C | °F | Meaning |
|---|---|---|---|
| 🟪 Purple | ≤ 0 | ≤ 32 | Freezing |
| 🟦 Aqua | 1–9 | 33–48 | Very cold |
| 🟩 Green | 10–15 | 49–59 | Cool |
| 🟨 Yellow | 16–25 | 60–77 | Warm |
| 🟧 Orange | 26–35 | 78–95 | Hot |
| 🟥 Red | > 35 | > 95 | Dangerous |

---

## Version Numbering

Versions follow **26.x.y**:

- **x** changes for a **major feature** (e.g. 26.5 → 26.6)
- **y jumps to .5** for a **minor feature** added to the same version (e.g. 26.5.2 → 26.5.5)
- **y +1** for **bug fixes only** (e.g. 26.5.6 → 26.5.7); fixes may go past .9 if needed
- Skipped numbers (like 26.5.3–26.5.4) stay unused

**This scheme applies from 26.5 onward.** Earlier releases, including 26.5.1 and 26.5.2, were numbered before the scheme was set, so some of them include new features under a "+1" number. 26.5.6 (Ice Caves) is also an exception: it added a new biome under a "+1" number.

---

## Version History

> [!NOTE]
> **Old versions are archived.** Past versions such as 26.3, 26.4 and 26.5 are saved on Joshyman55's personal Google Drive as an archive. They aren't public downloads; the only official download is the current version on the `main` branch.

### 26.0 — Core Temp System
**26.0 (March 28, 2026)**
- Biome-based temperature ranges: each biome has a default, min and max temp in °C
- Day/night sine curve temperature variation, peaking at MC time 6000 and lowest at 18000
- Block-vote biome fallback: scans nearby blocks to guess the biome when detection fails
- Action bar HUD showing temperature and in-game time
- °C-only display
- Frostbite system: accumulates cold exposure, applies Slowness and freeze damage (below −9 °C / 15 °F)
- Heatstroke system: accumulates heat exposure, applies Nausea and Weakness (above 42 °C / 108 °F)
- Player state stored in JavaScript Maps per player ID

**26.0.1 (March 29, 2026)**
- Stability fixes only, no new features

### 26.1 — Unit System Update
**26.1 (April 4, 2026)**
- Added °F as an optional display unit, triggered by using a compass item
- °C remained the default and the internal calculation unit
- No new survival mechanics

**26.1.1 (April 5, 2026)**
- Bug fixes

**26.1.2 (April 18, 2026)**
- Bug fixes

**26.1.3 (April 25, 2026)**
- Bug fixes

### 26.2 — Armor & Survival Expansion Update
**26.2 (May 14, 2026)**
- Armor resistance: Diamond +8 cold / +6 heat per piece; Netherite +6 heat per piece; Iron +4 cold per piece
- UV system: accumulates during daylight based on sun strength, adds bonus heat on top of biome temp, drains at night or indoors
- Indoor shelter detection: scans up to 8 blocks above the player for a solid roof and moderates temp toward a comfort zone
- Respawn temperature system: saves temp before death and restores it after a grace period if respawning in the same biome family
- Hydration system added

**26.2.1 (May 16, 2026)**
- Bug fixes

### 26.3 — Combat Update
**26.3 (May 24, 2026)**
- Snowball cooling: hitting a player drops temp by 3 °C (5.4 °F) instantly, with a floor of −30 °C (−22 °F); the message shows in the target's preferred unit
- Fire enchant heat spikes: Fire Aspect I caps at 85 °C (185 °F), Fire Aspect II at 100 °C (212 °F), Flame arrow at 90 °C (194 °F) (instant jump to 70 °C (158 °F)), ghast/small fireballs at 95 °C (203 °F) (instant jump to 75 °C (167 °F)); spikes last 8 ticks and a higher cap overwrites a lower one
- Unit toggle moved to `/function tempunit_f` and `/function tempunit_c` via tag polling, permanently replacing the 26.1 compass toggle

**26.3.1 (May 30, 2026)**
- Bug fixes

**26.3.2 (June 19, 2026)**
- Modified the End dimension temp range to −150 °C (−238 °F) to −90 °C (−130 °F) (default −120 °C (−184 °F))
- Fixed a purple color display bug in the HUD temperature colors
- Only signed public release on Google Drive at the time

### 26.4 — Fire and Frost Protection Update
**26.4 (July 1, 2026)**
- Fire Resistance effect: suppresses heatstroke up to 95 °C (203 °F); no protection in lava at 100 °C (212 °F)
- Fire Protection I–IV: requires all 4 armor pieces; the lowest level across pieces sets the cap (I → 60 °C (140 °F), II → 75 °C (167 °F), III → 90 °C (194 °F), IV → 100 °C (212 °F) / full lava immunity)
- Frost Walker I–II (boots): requires all 4 armor pieces; I → immunity down to −89 °C (−128 °F), II → immunity down to −150 °C (−238 °F)
- Area guards: Frost Walker inactive above 0 °C (32 °F); Fire Protection/Resistance inactive below 0 °C (32 °F)
- If both Fire Resistance and Fire Protection are active, the higher cap wins

### 26.5 — The Core Redesign + Thirst Update
**26.5 (September 6, 2026)**
- Migrated to `@minecraft/server` API 2.8.0 (from 1.14.0) and rebuilt on an esbuild + VS Code pipeline (replacing bridge.)
- Replaced Map-based player state with dynamic properties, persisting across relogs via load-on-spawn, save-on-playerLeave and a periodic safety save every 24,000 ticks
- Removed the block-vote biome fallback in favor of native `getBiome()`
- Three-temp model: Actual Temp (ambient only), Body Temp (physiological, clamped 32.0–43.0 °C / 89.6–109.4 °F, one-decimal precision), Feels Like (derived from Actual Temp plus humidity/wetness)
- Combat and personal heat sources (snowballs, fire enchants, fireballs, being on fire) now affect only Body Temp and Feels Like, never Actual Temp
- Snow/ice block contact still affects Actual Temp (real environmental cold)
- Event-based weather detection (rain/thunder) via `world.afterEvents.weatherChange`, replacing the nonexistent `getWeather()` API
- Action bar redesigned into a two-line color-coded display: Actual Temp, Feels Like, Body Temp, Humidity, Weather
- Thirst system: 0–20 scale mirroring the hunger bar; an exhaustion accumulator (sprinting, mining, damage) drives depletion, and water/potions refill it
- Thirst bar JSON UI in progress: icon assets placed and data pipeline wired, currently blocked on a "Type not specified" error in `hud_screen.json`
- Frost/heat screen overlays, Vector3 migration and activity-based heat generation not yet started
- Starts the modern era; does not replace 26.4
- Unit switch changed from `/function tempunit_c` / `tempunit_f` to `/function temp/celsius` / `temp/fahrenheit`

**26.5.1 (September 19, 2026)**
- Added chat commands for the unit toggle; `/function` commands stay as the stand-in until `chatSend` reaches the stable API
- Introduced 24-hour and military time

**26.5.2 (October 10, 2026)**
- Upgraded the Script API to 2.10.0
- Fixed critical bugs

**26.5.5 (October 31, 2026) — New Biomes Update**

*New*
- **Dappled Forest** biome: 11 °C / 52 °F (range 2–18 °C / 36–64 °F), neutral family
- **Sulfur Caves** biome: 25 °C / 77 °F (range 21–31 °C / 70–88 °F), humid, warm family; based on real sulfur caves (Movile Cave ~21 °C / 70 °F, Cueva de Villa Luz ~28 °C / 82 °F)
- **Steady cave temperatures:** Sulfur, Lush, Dripstone and Deep Dark caves swing only 25% as much between day and night and build no UV while there's a ceiling overhead; surface patches open to the sky behave like normal biomes
- Strict chat commands: `;temp celsius | fahrenheit` and `;time 12h | 24h | military`; anything else stays normal chat
- Debug stick limited to players tagged `tempgui_debug`

*Fixes*
- Drinking water bottles, potions and milk now refills thirst (+2) and adds a hydration charge
- Thirst resets to full on respawn
- Snow burial now requires actually being enclosed by snow blocks, not just standing near them
- Indoor detection ignores non-solid blocks (torches, signs, plants, vines, water) as a roof
- Flame arrow heat now checks whether the arrow is burning, with the bow enchantment as a backup
- Heavy armor no longer makes players completely immune to frostbite
- Severe cold (about −24 °C / −11 °F and below) can now push Body Temp into frostbite range
- Sprinting drains thirst at a pace closer to vanilla hunger
- Sleeping resets temperature only once per night
- Body Temp and humidity now save across relogs
- Warm oceans no longer default to cold-lake water temperature
- Player data is fully cleaned up when a player leaves
- Script errors are reported at most once every 5 seconds instead of flooding the screen

**26.5.6 (December 22, 2026) — Ice Caves**

*New*
- **Ice Caves** biome (from Minecraft's Deep Freeze drop): −5 °C / 23 °F (range −10 to −1 °C / 14–30 °F), cold family, normal humidity
- Ice Caves keep a steady temperature underground, like the other cave biomes

*Changes*
- Snowy, Frozen and End biomes now count as one "frozen" family when you respawn, so dying in one and respawning in another restores your temperature

**26.5.7 (December 23, 2026)**
- Fixed the HUD showing Clear when you join a world while it's raining
- Fixed the HUD staying on Rain or Thunder after sleeping through a storm or using `/toggledownfall`
- Fixed temperature and humidity following the wrong weather in those cases

### 26.6 — Air Conditioning Update
**26.6 (in testing, will be released on December 30, 2026)**

> ⚠️ **Testing phase:** only the developers can test 26.6 right now. There's no `.mcaddon` for it on any branch. It will be on `main` when it's released.

- **Air conditioner:** a wall-mounted mini-split that cools or heats players within 8 blocks who have a roof overhead
- **Temperature display:** the AC's screen shows its mode and set temperature in °C (0.5° steps) or °F (whole degrees)
- **Condenser:** the outdoor unit; each AC needs its own, linked within 32 blocks and with open sky above it. Without one, only Fan works
- **Starts off:** a new AC stays off until you turn it on with the remote
- **AC remote:** pairs with an AC and links its condenser; sets the temperature from 15.5 to 32 °C (60 to 90 °F), mode, unit and power. Each remote remembers its own unit
- **Four modes:** Cool only lowers the room's temperature, Heat only raises it, Fan makes Feels Like up to 2 °C (3.6 °F) cooler, and Dry brings humidity down to 30%
- **HUD change:** Temp now always shows the outdoor temperature, and Feels Like covers wherever you are, including indoors with the AC on
- Lava, fire, magma and water still override the AC
- Airflow you can see, tinted by mode, and separate sounds for cooling, heating, the fan, the condenser and the power button
- Crafting recipes for the air conditioner, condenser and remote
- Added `@minecraft/server-ui` 2.1.0 for the remote's screen, which stays open while you press buttons

Until then, 26.5.7 is the current version.

---

## Copyright & License

© 2026 Joshyman55. All rights reserved.

TemperatureGUI, including its scripts, behavior pack, resource pack, textures and documentation, is the property of Joshyman55.

**You may:**
- Download the official release only from Joshyman55's official sources
- Install and play it in your own worlds and on servers you play on

**You may not, without explicit written permission from Joshyman55:**
- Copy, reuse or extract any part of the code or assets
- Modify, edit or create derivative works of the addon
- Re-upload, redistribute, mirror or share the files
- Sell the addon or include it in paid content, bundles or modpacks
- Claim the addon or any part of it as your own

To request permission, contact Joshyman55 first. Permission is only valid if given in writing.

*Minecraft is a trademark of Mojang Synergies AB. TemperatureGUI is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.*

---

## Questions & Answers

### General

**1. What is TemperatureGUI?**
A Minecraft Bedrock addon that adds temperature, body heat, humidity and thirst to survival.

**2. Does it work on Java Edition?**
No. It's only for Bedrock Edition.

**3. Where do I download it?**
From the `main` branch of this page only. Every other branch is off limits.

**4. Do I need Beta APIs or cheats?**
Not to play. Beta APIs are only for the chat commands like `;temp`, and cheats are only for the `/function` commands. Minecraft turns off achievements in a world that uses either one.

**5. How do I change to Fahrenheit?**
Type `;temp fahrenheit`, or run `/function temp/fahrenheit`. Use `celsius` to go back.

**6. Why is Feels different from Temp?**
Feels Like also counts humidity and what you're touching, like fire, lava, snow or ice.

**7. How do I stop frostbite or heatstroke?**
Get out of the cold or heat. Go indoors, warm up by a campfire or cool off in water, and give your Body temperature time to recover.

**8. How do I refill thirst?**
Drink a water bottle, a potion or milk.

**9. Do I lose my temperature and thirst when I leave the world?**
No. They're saved, along with your settings.

**10. Can I edit it or upload it somewhere else?**
No, not without written permission from Joshyman55. Share a link to this page instead.

### About 26.6 — Air Conditioning Update

**11. What is 26.6?**
The Air Conditioning Update. It adds a wall-mounted mini-split AC, an outdoor condenser and a remote.

**12. Can I test 26.6 now?**
No. It's in testing, and only the developers can test it. There's no `.mcaddon` for it yet.

**13. When does it come out?**
It's planned for December 30, 2026, on the `main` branch. The date could change if testing finds a big problem.

**14. What modes does the AC have?**
Cool, Heat, Fan and Dry.

**15. Do I need a condenser?**
Yes, for Cool, Heat and Dry. Each AC needs its own, within 32 blocks and under open sky. Without one, only Fan works.

**16. How far does the AC reach?**
8 blocks. You also need a solid roof overhead. Glass and leaves don't count as a roof.

**17. What temperatures can I set?**
15.5 to 32 °C, or 60 to 90 °F.

**18. Can I use it in an underground base?**
Yes. Dig an open shaft from the condenser straight up to the surface, and never cover it.

**19. Does it work in the Nether or the End?**
No. Those places don't count as indoors, so the AC has no effect there.

**20. Will I be able to craft it in survival?**
Yes. The air conditioner, condenser and remote all have crafting recipes.

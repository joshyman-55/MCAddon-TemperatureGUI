# TemperatureGUI — Minecraft Bedrock Temperature Addon

**By Joshyman55** · Current version: **26.6.1** · Script API `@minecraft/server` 2.10.0

TemperatureGUI adds a dynamic temperature and survival system to Minecraft Bedrock Edition. Every biome has its own climate with a day/night swing, weather and shelter change how hot or cold it feels, and your body reacts over time with frostbite, heatstroke and thirst.

> [!WARNING]
> **Only download TemperatureGUI from the `main` branch.** Every other branch is off limits, including old version branches like `26.4` and `26.5`, which are outdated and no longer supported, and development branches, which can be unfinished or broken. The `main` branch always has the current official release.

> [!IMPORTANT]
> **New in 26.6: the Air Conditioning Update ❄️**
> Cool or heat your base with a working mini-split AC. [See how to set it up](#air-conditioning).

---

## Features

- **Three-temperature model**
  - **Temp:** the outdoor temperature (biome, time of day, weather, altitude)
  - **Body Temp:** your physiological temperature (32.0–43.0 °C / 89.6–109.4 °F), which slowly follows the environment
  - **Feels Like:** what you feel where you are, including indoors, the AC, humidity and direct contact (fire, lava, snow, ice)
- **Air conditioning:** a mini-split AC, an outdoor condenser and a remote, with five modes
- **A different morning every day:** the first day starts at the biome's default temperature, and later days are up to 3 °C (5.4 °F) warmer or colder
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

## Air Conditioning

### Set it up

1. Put the **air conditioner** on a wall. You need a solid roof no more than 8 blocks above you.
2. Put the **condenser** outside, with open sky above it, within 32 blocks of the AC.
3. Use the **remote** on the AC, then on the condenser. Chat tells you when they're linked.
4. Use the remote in the air to open its screen, and press **Power**. A new AC starts off.

It takes about 2 to 4 minutes to cool a hot room. Watch **Feels** on the HUD, because Temp always shows the outdoor temperature.

### Modes

| Mode | What it does | Needs a condenser |
|---|---|---|
| Auto | Picks Cool or Heat for you | Yes |
| Cool | Cools the room to your number | Yes |
| Heat | Warms the room to your number | Yes |
| Fan | Makes Feels up to 2 °C (3.6 °F) cooler | No |
| Dry | Brings humidity down to 30% | Yes |

In Auto, the remote also shows what it's doing: **Cooling**, **Heating**, **Holding** (it reached your number and keeps it there) or **Resting** (the room is fine without it).

### Good to know

- **Reach:** 8 blocks. Walls, floors, glass and closed doors block it. Open a door and the next room gets it too.
- **Room size:** one AC handles about 120 floor blocks, like 10 × 12. In a bigger room it's slower.
- **Filter:** it gets dirty after about 30 Minecraft days of running, or 15 in deserts and badlands. A dirty filter makes the AC half as fast. Put a water bucket in your inventory and press **Clean filter** on the remote.
- **Refrigerant:** it can slowly leak. If the remote says it's empty, break the AC, put it back, then pair and link it again.
- **Extreme weather:** the AC shuts off at 60 °C (140 °F) outside, and Heat stops below −30 °C (−22 °F).

> [!CAUTION]
> **Don't turn it on in the Nether or the End.** In the Nether, the condenser explodes and the AC catches fire, which can spread to wood. In the End, the AC freezes and breaks. It's safe while it's off.

### Crafting

Use a crafting table. Each row goes left to right.

| Item | Top row | Middle row | Bottom row |
|---|---|---|---|
| Air Conditioner | iron, iron, iron | copper, blue ice, copper | iron, redstone dust, iron |
| AC Condenser | iron, copper, iron | copper, block of redstone, copper | iron, iron, iron |
| AC Remote | empty, glass pane, empty | iron, redstone dust, iron | empty, stone button, empty |

Iron and copper are ingots. You may also see recipes for an AC Wrench and refrigerant items. Regular players can craft them but can't use them in this version.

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

1. Download `TemperatureGUI [26.6.1].mcaddon` and double-click it. Minecraft imports both packs.
2. In your world settings, turn on the **Temperature System BP** and **Temperature System RP**.
3. Under **Experiments**, turn on **Beta APIs** for the `;temp` / `;time` chat commands, or turn on **cheats** to use the `/function` commands instead.
4. Join the world. Chat should say **[TempGUI] v26.6.1 loaded!**

**Updating an old world:** back it up first. If chat doesn't show 26.6.1, go to the world settings, turn both packs off, then turn them on again.

**Requirements:** the latest version of Minecraft Bedrock Edition.

---

## Biome Temperatures (°C / °F)

| Biome | Default | Min | Max |
|---|---|---|---|
| Frozen (ice spikes, frozen peaks…) | −18 °C / 0 °F | −30 °C / −22 °F | −10 °C / 14 °F |
| Snowy | −10 °C / 14 °F | −20 °C / −4 °F | −2 °C / 28 °F |
| **Ice Caves** | −5 °C / 23 °F | −10 °C / 14 °F | −1 °C / 30 °F |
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
**26.6 (December 30, 2026)**

*New*
- **Air conditioner:** a wall-mounted mini-split that cools or heats players within 8 blocks who have a roof overhead
- **Condenser:** the outdoor unit; each AC needs its own, linked within 32 blocks and with open sky above it. Without one, only Fan works
- **AC remote:** pairs with an AC and links its condenser; sets the temperature from 15.5 to 32 °C (60 to 90 °F), mode, fan, swing, unit and power. Each remote remembers its own unit
- **Five modes:** Auto, Cool, Heat, Fan and Dry
- **Inverter:** the AC works hard at first, then gets softer and quieter near your number
- **Fan speed and swing:** Auto, Low, Medium and High, with up/down and left/right airflow
- **Temperature display:** the AC's screen shows its mode and set temperature in °C (0.5° steps) or °F (whole degrees)
- **Walls matter:** walls, floors, glass and closed doors block the AC, and open doors let it through
- **Room size:** each AC has a BTU number, and it's slower in a room that's too big for it
- **Upkeep:** the filter gets dirty and can be washed, and refrigerant can leak
- **Extreme heat and cold:** the AC shuts off to protect itself, and it's destroyed if you run it in the Nether or the End
- Airflow you can see, tinted by mode, and separate sounds for cooling, heating, the fan, the condenser and the power button
- Added `@minecraft/server-ui` 2.1.0 for the remote's screen, which stays open while you press buttons

*Changes*
- Temp on the HUD now always shows the outdoor temperature, and Feels Like covers wherever you are
- The first day starts at the biome's default temperature. Later days are up to 3 °C (5.4 °F) warmer or colder
- After you sleep, Temp and Feels Like go straight to the morning numbers
- The "loaded" message in chat now shows when you join
- Lava, fire, magma and water still override the AC

**26.6.1 (December 30, 2026)**
- Fixed Feels Like changing slowly when you walk into or out of a room with an AC. It now changes to the new temperature within a few seconds
- This works with the AC on or off, and when you leave a big house from far away from the AC
- Each room with an AC keeps its own temperature while you're gone. It's saved with the world
- Each room with an AC keeps its own humidity too, so Dry dries the room even while you're gone
- Fixed a room showing colder than the AC made it when the weather changed while you were away
- Turning an AC on or off while you're inside still changes the room slowly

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

To request permission, [contact Joshyman55](#contact) first. Permission is only valid if given in writing.

**NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**

*Minecraft is a trademark of Mojang Synergies AB.*

---

## Contact

TemperatureGUI is made and published by **Joshyman55**, who is responsible for this addon.

- **Bugs and questions:** open an [issue](https://github.com/joshyman-55/MCAddon-TemperatureGUI/issues) on this page
<!-- When you have an email for the addon, add it here and delete these arrows:
- **Email:** your-addon-email@example.com
-->

---

## Questions & Answers

The rules are strict, but they're the same for everyone. The full version is in [Copyright & License](#copyright--license).

**1. Can I play with it in my own worlds?**
Yes, in as many of your own worlds as you like. It's free.

**2. Can I send the `.mcaddon` file to a friend?**
No. Send them the link to this page. They get the same addon, and it's always the newest version.

**3. Can I use it on a server?**
Yes, on servers you play on. The server can't re-upload the files or sell them.

**4. Can I edit the addon or change its code?**
Not without written permission. If you have a good idea, suggest it to Joshyman55 instead.

**5. Where can I download it?**
Only from the `main` branch of this page. Files from anywhere else aren't official, and you won't get help with them.

**6. Can I play with friends?**
Yes. Add it to your world and invite them. Minecraft gives them the packs when they join, so nobody has to share the file.

**7. Can I say I made it?**
Never. You can say you use it, but it's made by Joshyman55.

**8. Can I test upcoming versions early?**
No. Only the developers can test a version before it's released. That includes building it yourself from a development branch. Everyone gets each new version at the same time, on `main`.

**9. Can I use it with other addons?**
Yes. If something breaks, turn off the other addons first. Addons that also change the player can conflict with it.

**10. Can I copy a small part of the code, a texture or a sound?**
Not without written permission, even if it's small. You're welcome to make your own version of an idea from scratch.

**11. I found a bug. What should I do?**
Open an [issue](https://github.com/joshyman-55/MCAddon-TemperatureGUI/issues) with your TemperatureGUI version, your device and what you were doing. Please be respectful. Clear reports get fixed faster.

**12. Can I upload it to another website or app?**
No. Old and changed copies cause problems for players. Link to this page instead.

**13. Can I put it in a modpack?**
Not without written permission, even if the modpack is free. You can list it as a recommended addon with a link to this page.

**14. Do I have to back up my world before updating?**
You should. Back it up, remove the old packs, then import the new version. If you skip the backup, a lost world can't be recovered.

**15. Can I sell it or put it in something people pay for?**
No. TemperatureGUI is free, and nobody should have to pay for it.

**16. Can I use an old version?**
You can keep one you already have, but it isn't supported. Bugs that are already fixed in the newest version won't be fixed again in an old one.

**17. Can I turn on two versions in the same world?**
No. They'll conflict with each other. Use one version, with both its **BP** and **RP** packs on.

**18. Can I ask for permission to do something that isn't allowed?**
Yes, and asking is always OK. Contact Joshyman55 before you do it. The answer can be no, and a yes only counts in writing.

**19. Can I look at the code to learn how it works?**
Yes, you can read it here on GitHub. Reading is fine, but copying it into your own project isn't.

**20. What if I already broke a rule by mistake?**
Take it down and tell Joshyman55. Honest mistakes can be fixed. Ignoring the rules after you've been told is different, and Joshyman55 can ask for your copy to be removed.
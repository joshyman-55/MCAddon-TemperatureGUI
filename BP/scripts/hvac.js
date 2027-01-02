// ── hvac.js ───────────────────────────────────────────────────────────────────
// 26.6 — Mini-split air conditioner (tempgui:ac) and its remote (tempgui:ac_remote).
//   AC block:  saved list of ACs, mode and temperature on the display, air and hum.
//   Condenser: outdoor unit (tempgui:condenser). One per AC, needs open sky.
//   Remote:    use it on an AC to pair; use it in the air to open the remote screen
//              (▲ ▼, enter a number, mode, fan, swing, clean filter, BTU, °C/°F, power).
//   Wrench:    use it on the AC or the condenser to check them and fix leaks.
//   Refrigerant bucket: use it on the condenser to fill it.
// Imported by: main.js (registers the components), tempCalculator.js (getACInfluence)
// ─────────────────────────────────────────────────────────────────────────────

import { world, system, EquipmentSlot, ItemStack, LiquidType, MolangVariableMap } from "@minecraft/server";
import { CustomForm, ModalFormData, ObservableString, ObservableBoolean, ObservableNumber } from "@minecraft/server-ui";
import {
    fromPalmer, toFahrenheit, isTechnician, DEFAULT_P,
    formatSetpoint, stepSetpoint, parseSetpoint, rangeText
} from "./units.js";
import { HUMIDITY_LERP_RATE } from "./playerState.js";

const AC_ID = "tempgui:ac";
const REMOTE_ID = "tempgui:ac_remote";
const WRENCH_ID = "tempgui:wrench";
const REFRIGERANT_ID = "tempgui:refrigerant_bucket";

// Condenser (outdoor unit)
const CONDENSER_ID = "tempgui:condenser";
const RUNNING_STATE = "tempgui:running";  // block state in condenser.json
const LINE_LENGTH = 32;                   // max blocks between AC and condenser
const CONDENSER_SOUND = "tempgui.condenser";
const CONDENSER_VOLUME = 0.8;
const PROBLEM_TEXT = {                    // extra line on the remote screen
    ok: "",
    none: "§cNo condenser: only Fan works",
    blocked: "§cCondenser needs open sky",
    empty: "§cRefrigerant is empty: only Fan works",
    hot: "§cToo hot outside: the AC is protecting itself",
    cold: "§cToo cold outside: Heat stopped",
    burn: "§cToo hot for any AC here: turn it off!",
    freeze: "§cToo cold for any AC here: turn it off!"
};
const SAVE_KEY = "tempgui:acs";
const MODE_STATE = "tempgui:mode";              // block state in ac.json
const UNITS = ["C", "F", "P"];
const MODES = ["auto", "cool", "heat", "fan", "dry"];   // Mode button order
const MODE_NAME = { auto: "Auto", cool: "Cool", heat: "Heat", fan: "Fan", dry: "Dry" };

// Fan speed (Auto lets the inverter decide)
const FANS = ["auto", "low", "medium", "high"];
const FAN_NAME = { auto: "Auto", low: "Low", medium: "Medium", high: "High" };
const FAN_POWER = { low: 0.2, medium: 0.6, high: 1 };  // air and hum
const FAN_RATE = { low: 0.7, medium: 1, high: 1.4 };   // how fast the room changes

// BTU: how big a room the AC can handle. Only technicians can change it.
const DEFAULT_BTU = 12000;
const MIN_BTU = 6000;
const MAX_BTU = 24000;
const BTU_STEP = 100;                                  // rounds to the nearest hundred
const BTU_PER_BLOCK = 100;                             // for each floor block in the room

// Saved on the remote item itself
const REMOTE_AC_PROP = "tempgui:ac";    // which AC it's paired with (the AC's key)
const REMOTE_UNIT_PROP = "tempgui:unit"; // "C", "F" or "P"

// What's different about each AC. The name on the left is the block's id.
//   rate: how fast it changes the room   vent: blocks to a glass pane (none = uses a condenser)
const AC_TYPES = {
    "tempgui:ac": { modes: MODES, btu: 12000, rate: 1, screen: true },
    "tempgui:portable_ac": { modes: ["cool", "fan", "dry"], btu: 8000, rate: 0.7, vent: 3 }
};

// ACs from before 26.6.5 have no type saved, so they're mini-splits
function getType(ac) {
    return AC_TYPES[ac.type] ?? AC_TYPES[AC_ID];
}

function newAC(type) {
    return { type, on: false, palmer: DEFAULT_P, mode: "cool" };
}

const AC_RADIUS = 8;          // blocks from the AC
const AC_STRENGTH = 1;      // 0–1, how far toward the setpoint
const AC_INDOORS_ONLY = true; // decide
const WALLS_BLOCK_AC = true;  // false = cools through walls

// ── Care: filter, refrigerant and temperature limits ──────────────────────────
const WRENCH_FOR_EVERYONE = false;      // false = only technicians can use the wrench
const DAY_SECONDS = 1200;               // one Minecraft day (don't change)
const FILTER_DAYS = 30;                 // running days from clean to dirty
const DUSTY_BIOMES = ["desert", "badlands"]; // the filter gets dirty twice as fast here
const LEAK_DAYS = 120;                  // about one leak in this many running days
const DRAIN_DAYS = 10;                  // a leak empties the condenser in this many days
const DAMP_BIOMES = ["beach", "ocean", "warmocean", "swamp", "jungle", "lush"]; // metal corrodes here
const LEAK_CAUSE = {                    // what the wrench says
    weather: "extreme weather loosened a fitting",
    corrosion: "damp air corroded the metal",
    dirt: "a dirty filter strained the AC",
    age: "normal wear and vibration"
};
const REFRIGERANT_LOW = 60;             // under this %, it cools and heats slower
const REFRIGERANT_EMPTY = 20;           // under this %, only Fan works
const WEAK_HOT_C = 50;                  // slower from here up
const WEAK_COLD_C = -15;                // Heat is slower below this
const STOP_HOT_C = 60;                  // shuts off to protect itself
const STOP_COLD_C = -30;                // Heat stops below this
const EXPLODE_C = 70;                   // condenser explodes, AC burns (the Nether is 75)
const FREEZE_C = -80;                   // freezes and breaks (the End is -120)
const FIRE_SPREADS = true;              // a burning AC sets wood next to it on fire
const DANGER_SECONDS = 10;              // warning time, then the same time on fire

// Air and hum while the AC is on
const AIR_PARTICLE = "tempgui:ac_air";  // RP/particles/ac_air.json
const AIR_COLOR = {                     // red, green, blue from 0 to 1
    cool: { red: 0.60, green: 0.85, blue: 1.00 },
    heat: { red: 1.00, green: 0.55, blue: 0.25 },
    fan:  { red: 1.00, green: 1.00, blue: 1.00 },
    dry:  { red: 0.95, green: 0.90, blue: 0.60 },
    rest: { red: 1.00, green: 1.00, blue: 1.00 }
};
const FRONT = {                         // which way the AC faces
    north: { x: 0, z: -1 },
    south: { x: 0, z: 1 },
    west:  { x: -1, z: 0 },
    east:  { x: 1, z: 0 }
};
const HUM_SOUND = {                     // names from sound_definitions.json
    cool: "tempgui.ac_cool",
    heat: "tempgui.ac_heat",
    fan:  "tempgui.ac_fan",
    dry:  "tempgui.ac_cool",
    rest: "tempgui.ac_fan"
};
const HUM_VOLUME = 0.6;
const HUM_SECONDS = 4;                  // matches the sound files, don't change

// ── Saved AC list ─────────────────────────────────────────────────────────────
// { "dimension|x|y|z": { on: true, palmer: 44, mode: "cool", filter: 100, refrigerant: 100 } }
let acs = {};
let needsSave = false; // filter and refrigerant change every second, so they save once a minute

function keyOf(dimensionId, loc) {
    return `${dimensionId}|${loc.x}|${loc.y}|${loc.z}`;
}

function loadACs() {
    try {
        acs = JSON.parse(world.getDynamicProperty(SAVE_KEY) ?? "{}");
    } catch (e) {
        acs = {};
    }
    for (const [key, ac] of Object.entries(acs)) {
        if (!MODES.includes(ac.mode)) {
            ac.mode = "cool"; // default if the mode is missing or invalid
        }
        if (ac.room) {
            roomTemps.set(key, { ...ac.room, tick: system.currentTick });
        }
        if (ac.humid) {
            roomHumidity.set(key, { ...ac.humid, tick: system.currentTick });
        }
    }
}

function saveACs() {
    try {
        world.setDynamicProperty(SAVE_KEY, JSON.stringify(acs));
    } catch (e) {
        console.warn(`[TempGUI] Couldn't save ACs: ${e}`);
    }
}

world.afterEvents.worldLoad.subscribe(loadACs);

// The AC block at a saved key, or undefined if it's gone or not loaded
function getACBlock(key) {
    try {
        const [dimId, x, y, z] = key.split("|");
        const block = world.getDimension(dimId).getBlock({ x: +x, y: +y, z: +z });
        return AC_TYPES[block?.typeId] ? block : undefined;
    } catch (e) {
        return undefined;
    }
}

// ── Condenser checks ──────────────────────────────────────────────────────────
// "ok", "none" (not linked or gone) or "blocked" (something above it)
function condenserStatus(ac) {
    if (!ac.condenser) {
        return "none";
    }
    try {
        const [dimId, x, y, z] = ac.condenser.split("|");
        const dimension = world.getDimension(dimId);
        const block = dimension.getBlock({ x: +x, y: +y, z: +z });
        if (block?.typeId !== CONDENSER_ID) {
            return "none";
        }
        if (dimId === "minecraft:nether") {
            return "ok"; // its bedrock ceiling always covers the sky; the heat is the real problem
        }
        const top = dimension.getTopmostBlock({ x: +x, z: +z });
        return top && top.location.y > +y ? "blocked" : "ok";
    } catch (e) {
        return "none";
    }
}

// ── Outside temperature ───────────────────────────────────────────────────────
// tempCalculator.js works it out for each player. An AC uses the closest player's number.
const outside = new Map(); // player id → { dimId, x, z, c, biomeKey, tick }

function getOutside(key) {
    const [dimId, x, , z] = key.split("|");
    if (dimId === "minecraft:nether") {
        return { c: 75, biomeKey: "nether" };
    }
    if (dimId === "minecraft:the_end") {
        return { c: -120, biomeKey: "end" };
    }
    let best = { c: 20, biomeKey: "plains" }; // no number yet: act like a normal day
    let bestDist = Infinity;
    for (const [id, spot] of outside) {
        if (system.currentTick - spot.tick > 1200) {
            outside.delete(id);               // older than a minute
            continue;
        }
        const dist = Math.hypot(spot.x - x, spot.z - z);
        if (spot.dimId === dimId && dist < bestDist) {
            best = spot;
            bestDist = dist;
        }
    }
    return best;
}

// ── Can it run? ───────────────────────────────────────────────────────────────
// "ok", or the reason why not (see PROBLEM_TEXT)
function getProblem(key, ac) {
    const c = getOutside(key).c;
    if (c >= EXPLODE_C) {
        return "burn";
    }
    if (c <= FREEZE_C) {
        return "freeze";
    }
    if (ac.mode === "fan") {
        return "ok"; // Fan only needs the indoor unit
    }
    const status = condenserStatus(ac);
    if (status !== "ok") {
        return status;
    }
    if ((ac.refrigerant ?? 100) < REFRIGERANT_EMPTY) {
        return "empty";
    }
    if (c >= STOP_HOT_C) {
        return "hot";
    }
    if (c < STOP_COLD_C && runningMode(key, ac) === "heat") {
        return "cold";
    }
    return "ok";
}

function canRun(key, ac) {
    return getProblem(key, ac) === "ok";
}

function isDirty(ac) {
    return (ac.filter ?? 100) <= 0; // ACs from before this update start clean
}

// How fast the room changes: the fan speed, then slower for each problem
function getRate(key, ac) {
    const c = getOutside(key).c;
    let rate = (FAN_RATE[ac.fan] ?? 1) * getType(ac).rate;
    if (isDirty(ac)) {
        rate *= 0.5;
    }
    rate *= getRoomFit(key, ac);
    if ((ac.refrigerant ?? 100) < REFRIGERANT_LOW) {
        rate *= 0.7;
    }
    if (c >= WEAK_HOT_C || (c < WEAK_COLD_C && runningMode(key, ac) === "heat")) {
        rate *= 0.7;
    }
    return rate;
}

// ── BTU and room size ─────────────────────────────────────────────────────────
const roomSizes = new Map(); // AC key → { tick, floor } (measured in getACInfluence)

function getBtu(ac) {
    return ac.btu ?? getType(ac).btu;
}

// 12000 → "12,000"
function formatBtu(btu) {
    return String(btu).replace(/(\d)(?=(\d{3})+$)/g, "$1,");
}

// How much BTU this room needs, or 0 if it hasn't been measured yet
function getNeededBtu(key) {
    return (roomSizes.get(key)?.floor ?? 0) * BTU_PER_BLOCK;
}

// 1 = strong enough. Less = the room is too big, so it's slower (never under 0.4).
function getRoomFit(key, ac) {
    const needed = getNeededBtu(key);
    return needed === 0 ? 1 : Math.max(0.4, Math.min(1, getBtu(ac) / needed));
}

// Reads what the technician typed and rounds it to the nearest hundred.
// Returns null if it isn't a number or it's outside the limits.
function parseBtu(text) {
    const clean = String(text).trim().replace(/,/g, "");
    if (!/^\d+$/.test(clean)) {
        return null;
    }
    const btu = Math.round(Number(clean) / BTU_STEP) * BTU_STEP;
    return btu >= MIN_BTU && btu <= MAX_BTU ? btu : null;
}

// Makes the filter dirtier. seconds = 1 normally, or more when time was skipped.
function wearFilter(key, ac, seconds) {
    const speed = DUSTY_BIOMES.includes(getOutside(key).biomeKey) ? 2 : 1;
    const airflow = getBtu(ac) / DEFAULT_BTU; // more BTU moves more air, so more dust
    const perSecond = 100 / (FILTER_DAYS * DAY_SECONDS);
    ac.filter = Math.max(0, (ac.filter ?? 100) - perSecond * speed * airflow * seconds);
    needsSave = true;
}

// What could make this AC leak, and how much more likely that makes it
function getLeakRisk(key, ac) {
    const { c, biomeKey } = getOutside(key);
    if (c >= WEAK_HOT_C || c < WEAK_COLD_C) {
        return { cause: "weather", times: 3 };
    }
    if (DAMP_BIOMES.includes(biomeKey)) {
        return { cause: "corrosion", times: 2 };
    }
    if (isDirty(ac)) {
        return { cause: "dirt", times: 2 };
    }
    return { cause: "age", times: 1 };
}

// Drains a leak, or maybe starts a new one
function wearCondenser(key, ac, seconds) {
    if (ac.leak) {
        const perSecond = 100 / (DRAIN_DAYS * DAY_SECONDS);
        ac.refrigerant = Math.max(0, (ac.refrigerant ?? 100) - perSecond * seconds);
        needsSave = true;
        return;
    }
    const risk = getLeakRisk(key, ac);
    const chance = risk.times / (LEAK_DAYS * DAY_SECONDS);
    if (Math.random() < 1 - Math.pow(1 - chance, seconds)) {
        ac.leak = risk.cause;
        needsSave = true;
    }
}

// Is the condenser working? Fan and a resting Auto don't use it.
function usesCondenser(key, ac) {
    const mode = runningMode(key, ac);
    return ac.on && mode !== "fan" && mode !== "rest" && canRun(key, ac);
}

// ── Skipped time (sleeping, /time add) ────────────────────────────────────────
let lastTime = null;

function checkSkippedTime() {
    const now = world.getAbsoluteTime();
    const skipped = lastTime === null ? 0 : now - lastTime;
    lastTime = now;
    if (skipped <= 1000) {
        return; // normal time, or it went backwards
    }
    for (const [key, ac] of Object.entries(acs)) {
        if (!ac.on || !getACBlock(key) || !canRun(key, ac)) {
            continue; // off, too far away or can't run: nothing wears out
        }
        wearFilter(key, ac, skipped / 20);
        if (usesCondenser(key, ac)) {
            wearCondenser(key, ac, skipped / 20);
        }
    }
}

world.afterEvents.worldLoad.subscribe(() => {
    system.runInterval(checkSkippedTime, 20);
    system.runInterval(() => {
        if (needsSave) {
            needsSave = false;
            saveACs();
        }
    }, 1200);
});

// ── Too hot or too cold to survive ────────────────────────────────────────────
// Nether: the condenser smokes, then explodes. The indoor AC catches fire and burns out.
// End:    the indoor AC freezes and breaks.
// Turning the AC off in time stops it.
const danger = new Map(); // AC key → seconds in danger

// 40 blocks also reaches players next to the condenser
function warnNearby(dimension, center, message) {
    for (const player of dimension.getPlayers({ location: center, maxDistance: 40 })) {
        player.sendMessage(message);
    }
}

// Removes the indoor AC and its saved settings
function destroyAC(block, key, sound) {
    danger.delete(key);
    delete acs[key];
    saveACs();
    block.setType("minecraft:air");
    block.dimension.playSound(sound, block.center());
}

// The linked condenser block, or undefined if there isn't one
function getCondenserBlock(ac) {
    if (!ac.condenser) {
        return undefined;
    }
    try {
        const [dimId, x, y, z] = ac.condenser.split("|");
        const block = world.getDimension(dimId).getBlock({ x: +x, y: +y, z: +z });
        return block?.typeId === CONDENSER_ID ? block : undefined;
    } catch (e) {
        return undefined;
    }
}

// ── Fire on wood ──────────────────────────────────────────────────────────────
// Overworld wood burns. Crimson and warped wood don't, same as in Minecraft.
const WOOD = /^minecraft:(stripped_)?(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo)_(planks|log|wood|block|mosaic|stairs|slab|double_slab|fence|fence_gate|leaves)$/;

function getNeighbors(block) {
    return [block.north(), block.south(), block.east(), block.west(), block.above(), block.below()]
        .filter(b => b !== undefined);
}

function touchesWood(block) {
    return getNeighbors(block).some(b => WOOD.test(b.typeId));
}

function canFireSpread() {
    return FIRE_SPREADS && world.gameRules.doFireTick;
}

// Lights one empty spot next to the AC that touches wood
function spreadFire(block) {
    if (!canFireSpread()) {
        return;
    }
    const spot = getNeighbors(block).find(b => b.isAir && touchesWood(b));
    if (spot) {
        spot.setType("minecraft:fire");
    }
}

function freeze(block, key, seconds) {
    const center = block.center();
    if (seconds === 1) {
        warnNearby(block.dimension, center, "§b[TempGUI] The AC is freezing and will break! Turn it off.");
    }
    block.dimension.spawnParticle("minecraft:snowflake_particle", center);
    if (seconds > DANGER_SECONDS) {
        destroyAC(block, key, "random.glass");
    }
}

function overheat(block, key, ac, seconds) {
    const dimension = block.dimension;
    const center = block.center();
    const condenser = getCondenserBlock(ac);

    // First 10 seconds: smoke
    if (seconds === 1) {
        warnNearby(dimension, center, condenser
            ? "§c[TempGUI] The condenser is overheating and will explode! Turn the AC off."
            : "§c[TempGUI] The AC is overheating and will catch fire! Turn it off.");
    }
    if (seconds <= DANGER_SECONDS) {
        dimension.spawnParticle("minecraft:campfire_smoke_particle", (condenser ?? block).center());
        return;
    }

    // Then the condenser explodes, and the indoor AC catches fire
    if (seconds === DANGER_SECONDS + 1) {
        if (condenser) {
            const spot = condenser.center();
            condenser.setType("minecraft:air");
            delete ac.condenser;
            saveACs();
            dimension.createExplosion(spot, 2, { breaksBlocks: false, causesFire: false });
        }
        warnNearby(dimension, center, "§c[TempGUI] The AC is on fire! Turn it off before it spreads.");
    }

    // Flames for 10 more seconds. After 5 of them, the fire spreads to wood.
    for (let i = -1; i <= 1; i++) {
        dimension.spawnParticle("minecraft:basic_flame_particle", {
            x: center.x + i * 0.3,
            y: center.y,
            z: center.z + i * 0.3
        });
    }
    dimension.playSound("fire.fire", center);
    if (seconds === DANGER_SECONDS + 6) {
        spreadFire(block);
    }
    if (seconds > DANGER_SECONDS * 2) {
        destroyAC(block, key, "random.fizz");
        if (canFireSpread() && touchesWood(block)) {
            block.setType("minecraft:fire"); // the burnt AC leaves fire on the wooden wall
        }
    }
}

// Returns true while the AC is in danger, so it doesn't blow air
function checkDanger(block, key, ac) {
    const c = getOutside(key).c;
    if (c < EXPLODE_C && c > FREEZE_C) {
        danger.delete(key);
        return false;
    }
    const seconds = (danger.get(key) ?? 0) + 1;
    danger.set(key, seconds);
    if (c >= EXPLODE_C) {
        overheat(block, key, ac, seconds);
    } else {
        freeze(block, key, seconds);
    }
    return true;
}

// ── AC display (mode icon on the mini-split) ──────────────────────────────────
function updateDisplay(key) {
    const ac = acs[key];
    const block = getACBlock(key);
    if (!ac || !block) {
        return;
    }
    const c = fromPalmer(ac.palmer);
    const useF = ac.unit === "F";
    const shown = useF ? Math.round(toFahrenheit(c)) : Math.floor(c);
    const mode = runningMode(key, ac);

    let look = block.permutation
        .withState(MODE_STATE, !ac.on ? "off" : mode === "rest" ? "fan" : mode);

    if (getType(ac).screen) {
        look = look
            .withState("tempgui:tens", Math.floor(shown / 10))
            .withState("tempgui:ones", shown % 10)
            .withState("tempgui:half", !useF && c % 1 !== 0);
    }
    block.setPermutation(look);
}

// ── Remote helpers ────────────────────────────────────────────────────────────
// The remote in the player's main hand, or undefined
function getHeldRemote(player) {
    const item = player.getComponent("minecraft:equippable").getEquipment(EquipmentSlot.Mainhand);
    return item?.typeId === REMOTE_ID ? item : undefined;
}

// The id of whatever the player is holding, or undefined
function getHeldId(player) {
    return player.getComponent("minecraft:equippable").getEquipment(EquipmentSlot.Mainhand)?.typeId;
}

// Takes one item from the player's inventory. Returns false if they don't have it.
// giveBack puts another item in its place, like the empty bucket.
function takeItem(player, itemId, giveBack) {
    const items = player.getComponent("minecraft:inventory").container;
    for (let slot = 0; slot < items.size; slot++) {
        const item = items.getItem(slot);
        if (item?.typeId !== itemId) {
            continue;
        }
        if (giveBack) {
            items.setItem(slot, new ItemStack(giveBack, 1));
        } else if (item.amount > 1) {
            item.amount -= 1;
            items.setItem(slot, item);
        } else {
            items.setItem(slot, undefined);
        }
        return true;
    }
    return false;
}

// Holding the button uses a block many times. This only lets one through per second.
const lastUse = new Map(); // player id → tick

function usedTooSoon(player) {
    const tick = system.currentTick;
    if (tick - (lastUse.get(player.id) ?? -20) < 20) {
        return true;
    }
    lastUse.set(player.id, tick);
    return false;
}

// Item changes only stick after you put the item back in the hand
function saveHeldRemote(player, item) {
    player.getComponent("minecraft:equippable").setEquipment(EquipmentSlot.Mainhand, item);
}

// ── Wrench ────────────────────────────────────────────────────────────────────
// Technicians see the exact number. Everyone else sees a word.
function filterText(player, ac) {
    const value = ac.filter ?? 100;
    if (isTechnician(player)) {
        return `${Math.ceil(value)}%`;
    }
    if (isDirty(ac)) {
        return "§cDirty";
    }
    return value < 30 ? "§eGetting dirty" : "§aClean";
}

function refrigerantText(player, ac) {
    const value = ac.refrigerant ?? 100;
    if (isTechnician(player)) {
        return `${Math.ceil(value)}%`;
    }
    if (value < REFRIGERANT_EMPTY) {
        return "§cEmpty";
    }
    return value < REFRIGERANT_LOW ? "§eLow" : "§aGood";
}

function canUseWrench(player) {
    if (WRENCH_FOR_EVERYONE || isTechnician(player)) {
        return true;
    }
    player.sendMessage("§c[TempGUI] You don't know how to use this wrench.");
    return false;
}

function checkACWithWrench(player, key) {
    const ac = acs[key];
    if (!ac) {
        player.sendMessage("§e[TempGUI] Pair a remote with this AC first.");
        return;
    }
    const problem = PROBLEM_TEXT[getProblem(key, ac)];
    player.sendMessage("§b[TempGUI] AC check");
    player.sendMessage(`§7Filter: §f${filterText(player, ac)}`);
    player.sendMessage(`§7Mode: §f${ac.on ? MODE_NAME[ac.mode] : "Off"}`);
    const needed = getNeededBtu(key);
    player.sendMessage(`§7BTU: §f${formatBtu(getBtu(ac))}`);
    player.sendMessage(`§7Room needs: §f${needed ? `${formatBtu(needed)} BTU` : "Turn the AC on and wait in the room"}`);
    player.sendMessage(`§7Condenser: ${ac.condenser ? "§aLinked" : "§cNot linked"}`);
    player.sendMessage(`§7Problem: ${problem || "§aNone"}`);
}

const leakSeen = new Map(); // player id → the leaking condenser they just checked

function checkCondenserWithWrench(player, condenserKey) {
    const acKey = Object.keys(acs).find(k => acs[k].condenser === condenserKey);
    const ac = acs[acKey];
    if (!ac) {
        player.sendMessage("§e[TempGUI] This condenser isn't linked to an AC.");
        return;
    }

    // Second use on the same leaking condenser: fix it
    if (ac.leak && leakSeen.get(player.id) === condenserKey) {
        if (!takeItem(player, "minecraft:copper_ingot")) {
            player.sendMessage("§c[TempGUI] You need 1 copper ingot to fix the leak.");
            return;
        }
        ac.leak = false;
        leakSeen.delete(player.id);
        saveACs();
        player.sendMessage("§a[TempGUI] Leak fixed. Check if it needs a refrigerant bucket.");
        return;
    }

    const c = getOutside(acKey).c;
    player.sendMessage("§b[TempGUI] Condenser check");
    player.sendMessage(`§7Refrigerant: §f${refrigerantText(player, ac)}`);
    player.sendMessage(`§7Leak: ${ac.leak ? "§cYes" : "§aNo"}`);
    player.sendMessage(`§7Outside: §f${Math.round(c)} °C / ${Math.round(toFahrenheit(c))} °F`);
    const closed = player.dimension.id === "minecraft:nether" || condenserStatus(ac) === "blocked";
    player.sendMessage(`§7Sky: ${closed ? "§cBlocked" : "§aOpen"}`);
    if (ac.leak) {
        player.sendMessage(`§7Cause: §f${LEAK_CAUSE[ac.leak] ?? LEAK_CAUSE.age}`);
        leakSeen.set(player.id, condenserKey);
        player.sendMessage("§e[TempGUI] Use the wrench again to fix the leak (1 copper ingot).");
    }
}

// ── Refrigerant bucket ────────────────────────────────────────────────────────
function fillCondenser(player, condenserKey) {
    if (!isTechnician(player)) {
        player.sendMessage("§c[TempGUI] You don't know how to use this bucket.");
        return;
    }
    const ac = Object.values(acs).find(a => a.condenser === condenserKey);
    if (!ac) {
        player.sendMessage("§e[TempGUI] Link this condenser to an AC first.");
        return;
    }
    if (ac.leak) {
        player.sendMessage("§c[TempGUI] It's leaking. Fix it with a wrench first.");
        return;
    }
    if ((ac.refrigerant ?? 100) > 95) {
        player.sendMessage("§7[TempGUI] The condenser is already full.");
        return;
    }
    ac.refrigerant = 100;
    saveACs();
    player.getComponent("minecraft:equippable")
        .setEquipment(EquipmentSlot.Mainhand, new ItemStack("minecraft:bucket", 1));
    player.sendMessage("§a[TempGUI] Condenser filled with refrigerant.");
}

// ── Remote screen ─────────────────────────────────────────────────────────────
function openRemote(player) {
    const remote = getHeldRemote(player);
    if (!remote) {
        return;
    }
    const key = remote.getDynamicProperty(REMOTE_AC_PROP);
    if (typeof key !== "string") {
        player.sendMessage("§e[TempGUI] Use the remote on an AC to pair it.");
        return;
    }
    const ac = acs[key];
    if (!ac || !getACBlock(key)) {
        player.sendMessage("§c[TempGUI] The paired AC is gone or too far away. Pair the remote again.");
        return;
    }

    let unit = remote.getDynamicProperty(REMOTE_UNIT_PROP) ?? "C";
    if (unit === "P" && !isTechnician(player)) {
        unit = "C";
    }

    // Text on the screen. Changing one of these updates the open screen right away.
    const statusText = new ObservableString("");
    const setText = new ObservableString("");
    const warnText = new ObservableString("");
    const warnShown = new ObservableBoolean(false);
    const modeText = new ObservableString("");
    const fanText = new ObservableString("");
    const swingVText = new ObservableString("");
    const swingHText = new ObservableString("");
    const cleanText = new ObservableString("");
    const cleanShown = new ObservableBoolean(false);
    const btuText = new ObservableString("");
    const btuShown = new ObservableBoolean(false);
    const unitPick = new ObservableNumber(UNITS.indexOf(unit), { clientWritable: true });
    const unitList = [
        { label: "°C (Celsius)", value: 0 },
        { label: "°F (Fahrenheit)", value: 1 }
    ];
    if (isTechnician(player)) {
        unitList.push({ label: "°P (Palmer)", value: 2 });
    }
    const powerText = new ObservableString("");

    function refresh() {
        const filter = ac.filter ?? 100;
        let warning = PROBLEM_TEXT[getProblem(key, ac)];
        if (warning === "" && isDirty(ac)) {
            warning = "§eThe filter is dirty: clean it";
        }
        if (warning === "" && ac.on && ac.mode !== "fan" && getRoomFit(key, ac) < 1) {
            warning = "§eThis room is too big for this AC";
        }

        let doing = "";
        if (ac.mode === "auto" && acAuto.has(key)) {
            let now = acAuto.get(key);
            if (now !== "rest" && getPower(key) <= 0.2) {
                now = "hold";          
            }
            doing = ` (${AUTO_NAME[now]})`;
        }
        statusText.setData(ac.on ? `Status: ${MODE_NAME[ac.mode]}${doing}` : "Status: OFF");
        setText.setData(`Set: ${formatSetpoint(ac.palmer, unit)}`);
        warnText.setData(warning);
        warnShown.setData(warning !== "");
        modeText.setData(`Mode: ${MODE_NAME[ac.mode]}`);
        fanText.setData(`Fan: ${FAN_NAME[ac.fan ?? "auto"]}`);
        swingVText.setData(`Up/Down: ${ac.swingV ? "Swing" : "Fixed"}`);
        swingHText.setData(`Left/Right: ${ac.swingH ? "Swing" : "Fixed"}`);
        cleanText.setData(isTechnician(player) ? `Clean filter (${Math.ceil(filter)}%)` : "Clean filter");
        cleanShown.setData(isTechnician(player) || filter < 30);
        btuText.setData(`BTU: ${formatBtu(getBtu(ac))}`);
        btuShown.setData(isTechnician(player));
        powerText.setData(ac.on ? "POWER: ON" : "POWER: OFF");
    }

    // Wraps a button: do the action, save it, then update the AC and this screen
    function press(action) {
        return () => {
            if (acs[key] !== ac) {          // the AC was broken while the screen was open
                form.close();
                return;
            }
            action();
            ac.unit = unit;
            saveACs();
            updateDisplay(key);
            refresh();
        };
    }

    let typeTemp = false;                   // true = open "Enter temperature" after closing
    let typeBtu = false;                    // true = open "Enter BTU" after closing
    refresh();
    const form = new CustomForm(player, "AC Remote")
        .closeButton()
        .label(statusText)
        .label(setText)
        .label(warnText, { visible: warnShown })
        .button("▲ Up", press(() => { ac.palmer = stepSetpoint(ac.palmer, unit, +1); }))
        .button("▼ Down", press(() => { ac.palmer = stepSetpoint(ac.palmer, unit, -1); }))
        .button("Enter temperature", () => {
            typeTemp = true;
            form.close();
        })
        .button(modeText, press(() => {
            const modes = getType(ac).modes;
            ac.mode = modes[(modes.indexOf(ac.mode) + 1) % modes.length];
            acAuto.delete(key);
        }))
        .button(fanText, press(() => {
            ac.fan = FANS[(FANS.indexOf(ac.fan ?? "auto") + 1) % FANS.length];
        }))
        .button(swingVText, press(() => {
            ac.swingV = !ac.swingV;
        }))
        .button(swingHText, press(() => {
            ac.swingH = !ac.swingH;
        }))
        .button(cleanText, press(() => {
            if ((ac.filter ?? 100) > 95) {
                player.sendMessage("§7[TempGUI] The filter is already clean.");
            } else if (takeItem(player, "minecraft:water_bucket", "minecraft:bucket")) {
                ac.filter = 100;
                player.sendMessage("§a[TempGUI] The filter is clean.");
            } else {
                player.sendMessage("§c[TempGUI] You need a water bucket to wash the filter.");
            }
        }), { visible: cleanShown })
        .button(btuText, () => {
            typeBtu = true;
            form.close();
        }, { visible: btuShown })
        .dropdown("Unit", unitPick, unitList)
        .button(powerText, press(() => {
            ac.on = !ac.on;
            player.playSound("tempgui.ac_beep");
        }));
    
    unitPick.subscribe(picked => {
        press(() => {
            unit = UNITS[picked];
            const held = getHeldRemote(player);
            if (held) {
                held.setDynamicProperty(REMOTE_UNIT_PROP, unit);
                saveHeldRemote(player, held);
            }
        })();
    });
    const live = system.runInterval(() => {
        if (!player.isValid || acs[key] !== ac) {
            system.clearRun(live);
            return;
        }
        refresh();
    }, 20);

    form.show().then(() => {
        system.clearRun(live);
        if (typeTemp) {
            system.run(() => openEnterTemp(player, key, unit)); // wait a tick between screens
        }
        if (typeBtu) {
            system.run(() => openEnterBtu(player, key));
        }
    }).catch(e => {
        system.clearRun(live);
        console.warn(`[TempGUI] Remote error: ${e}`);
    });
}

// "Enter temperature" — type an exact setpoint
function openEnterTemp(player, key, unit) {
    const ac = acs[key];
    if (!ac) {
        return;
    }
    const form = new ModalFormData()
        .title("Enter Temperature")
        .textField(`Temperature (${rangeText(unit)})`, "e.g. 22", { defaultValue: "" });

    form.show(player).then(res => {
        if (!res.canceled && res.formValues) {
            const p = parseSetpoint(res.formValues[0], unit);
            if (p === null) {
                player.sendMessage(`§c[TempGUI] Enter a number from ${rangeText(unit)}.`);
            } else {
                ac.palmer = p;
                ac.unit = unit;
                updateDisplay(key);
            }
            saveACs();
        }
        system.run(() => openRemote(player));
    }).catch(e => console.warn(`[TempGUI] Remote error: ${e}`));
}

// "Enter BTU" — technicians only
function openEnterBtu(player, key) {
    const ac = acs[key];
    if (!ac || !isTechnician(player)) {
        return;
    }
    const range = `${formatBtu(MIN_BTU)} to ${formatBtu(MAX_BTU)}`;
    const form = new ModalFormData()
        .title("Enter BTU")
        .textField(`BTU (${range})`, "e.g. 9000", { defaultValue: String(getBtu(ac)) });

    form.show(player).then(res => {
        if (!res.canceled && res.formValues) {
            const btu = parseBtu(res.formValues[0]);
            if (btu === null) {
                player.sendMessage(`§c[TempGUI] Enter a BTU from ${range}.`);
            } else {
                ac.btu = btu;
                saveACs();
                player.sendMessage(`§a[TempGUI] This AC is now ${formatBtu(btu)} BTU.`);
            }
        }
        system.run(() => openRemote(player));
    }).catch(e => console.warn(`[TempGUI] Remote error: ${e}`));
}

// ── Auto mode ─────────────────────────────────────────────
const acAuto = new Map(); // AC key → "cool", "heat" or "rest"
const AUTO_NAME = { cool: "Cooling", heat: "Heating", rest: "Resting" , hold: "Holding"};

function pickAuto(key, ac, naturalC) {
    if (ac.mode !== "auto") {
        return;
    }
    const setC = fromPalmer(ac.palmer);
    let pick = "rest";
    if (naturalC > setC + 0.5) {
        pick = "cool";
    }
    if (naturalC < setC - 0.5) {
        pick = "heat";
    }
    if (acAuto.get(key) !== pick) {
        acAuto.set(key, pick);
        updateDisplay(key);
    }
}

// What the AC is really doing right now
function runningMode(key, ac) {
    return ac.mode === "auto" ? acAuto.get(key) ?? "rest" : ac.mode;
}

// ── Inverter ──────────────────────────────────────────────
const acPower = new Map(); // AC key → 0.2 (almost resting) to 1 (full power)

function updatePower(key, ac, roomC) {
    const setC = fromPalmer(ac.palmer);
    const mode = runningMode(key, ac);
    let gap = 4; // Fan and Dry: full power
    if (mode === "cool") {
        gap = roomC - setC;
    }
    if (mode === "heat") {
        gap = setC - roomC;
    }
    if (mode === "rest") {
        gap = 0;
    }
    acPower.set(key, Math.max(0.2, Math.min(1, gap / 4)));
}

function getPower(key) {
    return acPower.get(key) ?? 1;
}

// The fan setting wins over the inverter
function getFanPower(key, ac) {
    const power = FAN_POWER[ac.fan] ?? getPower(key);
    return isDirty(ac) ? power * 0.5 : power; // less air through a dirty filter
}

// ── Swing ─────────────────────────────────────────────────
// Which way the air points this second
function getAirDirection(front, ac) {
    const seconds = system.currentTick / 20;
    let down = -0.6;
    let side = 0;
    if (ac?.swingV) {
        down = -0.6 + 0.5 * Math.sin(seconds / 8 * Math.PI * 2);
    }
    if (ac?.swingH) {
        side = 0.7 * Math.sin(seconds / 10 * Math.PI * 2);
    }
    return {
        x: front.x + front.z * side,
        y: down,
        z: front.z + front.x * side
    };
}

// ── Air particles ─────────────────────────────────────────────────────────────
function blowAir(block, mode, power, ac) {
    const facing = block.permutation.getState("minecraft:block_face")
        ?? block.permutation.getState("minecraft:cardinal_direction");
    const front = FRONT[facing];
    if (!front) {
        return;
    }
    const vars = new MolangVariableMap();
    vars.setVector3("variable.dir", getAirDirection(front, ac));
    vars.setColorRGB("variable.color", AIR_COLOR[mode]);

    const c = block.center();
    const side = Math.round(power * 2); // 0, 1 or 2 streaks on each side
    for (let i = -side; i <= side; i++) {
        block.dimension.spawnParticle(AIR_PARTICLE, {
            x: c.x + front.x * 0.1 + front.z * i * 0.35,
            y: c.y - 0.15,
            z: c.z + front.z * 0.1 + front.x * i * 0.35
        }, vars);
    }
}

// ── AC block component ────────────────────────────────────────────────────────
const ACComponent = {
    onPlace(e) {
        if (e.previousBlock?.type?.id === e.block.type.id) {
            return;
        }
        const key = keyOf(e.dimension.id, e.block.location);
        acs[key] = newAC(e.block.typeId);
        saveACs();
        updateDisplay(key);
    },

    onPlayerBreak(e) {
        delete acs[keyOf(e.dimension.id, e.block.location)];
        saveACs();
    },

    onPlayerInteract(e) {
        const player = e.player;
        if (!player) {
            return;
        }
        const key = keyOf(e.dimension.id, e.block.location);
        if (getHeldId(player) === WRENCH_ID) {
            if (!usedTooSoon(player) && canUseWrench(player)) {
                checkACWithWrench(player, key);
            }
            return;
        }
        const remote = getHeldRemote(player);
        if (remote) {
            if (!acs[key]) {
                acs[key] = newAC(e.block.typeId);
                saveACs();
                updateDisplay(key);
            }
            remote.setDynamicProperty(REMOTE_AC_PROP, key);
            saveHeldRemote(player, remote);
            player.sendMessage(acs[key].condenser
                ? "§b[TempGUI] Remote paired with this AC."
                : "§b[TempGUI] Remote paired. Now use it on a condenser to link them.");
        } else {
            player.sendMessage("§7[TempGUI] Use an AC remote to control this unit.");
        }
    },

    onTick(e) {
        const key = keyOf(e.dimension.id, e.block.location);
        const ac = acs[key];
        updateRoom(key, ac);
        if (!ac?.on) {
            danger.delete(key);
            return;
        }
        try {
            if (checkDanger(e.block, key, ac) || !canRun(key, ac)) {
                return;
            }
            wearFilter(key, ac, 1);
            const power = getFanPower(key, ac);
            const mode = runningMode(key, ac);
            blowAir(e.block, mode, power, ac);
            const second = Math.floor(system.currentTick / 20);
            if (second % HUM_SECONDS === 0) {
                e.dimension.playSound(HUM_SOUND[mode], e.block.center(), {
                    volume: HUM_VOLUME * (0.3 + 0.7 * power)
                });
            }
        } catch (err) {
            // chunk unloaded: skip this second
        }
    },
};

// ── Condenser block component ─────────────────────────────────────────────────
const CondenserComponent = {
    onPlayerInteract(e) {
        const player = e.player;
        if (!player) {
            return;
        }
        const heldId = getHeldId(player);
        if (heldId === WRENCH_ID || heldId === REFRIGERANT_ID) {
            const condenserKey = keyOf(e.dimension.id, e.block.location);
            if (usedTooSoon(player)) {
                return;
            }
            if (heldId === REFRIGERANT_ID) {
                fillCondenser(player, condenserKey);
            } else if (canUseWrench(player)) {
                checkCondenserWithWrench(player, condenserKey);
            }
            return;
        }
        const remote = getHeldRemote(player);
        if (!remote) {
            player.sendMessage("§7[TempGUI] Use a paired AC remote to link this condenser.");
            return;
        }
        const acKey = remote.getDynamicProperty(REMOTE_AC_PROP);
        const ac = acs[acKey];
        if (!ac) {
            player.sendMessage("§e[TempGUI] Use the remote on an AC first, then on this condenser.");
            return;
        }

        const key = keyOf(e.dimension.id, e.block.location);
        const usedBy = Object.keys(acs).find(k => acs[k].condenser === key);
        if (usedBy && usedBy !== acKey) {
            player.sendMessage("§c[TempGUI] This condenser already runs another AC.");
            return;
        }

        const [dimId, x, y, z] = acKey.split("|");
        const p = e.block.location;
        const dist = Math.hypot(p.x - x, p.y - y, p.z - z);
        if (dimId !== e.dimension.id || dist > LINE_LENGTH) {
            player.sendMessage(`§c[TempGUI] Too far from the AC. The limit is ${LINE_LENGTH} blocks.`);
            return;
        }

        ac.condenser = key;
        saveACs();
        player.sendMessage(condenserStatus(ac) === "blocked"
            ? "§e[TempGUI] Condenser linked, but it needs open sky above it."
            : "§b[TempGUI] Condenser linked to your AC.");
    },

    onPlayerBreak(e) {
        const key = keyOf(e.dimension.id, e.block.location);
        for (const ac of Object.values(acs)) {
            if (ac.condenser === key) {
                delete ac.condenser;
            }
        }
        saveACs();
    },

    onTick(e) {
        const key = keyOf(e.dimension.id, e.block.location);
        const acKey = Object.keys(acs).find(k => acs[k].condenser === key);
        const ac = acs[acKey];
        const mode = ac ? runningMode(acKey, ac) : "rest";
        const running = !!ac && usesCondenser(acKey, ac);
        try {
            if (e.block.permutation.getState(RUNNING_STATE) !== running) {
                e.block.setPermutation(e.block.permutation.withState(RUNNING_STATE, running));
            }
            if (!running) {
                return;
            }
            wearCondenser(acKey, ac, 1);
            const power = getPower(acKey);
            blowAir(e.block, mode === "heat" ? "cool" : "heat", power);
            const second = Math.floor(system.currentTick / 20);
            if (second % HUM_SECONDS === 0) {
                e.dimension.playSound(CONDENSER_SOUND, e.block.center(), {
                    volume: CONDENSER_VOLUME * (0.3 + 0.7 * power)
                });
            }
        } catch (err) {
            // chunk unloaded: skip this second
        }
    }
};

// ── Remote item component ─────────────────────────────────────────────────────
const RemoteComponent = {
    onUse(e) {
        const player = e.source;
        system.run(() => openRemote(player));
    },
};

system.beforeEvents.startup.subscribe(({ blockComponentRegistry, itemComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(AC_ID, ACComponent);
    blockComponentRegistry.registerCustomComponent(CONDENSER_ID, CondenserComponent);
    itemComponentRegistry.registerCustomComponent(REMOTE_ID, RemoteComponent);
});

// ── Walls ─────────────────────────────────────────────────────────────────────
// Air gets past fences, carpets and torches. Full blocks, slabs, stairs, stone walls,
// glass, and closed doors and trapdoors stop it.
const SEALED = /(glass|glass_pane|_wall|leaves|leaves_flowered|slab|stairs)$/;

function letsAirThrough(block) {
    if (!block) {
        return false;                       // not loaded
    }
    if (block.isAir || block.isLiquid) {
        return true;
    }
    if (/door$/.test(block.typeId)) {
        return block.permutation.getState("open_bit") === true;
    }
    if (SEALED.test(block.typeId)) {
        return false;
    }
    return !block.isLiquidBlocking(LiquidType.Water) || block.canContainLiquid(LiquidType.Water);
}

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const MAX_AIR_BLOCKS = 1500;                // stop searching here so it doesn't lag
const MAX_ROOM_BLOCKS = 2500;               // the same, for counting the floor

// Can air get from the player to the AC? Tries the blocks closest to the AC first.
function findAirPath(dimension, head, ac) {
    const seen = new Set();
    const open = [];                        // open[distance] = blocks to try next
    function add(x, y, z) {
        const id = `${x}|${y}|${z}`;
        const dist = Math.abs(x - ac.x) + Math.abs(y - ac.y) + Math.abs(z - ac.z);
        if (seen.has(id) || Math.hypot(x - ac.x, y - ac.y, z - ac.z) > AC_RADIUS + 2) {
            return;
        }
        seen.add(id);
        (open[dist] ??= []).push({ x, y, z, dist });
    }
    add(Math.floor(head.x), Math.floor(head.y), Math.floor(head.z));

    for (let tries = 0; tries < MAX_AIR_BLOCKS; tries++) {
        const spot = open.find(list => list?.length > 0)?.pop();
        if (!spot) {
            return false;                   // every way is blocked
        }
        if (tries > 0 && !letsAirThrough(dimension.getBlock(spot))) {
            continue;
        }
        if (spot.dist <= 1) {
            return true;                    // next to the AC
        }
        for (const [dx, dy, dz] of SIDES) {
            add(spot.x + dx, spot.y + dy, spot.z + dz);
        }
    }
    return false;
}

// Counts the floor blocks in the AC's room: starts at the AC and spreads until it hits walls.
// Spots under the open sky are outdoors, so an open door or window doesn't count the street.
function countFloor(dimension, ac) {
    const roofs = new Map();                // "x|z" → height of the highest block there
    function hasRoof(spot) {
        const id = `${spot.x}|${spot.z}`;
        if (!roofs.has(id)) {
            roofs.set(id, dimension.getTopmostBlock({ x: spot.x, z: spot.z })?.location.y ?? -Infinity);
        }
        return roofs.get(id) > spot.y;
    }
    const seen = new Set([`${ac.x}|${ac.y}|${ac.z}`]);
    const floor = new Set();
    const next = [ac];
    while (next.length > 0 && seen.size < MAX_ROOM_BLOCKS) {
        const spot = next.pop();
        floor.add(`${spot.x}|${spot.z}`);
        for (const [dx, dy, dz] of SIDES) {
            const near = { x: spot.x + dx, y: spot.y + dy, z: spot.z + dz };
            const id = `${near.x}|${near.y}|${near.z}`;
            if (seen.has(id) || Math.hypot(near.x - ac.x, near.y - ac.y, near.z - ac.z) > AC_RADIUS + 2) {
                continue;
            }
            seen.add(id);
            if (hasRoof(near) && letsAirThrough(dimension.getBlock(near))) {
                next.push(near);
            }
        }
    }
    return floor.size;
}

// Measures the room again every 30 seconds
function measureRoom(dimension, key, ac) {
    const last = roomSizes.get(key);
    if (last && system.currentTick - last.tick < 600) {
        return;
    }
    let floor = 0;                          // 0 = unknown, so it runs at normal speed
    try {
        floor = countFloor(dimension, ac);
    } catch (e) {
        console.warn(`[TempGUI] Room size error: ${e}`);
    }
    roomSizes.set(key, { tick: system.currentTick, floor });
}

const airPaths = new Map();                 // "player id|AC key" → { tick, found }

// Checks again every 3 seconds, so opening or closing a door works quickly
function airReaches(player, key, ac) {
    if (!WALLS_BLOCK_AC) {
        return true;
    }
    const id = `${player.id}|${key}`;
    const last = airPaths.get(id);
    if (last && system.currentTick - last.tick < 60) {
        return last.found;
    }
    let found = true;                       // if the check fails, cool anyway
    try {
        found = findAirPath(player.dimension, player.getHeadLocation(), ac);
    } catch (e) {
        console.warn(`[TempGUI] Wall check error: ${e}`);
    }
    airPaths.set(id, { tick: system.currentTick, found });
    return found;
}

// ── Used by tempCalculator.js ─────────────────────────────────────────────────
const roomTemps = new Map();
const lastRoom = new Map();

// Keeps a number between a and b
function between(value, a, b) {
    return Math.max(Math.min(a, b), Math.min(Math.max(a, b), value));
}

// Remembers the room's temperature, and saves it with the AC
function setRoom(key, ac, c, naturalC) {
    roomTemps.set(key, { c, naturalC, tick: system.currentTick });
    if (c === null) {
        return;
    }
    const room = { c: Math.round(c * 10) / 10, naturalC: Math.round(naturalC * 10) / 10 };
    if (ac.room?.c !== room.c || ac.room?.naturalC !== room.naturalC) {
        ac.room = room;
        needsSave = true;
    }
}

// Runs every second, so the room keeps changing with the AC on or off
function updateRoom(key, ac) {
    if (!ac) {
        return;
    }
    const humid = roomHumidity.get(key);
    if (humid) {
        setHumidity(key, ac, getHumidityNow(key, ac, humid.naturalH), humid.naturalH);
    }
    const room = roomTemps.get(key);
    let c = null;
    let naturalC = null;
    if (room && room.c !== null) {
        naturalC = room.naturalC;
        c = getRoomTemp(key, ac, naturalC);
    } else if (ac.on && canRun(key, ac)) {
        return;
    }
    setRoom(key, ac, c, naturalC);
}

// How warm the room is right now, even if nobody was in it
function getRoomTemp(key, ac, naturalC) {
    const setC = fromPalmer(ac.palmer);
    const mode = runningMode(key, ac);
    const running = ac.on && canRun(key, ac);
    let goal = naturalC;
    if (running && ((mode === "cool" && naturalC > setC) || (mode === "heat" && naturalC < setC))) {
        goal = setC;
    }

    const room = roomTemps.get(key);
    if (!room) {
        return goal;
    }

    const start = room.c ?? naturalC;
    const seconds = (system.currentTick - room.tick) / 20;
    const rate = running ? getRate(key, ac) : 1;
    const left = Math.pow(1 - 0.025 * rate, seconds);
    if (!running && room.c !== null) {
        return between(naturalC + (room.c - room.naturalC) * left, room.c, naturalC);
    }
    return goal + (start - goal) * left;
}

// Returns the room's temperature if the player just walked in
function enterRoom(player, key, ac, roomC, naturalC) {
    const last = lastRoom.get(player.id);
    let snapC;
    if (last !== undefined && last !== key) {
        snapC = getRoomTemp(key, ac, naturalC);
    }
    lastRoom.set(player.id, key);
    setRoom(key, ac, snapC ?? roomC, naturalC);
    return snapC;
}

// Returns the new temperature if the player just walked out
function leaveRoom(player, indoors, naturalC) {
    const last = lastRoom.get(player.id);
    if (last && indoors && !acs[last]) {
        return null;
    }
    lastRoom.set(player.id, last && indoors ? "far" : null);
    if (!last) {
        return null;
    }

    const [, x, y, z] = last.split("|");
    const p = player.location;
    const dist = Math.hypot(p.x - x , p.y - y, p.z - z);
    if (indoors && dist > AC_RADIUS) {
        return null;
    }
    return { mode: null, rate: 1, snapC: naturalC };
}

// ── Room humidity ─────────────────────────────────────────────────────────────
const DRY_HUMIDITY = 30;        // what Dry aims for
const roomHumidity = new Map(); // AC key → { h, naturalH, tick }

// Remembers the room's humidity, and saves it with the AC
function setHumidity(key, ac, h, naturalH) {
    roomHumidity.set(key, { h, naturalH, tick: system.currentTick });
    const humid = { h: Math.round(h), naturalH: Math.round(naturalH) };
    if (ac.humid?.h !== humid.h || ac.humid?.naturalH !== humid.naturalH) {
        ac.humid = humid;
        needsSave = true;
    }
}

// How humid the room is right now, even if nobody was in it
function getHumidityNow(key, ac, naturalH) {
    const humid = roomHumidity.get(key);
    if (!humid) {
        return naturalH;
    }
    const seconds = (system.currentTick - humid.tick) / 20;
    const left = Math.pow(1 - HUMIDITY_LERP_RATE, seconds);
    if (ac.on && ac.mode === "dry" && canRun(key, ac)) {
        const goal = Math.min(naturalH, DRY_HUMIDITY);
        return goal + (humid.h - goal) * left;
    }
    return between(naturalH + (humid.h - humid.naturalH) * left, humid.h, naturalH);
}

// Used by main.js. snap = the player just walked in or out.
export function getRoomHumidity(player, h, naturalH, snap) {
    const key = lastRoom.get(player.id);
    const ac = acs[key];
    if (snap) {
        h = ac ? getHumidityNow(key, ac, naturalH) : naturalH;
    }
    if (ac) {
        setHumidity(key, ac, h, naturalH);
    }
    return h;
}

// Returns { setC, strength, rate, mode } for the nearest running AC in range, or null.
export function getACInfluence(player, indoors, roomC, naturalC, outsideC, biomeKey) {
    // Remember the outside temperature here for the ACs nearby
    outside.set(player.id, {
        dimId: player.dimension.id,
        x: player.location.x,
        z: player.location.z,
        c: outsideC,
        biomeKey,
        tick: system.currentTick
    });

    if (AC_INDOORS_ONLY && !indoors) {
        return leaveRoom(player, indoors, naturalC);
    }

    const dimension = player.dimension;
    const p = player.location;
    let best = null;
    let bestKey = null;
    let bestDist = Infinity;
    let bestRuns = false;

    for (const [key, ac] of Object.entries(acs)) {
        const [dimId, xs, ys, zs] = key.split("|");
        if (dimId !== dimension.id) {
            continue;
        }
        
        const x = +xs, y = +ys, z = +zs;
        const dist = Math.hypot(p.x - (x + 0.5), p.y - y, p.z - (z + 0.5));
        if (dist > AC_RADIUS)  {
            continue;
        }
        
        let block;
        try {
            block = dimension.getBlock({ x, y, z });
        } catch (e) {
            continue;
        }
        if (!block) {
            continue;
        }
        if (!AC_TYPES[block.typeId]) {
            delete acs[key];
            saveACs();
            continue;
        }
        const runs = ac.on && canRun(key, ac);
        const better = runs === bestRuns ? dist < bestDist : runs;
        if (!better || !airReaches(player, key, { x, y, z })) {
            continue;
        }
        bestRuns = runs;
        best = ac;
        bestKey = key;
        bestDist = dist;
    }

    if (!best) {
        return leaveRoom(player, indoors, naturalC);
    }
    if (!bestRuns) {
        const snapC = enterRoom(player, bestKey, best, roomC, naturalC);
        return { mode: null, rate: 1, snapC };
    }
    const [, x, y, z] = bestKey.split("|");
    measureRoom(dimension, bestKey, { x: +x, y: +y, z: +z });
    pickAuto(bestKey, best, naturalC);
    const snapC = enterRoom(player, bestKey, best, roomC, naturalC);
    updatePower(bestKey, best, snapC ?? roomC);
    return {
        setC: fromPalmer(best.palmer),
        strength: AC_STRENGTH,
        rate: getRate(bestKey, best),
        mode: runningMode(bestKey, best),
        snapC
    };
}
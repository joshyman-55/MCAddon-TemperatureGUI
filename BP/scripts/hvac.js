// ── hvac.js ───────────────────────────────────────────────────────────────────
// 26.6 — Mini-split air conditioner (tempgui:ac) and its remote (tempgui:ac_remote).
//   AC block:  saved list of ACs, mode and temperature on the display, air and hum.
//   Condenser: outdoor unit (tempgui:condenser). One per AC, needs open sky.
//   Remote:    use it on an AC to pair; use it in the air to open the remote screen
//              (▲ ▼, enter a number, mode, °C/°F, power).
// Imported by: main.js (registers the components), tempCalculator.js (getACInfluence)
// ─────────────────────────────────────────────────────────────────────────────

import { world, system, EquipmentSlot, MolangVariableMap } from "@minecraft/server";
import { CustomForm, ModalFormData, ObservableString, ObservableBoolean } from "@minecraft/server-ui";
import {
    fromPalmer, toFahrenheit, isTechnician, DEFAULT_P,
    nextUnit, formatSetpoint, stepSetpoint, parseSetpoint, rangeText
} from "./units.js";

const AC_ID = "tempgui:ac";
const REMOTE_ID = "tempgui:ac_remote";

// Condenser (outdoor unit)
const CONDENSER_ID = "tempgui:condenser";
const RUNNING_STATE = "tempgui:running";  // block state in condenser.json
const LINE_LENGTH = 32;                   // max blocks between AC and condenser
const CONDENSER_SOUND = "tempgui.condenser";
const CONDENSER_VOLUME = 0.8;
const CONDENSER_TEXT = {                  // extra line on the remote screen
    ok: "",
    none: "§cNo condenser: only Fan works",
    blocked: "§cCondenser needs open sky"
};
const SAVE_KEY = "tempgui:acs";
const MODE_STATE = "tempgui:mode";              // block state in ac.json
const MODES = ["auto", "cool", "heat", "fan", "dry"];   // Mode button order
const MODE_NAME = { auto: "Auto", cool: "Cool", heat: "Heat", fan: "Fan", dry: "Dry" };

// Fan speed (Auto lets the inverter decide)
const FANS = ["auto", "low", "medium", "high"];
const FAN_NAME = { auto: "Auto", low: "Low", medium: "Medium", high: "High" };
const FAN_POWER = { low: 0.2, medium: 0.6, high: 1 };  // air and hum
const FAN_RATE = { low: 0.7, medium: 1, high: 1.4 };   // how fast the room changes

// Saved on the remote item itself
const REMOTE_AC_PROP = "tempgui:ac";    // which AC it's paired with (the AC's key)
const REMOTE_UNIT_PROP = "tempgui:unit"; // "C", "F" or "P"

const AC_RADIUS = 8;          // blocks from the AC
const AC_STRENGTH = 1;      // 0–1, how far toward the setpoint
const AC_INDOORS_ONLY = true; // decide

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
// { "dimension|x|y|z": { on: true, palmer: 44, mode: "cool" } }
let acs = {};

function keyOf(dimensionId, loc) {
    return `${dimensionId}|${loc.x}|${loc.y}|${loc.z}`;
}

function loadACs() {
    try {
        acs = JSON.parse(world.getDynamicProperty(SAVE_KEY) ?? "{}");
    } catch (e) {
        acs = {};
    }
    for (const ac of Object.values(acs)) {
        if (!MODES.includes(ac.mode)) {
            ac.mode = "cool"; // default if the mode is missing or invalid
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
        return block?.typeId === AC_ID ? block : undefined;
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
        const top = dimension.getTopmostBlock({ x: +x, z: +z });
        return top && top.location.y > +y ? "blocked" : "ok";
    } catch (e) {
        return "none";
    }
}

// Fan mode only needs the indoor unit; everything else needs the condenser
function canRun(ac) {
    return ac.mode === "fan" || condenserStatus(ac) === "ok";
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

    block.setPermutation(block.permutation
        .withState(MODE_STATE, !ac.on ? "off" : mode === "rest" ? "fan" : mode)
        .withState("tempgui:tens", Math.floor(shown / 10))
        .withState("tempgui:ones", shown % 10)
        .withState("tempgui:half", !useF && c % 1 !== 0));
}

// ── Remote helpers ────────────────────────────────────────────────────────────
// The remote in the player's main hand, or undefined
function getHeldRemote(player) {
    const item = player.getComponent("minecraft:equippable").getEquipment(EquipmentSlot.Mainhand);
    return item?.typeId === REMOTE_ID ? item : undefined;
}

// Item changes only stick after you put the item back in the hand
function saveHeldRemote(player, item) {
    player.getComponent("minecraft:equippable").setEquipment(EquipmentSlot.Mainhand, item);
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
    const unitText = new ObservableString("");
    const powerText = new ObservableString("");

    function refresh() {
        const warning = CONDENSER_TEXT[condenserStatus(ac)];
        const doing = ac.mode === "auto" && acAuto.has(key) ? ` (${AUTO_NAME[acAuto.get(key)]})` : "";
        statusText.setData(ac.on ? `Status: ${MODE_NAME[ac.mode]}${doing}` : "Status: OFF");
        setText.setData(`Set: ${formatSetpoint(ac.palmer, unit)}`);
        warnText.setData(warning);
        warnShown.setData(warning !== "");
        modeText.setData(`Mode: ${MODE_NAME[ac.mode]}`);
        fanText.setData(`Fan: ${FAN_NAME[ac.fan ?? "auto"]}`);
        swingVText.setData(`Up/Down: ${ac.swingV ? "Swing" : "Fixed"}`);
        swingHText.setData(`Left/Right: ${ac.swingH ? "Swing" : "Fixed"}`);
        unitText.setData(`Unit: ${unit}`);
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
            ac.mode = MODES[(MODES.indexOf(ac.mode) + 1) % MODES.length];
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
        .button(unitText, press(() => {
            const held = getHeldRemote(player);
            if (held) {
                unit = nextUnit(unit, player);
                held.setDynamicProperty(REMOTE_UNIT_PROP, unit);
                saveHeldRemote(player, held);
            }
        }))
        .button(powerText, press(() => {
            ac.on = !ac.on;
            player.playSound("tempgui.ac_beep");
        }));

    form.show().then(() => {
        if (typeTemp) {
            system.run(() => openEnterTemp(player, key, unit)); // wait a tick between screens
        }
    }).catch(e => console.warn(`[TempGUI] Remote error: ${e}`));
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

// ── Auto mode ─────────────────────────────────────────────
const acAuto = new Map(); // AC key → "cool", "heat" or "rest"
const AUTO_NAME = { cool: "Cooling", heat: "Heating", rest: "Resting" };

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
    return FAN_POWER[ac.fan] ?? getPower(key);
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
        if (e.previousBlock?.type?.id === AC_ID) {
            return;
        }
        const key = keyOf(e.dimension.id, e.block.location);
        acs[key] = {
            on: false,
            palmer: DEFAULT_P,
            mode: "cool"
        };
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
        const remote = getHeldRemote(player);
        if (remote) {
            if (!acs[key]) {
                acs[key] = {
                    on: false,
                    palmer: DEFAULT_P,
                    mode: "cool"
                };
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
        if (!ac?.on || !canRun(ac)) {
            return;
        }
        try {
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
        const running = !!ac && ac.on && mode !== "fan" && mode !== "rest" && canRun(ac);
        try {
            if (e.block.permutation.getState(RUNNING_STATE) !== running) {
                e.block.setPermutation(e.block.permutation.withState(RUNNING_STATE, running));
            }
            if (!running) {
                return;
            }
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

// ── Used by tempCalculator.js ─────────────────────────────────────────────────
// Returns { setC, strength, mode } for the nearest running AC in range, or null.
export function getACInfluence(player, indoors, roomC, naturalC) {
    if (AC_INDOORS_ONLY && !indoors) {
        return null;
    }

    const dimension = player.dimension;
    const p = player.location;
    let best = null;
    let bestKey = null;
    let bestDist = Infinity;

    for (const [key, ac] of Object.entries(acs)) {
        if (!ac.on) {
            continue;
        }
        const [dimId, xs, ys, zs] = key.split("|");
        if (dimId !== dimension.id) {
            continue;
        }
        
        const x = +xs, y = +ys, z = +zs;
        const dist = Math.hypot(p.x - (x + 0.5), p.y - y, p.z - (z + 0.5));
        if (dist > AC_RADIUS || dist >= bestDist)  {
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
        if (block.typeId !== AC_ID) {
            delete acs[key];
            saveACs();
            continue;
        }
        if (!canRun(ac)) {
            continue;
        }
        best = ac;
        bestKey = key;
        bestDist = dist;
    }
    if (bestKey) {
        pickAuto(bestKey, best, naturalC);
        updatePower(bestKey, best, roomC);
    }
    return best ? {
        setC: fromPalmer(best.palmer),
        strength: AC_STRENGTH,
        rate: FAN_RATE[best.fan] ?? 1,
        mode: runningMode(bestKey, best)
    } : null;
}
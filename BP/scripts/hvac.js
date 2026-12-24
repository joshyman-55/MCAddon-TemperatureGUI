// ── hvac.js ───────────────────────────────────────────────────────────────────
// 26.6 — Mini-split air conditioner (tempgui:ac) and its remote (tempgui:ac_remote).
//   AC block:  saved list of ACs, mode shown on the AC's display, hint when tapped.
//   Remote:    use it on an AC to pair; use it in the air to open the remote screen
//              (▲ ▼, enter a number, mode, °C/°F, power).
// Imported by: main.js (registers the components), tempCalculator.js (getACInfluence)
// ─────────────────────────────────────────────────────────────────────────────

import { world, system, EquipmentSlot } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
    fromPalmer, isTechnician, DEFAULT_P,
    nextUnit, formatSetpoint, stepSetpoint, parseSetpoint, rangeText
} from "./units.js";

const AC_ID = "tempgui:ac";
const REMOTE_ID = "tempgui:ac_remote";
const SAVE_KEY = "tempgui:acs";
const MODE_STATE = "tempgui:mode";              // block state in ac.json
const MODES = ["cool", "heat", "fan", "dry"];   // Mode button order
const MODE_NAME = { cool: "Cool", heat: "Heat", fan: "Fan", dry: "Dry" };
const MODE_ICON = { cool: "\uE003", heat: "\uE004", fan: "\uE005", dry: "\uE006" }; // glyph_E0.png

// Saved on the remote item itself
const REMOTE_AC_PROP = "tempgui:ac";    // which AC it's paired with (the AC's key)
const REMOTE_UNIT_PROP = "tempgui:unit"; // "C", "F" or "P"

const AC_RADIUS = 8;          // blocks from the AC
const AC_STRENGTH = 0.8;      // 0–1, how far toward the setpoint
const AC_INDOORS_ONLY = true; // decide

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

// ── AC display (mode icon on the mini-split) ──────────────────────────────────
function updateDisplay(key) {
    const ac = acs[key];
    const block = getACBlock(key);
    if (!ac || !block) {
        return;
    }
    block.setPermutation(block.permutation.withState(MODE_STATE, ac.on ? ac.mode : "off"));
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
    const status = ac.on ? `${MODE_ICON[ac.mode]} ${MODE_NAME[ac.mode]}` : "§7OFF";
    const form = new ActionFormData()
        .title("AC Remote")
        .body(`${status}§r\nSet: §b${formatSetpoint(ac.palmer, unit)}`)
        .button("▲ Up")
        .button("▼ Down")
        .button("Enter temperature")
        .button(`Mode: ${MODE_NAME[ac.mode]}`)
        .button(`Unit: ${unit}`)
        .button(ac.on ? "POWER: ON" : "POWER: OFF");

    form.show(player).then(res => {
        if (!res || res.selection === undefined) {
            return;
        }
        switch (res.selection) {
            case 0: ac.palmer = stepSetpoint(ac.palmer, unit, +1);
            break;
            case 1: ac.palmer = stepSetpoint(ac.palmer, unit, -1);
            break;
            case 2: openEnterTemp(player, key, unit);
            return;
            case 3: ac.mode = MODES[(MODES.indexOf(ac.mode) + 1) % MODES.length];
            break;
            case 4: {
                const held = getHeldRemote(player);
                if (held) {
                    held.setDynamicProperty(REMOTE_UNIT_PROP, nextUnit(unit, player));
                    saveHeldRemote(player, held);
                }
                break;
            }
            case 5: ac.on = !ac.on;
            break;
        }
        saveACs();
        updateDisplay(key);
        system.run(() => openRemote(player));
    }).catch(e => console.warn(`[TempGUI] Remote error: ${e}`)); // Stopped here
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
                }
                saveACs();
            }
            system.run(() => openRemote(player));
        }).catch(e => console.warn(`[TempGUI] Remote error: ${e}`));
}

// ── AC block component ────────────────────────────────────────────────────────
const ACComponent = {
    onPlace(e) {
        if (e.previousBlock?.type?.id === AC_ID) {
            return;
        }
        acs[keyOf(e.dimension.id, e.block.location)] = {
            on: true,
            palmer: DEFAULT_P,
            mode: "cool"
        };
        saveACs();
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
                    on: true,
                    palmer: DEFAULT_P,
                    mode: "cool"
                };
                saveACs();
            }
            remote.setDynamicProperty(REMOTE_AC_PROP, key);
            saveHeldRemote(player, remote);
            player.sendMessage("§b[TempGUI] Remote paired with this AC.");
        } else {
            player.sendMessage("§7[TempGUI] Use an AC remote to control this unit.");
        }
    },

    onTick(e) {
        // Optional: particles or a hum sound while the AC is on
    },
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
    itemComponentRegistry.registerCustomComponent(REMOTE_ID, RemoteComponent);
});

// ── Used by tempCalculator.js ─────────────────────────────────────────────────
// Returns { setC, strength, mode } for the nearest running AC in range, or null.
export function getACInfluence(player, indoors) {
    if (AC_INDOORS_ONLY && !indoors) {
        return null;
    }

    const dimension = player.dimension;
    const p = player.location;
    let best = null;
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
        best = ac;
        bestDist = dist;
    }
    return best ? {
        setC: fromPalmer(best.palmer),
        strength: AC_STRENGTH,
        mode: best.mode
    } : null;
}
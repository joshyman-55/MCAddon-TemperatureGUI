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

const AC_RADIUS = 0;          // TODO: blocks from the AC
const AC_STRENGTH = 0;        // TODO: 0–1, how far toward the setpoint
const AC_INDOORS_ONLY = true; // TODO: decide

// ── Saved AC list ─────────────────────────────────────────────────────────────
// { "dimension|x|y|z": { on: true, palmer: 44, mode: "cool" } }
let acs = {};

function keyOf(dimensionId, loc) {
    // TODO: build the "dimension|x|y|z" key
}

function loadACs() {
    // TODO: read SAVE_KEY from world dynamic properties into acs ({} if missing or broken)
    // TODO: give any AC without a mode the mode "cool"
}

function saveACs() {
    // TODO: write acs to SAVE_KEY as JSON (warn in the console if it fails)
}

world.afterEvents.worldLoad.subscribe(loadACs);

// The AC block at a saved key, or undefined if it's gone or not loaded
function getACBlock(key) {
    // TODO: split the key into dimension, x, y, z and get that block
    // TODO: return it only if it's still AC_ID (undefined if not, or if it errors)
}

// ── AC display (mode icon on the mini-split) ──────────────────────────────────
function updateDisplay(key) {
    // TODO: get the AC block; stop if it's gone
    // TODO: set the MODE_STATE block state to the AC's mode, or "off" when it's off
}

// ── Remote helpers ────────────────────────────────────────────────────────────
// The remote in the player's main hand, or undefined
function getHeldRemote(player) {
    // TODO: get the main-hand item (minecraft:equippable) and return it if it's REMOTE_ID
}

// Item changes only stick after you put the item back in the hand
function saveHeldRemote(player, item) {
    // TODO: put the item back in the player's main hand
}

// ── Remote screen ─────────────────────────────────────────────────────────────
function openRemote(player) {
    // TODO: get the held remote; stop if there isn't one
    // TODO: read REMOTE_AC_PROP; if missing, tell the player to use the remote on an AC to pair it
    // TODO: if the AC is gone (no entry or no block), tell the player and stop

    // TODO: unit = REMOTE_UNIT_PROP on the remote ("C" if missing; "C" if it's "P" and the player isn't a technician)
    // TODO: ActionFormData: title "AC Remote", body with the mode (icon + name, or OFF) and the setpoint
    // TODO: buttons in this order: Up, Down, Enter temperature, Mode, Unit, Power

    // TODO: show the form; stop if it was closed
    // TODO: 0 Up / 1 Down → stepSetpoint(ac.palmer, unit, +1 / -1)
    // TODO: 2 → openEnterTemp(player, key, unit) and stop (it reopens the remote itself)
    // TODO: 3 → next mode in MODES;  4 → nextUnit, save it on the remote;  5 → toggle ac.on
    // TODO: then saveACs, updateDisplay, and reopen the remote (system.run)
}

// "Enter temperature" — type an exact setpoint
function openEnterTemp(player, key, unit) {
    // TODO: ModalFormData with one text field labelled with rangeText(unit)
    // TODO: parseSetpoint the answer; if null, tell the player it's out of range
    // TODO: otherwise save it to the AC; then saveACs and reopen the remote
}

// ── AC block component ────────────────────────────────────────────────────────
const ACComponent = {
    onPlace(e) {
        // TODO: add the AC to acs (on, DEFAULT_P, mode "cool") and save
    },

    onPlayerBreak(e) {
        // TODO: remove the AC from acs and save
    },

    onPlayerInteract(e) {
        // TODO: holding the remote → save this AC's key on the remote (REMOTE_AC_PROP), put it back, say "paired"
        // TODO: not holding it → hint: "Use an AC remote to control this unit."
    },

    onTick(e) {
        // Optional: particles or a hum sound while the AC is on
    },
};

// ── Remote item component ─────────────────────────────────────────────────────
const RemoteComponent = {
    onUse(e) {
        // TODO: open the remote screen for e.source (use system.run)
    },
};

system.beforeEvents.startup.subscribe(({ blockComponentRegistry, itemComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(AC_ID, ACComponent);
    itemComponentRegistry.registerCustomComponent(REMOTE_ID, RemoteComponent);
});

// ── Used by tempCalculator.js ─────────────────────────────────────────────────
// Returns { setC, strength, mode } for the nearest running AC in range, or null.
export function getACInfluence(player, indoors) {
    // TODO: skip if outdoors (when AC_INDOORS_ONLY)
    // TODO: find the nearest running AC in the same dimension within AC_RADIUS
    // TODO: skip and remove entries whose block is no longer tempgui:ac
    // TODO: return { setC, strength, mode } or null
    return null;
}
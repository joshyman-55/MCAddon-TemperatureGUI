// ── hvac.js ───────────────────────────────────────────────────────────────────
// 26.6 — Air conditioner block (tempgui:ac).
// Saved AC list, thermostat form, and the AC's pull on nearby players' temp.
// Imported by: main.js (registers the component), tempCalculator.js (getACInfluence)
// ─────────────────────────────────────────────────────────────────────────────

import { world, system } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { setpointOptions, formatSetpoint, fromPalmer, isTechnician, DEFAULT_P } from "./units.js";

const AC_ID = "tempgui:ac";
const SAVE_KEY = "tempgui:acs";

const AC_RADIUS = 0;          // TODO: blocks from the AC
const AC_STRENGTH = 0;        // TODO: 0–1, how far toward the setpoint
const AC_INDOORS_ONLY = true; // TODO: decide

// ── Saved AC list ─────────────────────────────────────────────────────────────
// { "dimension|x|y|z": { on, palmer } }
let acs = {};

function keyOf(dimensionId, loc) {
    // TODO: build the "dimension|x|y|z" key
}

function loadACs() {
    // TODO: read SAVE_KEY from world dynamic properties into acs
}

function saveACs() {
    // TODO: write acs to SAVE_KEY
}

world.afterEvents.worldLoad.subscribe(loadACs);

// ── Thermostat form ───────────────────────────────────────────────────────────
function openThermostat(player, key) {
    // TODO: get or create the AC entry (start at DEFAULT_P)
    // TODO: build a ModalFormData with a Power toggle and a Setpoint dropdown
    // TODO: technicians see the °P value in the title
    // TODO: on submit, save on/palmer and message the player
}

// ── Custom component ──────────────────────────────────────────────────────────
const ACComponent = {
    onPlace(e) {
        // TODO: add the AC to acs and save
    },

    onPlayerBreak(e) {
        // TODO: remove the AC from acs and save
    },

    onPlayerInteract(e) {
        // TODO: open the thermostat (use system.run)
    },

    onTick(e) {
        // TODO: particles or sound while running
    },
};

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(AC_ID, ACComponent);
});

// ── Used by tempCalculator.js ─────────────────────────────────────────────────
// Returns { setC, strength } for the nearest running AC in range, or null.
export function getACInfluence(player, indoors) {
    // TODO: skip if outdoors (when AC_INDOORS_ONLY)
    // TODO: find the nearest running AC in the same dimension within AC_RADIUS
    // TODO: skip and remove entries whose block is no longer tempgui:ac
    return null;
}
// ── units.js ──────────────────────────────────────────────────────────────────
// 26.6 — Unit helpers for the AC thermostat and the technician-only Palmer scale.
// °C stays the internal unit. The AC stores its setpoint in °P (°C × 2).
// Imported by: hvac.js, main.js
// ─────────────────────────────────────────────────────────────────────────────

// ── Conversions ───────────────────────────────────────────────────────────────
export function toFahrenheit(c) {
    // TODO: °C → °F
}

export function fromFahrenheit(f) {
    // TODO: °F → °C
}

export function toPalmer(c) {
    // TODO: °C → °P
}

export function fromPalmer(p) {
    // TODO: °P → °C
}

// ── Thermostat range (in °P) ──────────────────────────────────────────────────
export const SET_MIN_P = 0;   // TODO: lowest setpoint
export const SET_MAX_P = 0;   // TODO: highest setpoint
export const DEFAULT_P = 0;   // TODO: setpoint for a newly placed AC

// ── Technicians ───────────────────────────────────────────────────────────────
export const TECH_TAG = "tempgui_technician";
export const PALMER_TAG = "tempunit_p";

export function isTechnician(player) {
    // TODO: true if the player has TECH_TAG
}

export function usesPalmer(player) {
    // TODO: true only if the player has PALMER_TAG and is a technician
}

export function thermostatUnit(player) {
    // TODO: return "P", "F" or "C"
}

// ── Thermostat choices ────────────────────────────────────────────────────────
// Returns [{ label, palmer }, ...] for the dropdown.
//   °C: 0.5° steps   °F: 1° steps   °P: 1° steps (technicians)
export function setpointOptions(player) {
    const options = [];
    // TODO: build the list for thermostatUnit(player)
    return options;
}

// ── Setpoint text ─────────────────────────────────────────────────────────────
// e.g. "22.0 °C", "72 °F", "44 °P"
export function formatSetpoint(player, palmer) {
    // TODO: format palmer in the player's unit
}
// ── units.js ──────────────────────────────────────────────────────────────────
// 26.6 — Unit helpers for the AC remote and the technician-only Palmer scale.
// °C stays the internal unit. The AC stores its setpoint in °P (°C × 2) so
// every 0.5 °C step is a whole number.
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

// HUD only: °P for technicians who turned it on with /function temp/palmer
export function usesPalmer(player) {
    // TODO: true only if the player has PALMER_TAG and is a technician
}

// ── Remote unit button ────────────────────────────────────────────────────────
// Each remote remembers its own unit: "C", "F", or "P" (technicians only).
// Order: C → F → P (technicians) → C
export function nextUnit(unit, player) {
    // TODO: return the next unit in the order above; skip "P" for non-technicians
}

// ── Setpoint helpers (palmer = the AC's stored value) ─────────────────────────
function clampP(p) {
    // TODO: keep p between SET_MIN_P and SET_MAX_P
}

// e.g. "22.0 °C", "72 °F", "44 °P"
export function formatSetpoint(palmer, unit) {
    // TODO: "P" → palmer as is; "F" → whole °F; "C" → °C with one decimal
}

// ▲ / ▼ buttons. dir = +1 or -1.
//   °C and °P: one °P step (0.5 °C)   °F: one whole °F
export function stepSetpoint(palmer, unit, dir) {
    // TODO: °C / °P → move one °P step
    // TODO: °F → move one whole °F, round to the nearest °P
    // TODO: if rounding didn't move it, move one °P step instead; always clampP
}

// "Enter temperature" box. Returns the °P value, or null if it's not a number
// or outside the range.
export function parseSetpoint(text, unit) {
    // TODO: turn the typed text into a number (null if it isn't one)
    // TODO: convert it to °P for the unit and round to a whole °P
    // TODO: return null if it's outside SET_MIN_P–SET_MAX_P
}

// e.g. "16.0–30.0 °C" — shown in the Enter temperature box
export function rangeText(unit) {
    // TODO: the lowest and highest setpoint in the unit, joined with "–"
}
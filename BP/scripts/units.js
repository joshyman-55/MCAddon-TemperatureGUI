// ── units.js ──────────────────────────────────────────────────────────────────
// 26.6 — Unit helpers for the AC remote and the technician-only Palmer scale.
// °C stays the internal unit. The AC stores its setpoint in °P (°C × 2) so
// every 0.5 °C step is a whole number.
// Imported by: hvac.js, main.js
// ─────────────────────────────────────────────────────────────────────────────

// ── Conversions ───────────────────────────────────────────────────────────────
export function toFahrenheit(c) {
    return c * 9 / 5 + 32;
}

export function fromFahrenheit(f) {
    return (f - 32) * 5 / 9;
}

export function toPalmer(c) {
    return c * 2; // °C → °P
}

export function fromPalmer(p) {
    return p / 2; // °P → °C
}

// ── Thermostat range (in °P) ──────────────────────────────────────────────────
export const SET_MIN_P = 31;   // lowest setpoint: 15.5 °C (60 °F)
export const SET_MAX_P = 64;   // highest setpoint: 32.0 °C (90 °F)
export const DEFAULT_P = 44;   // setpoint for a newly placed AC: 22.0 °C (72 °F)

// ── Technicians ───────────────────────────────────────────────────────────────
export const TECH_TAG = "tempgui_technician";
export const PALMER_TAG = "tempunit_p";

export function isTechnician(player) {
    return player.hasTag(TECH_TAG);
}

// HUD only: °P for technicians who turned it on with /function temp/palmer
export function usesPalmer(player) {
    return player.hasTag(PALMER_TAG) && isTechnician(player);
}

// ── Remote unit button ────────────────────────────────────────────────────────
// Each remote remembers its own unit: "C", "F", or "P" (technicians only).
// Order: C → F → P (technicians) → C
export function nextUnit(unit, player) {
    if (unit === "C") {
        return "F";
    } 
    if (unit === "F") {
        return isTechnician(player) ? "P" : "C";
    }
    return "C";
}

// ── Setpoint helpers (palmer = the AC's stored value) ─────────────────────────
function clampP(p) {
    return Math.max(SET_MIN_P, Math.min(SET_MAX_P, p));
}

// e.g. "22.0 °C", "72 °F", "44 °P"
export function formatSetpoint(palmer, unit) {
    if (unit === "P") {
        return `${palmer} °P`;
    }
    const c = fromPalmer(palmer);
    return unit === "F" ? `${Math.round(toFahrenheit(c))} °F` : `${c.toFixed(1)} °C`;
}

// ▲ / ▼ buttons. dir = +1 or -1.
//   °C and °P: one °P step (0.5 °C)   °F: one whole °F
export function stepSetpoint(palmer, unit, dir) {
    if (unit !== "F") {
        return clampP(palmer + dir);
    }
    const f = Math.round(toFahrenheit(fromPalmer(palmer))) + dir;
    let p = Math.round(toPalmer(fromFahrenheit(f)));
    if (p === palmer) {
        p += dir; // didn't move? move one °P step instead
    }
    return clampP(p);
}

// "Enter temperature" box. Returns the °P value, or null if it's not a number
// or outside the range.
export function parseSetpoint(text, unit) {
    const n = parseFloat(String(text).trim());
    if (!Number.isFinite(n)) {
        return null;
    }
    const p = unit === "P" ? Math.round(n)
        : unit === "F" ? Math.round(toPalmer(fromFahrenheit(n)))
        : Math.round(toPalmer(n));
    if (p < SET_MIN_P || p > SET_MAX_P) {
        return null;
    }
    return p;
}

// e.g. "16.0–30.0 °C" — shown in the Enter temperature box
export function rangeText(unit) {
    const lo = formatSetpoint(SET_MIN_P, unit).split(" ")[0];
    const hi = formatSetpoint(SET_MAX_P, unit);
    return `${lo}–${hi}`;
}
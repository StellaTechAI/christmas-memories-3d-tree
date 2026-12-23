export const TAU = 2 * Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b));
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
export function ease(x) {
    x = clamp(x);
    return x * x * (3 - 2 * x);
}
export function randomGenerator(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const random = randomGenerator(20261224);
export const $ = (id) => document.getElementById(id);
let timer;
export function toast(message) {
    const hint = $('message');
    hint.textContent = message;
    hint.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (hint.hidden = true), 3500);
}

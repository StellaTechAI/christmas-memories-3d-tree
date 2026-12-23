import { STATE } from './config.js';
import { closePhoto, openPhoto, photoIndex, photoCount } from './photos.js';
import { $ } from './utils.js';

const sequence = [
    ['TREE', 6],
    ['SCATTER', 5],
    ['FOCUS', 4],
];
let elapsed = 0,
    step = 0;
export function setMode(mode) {
    closePhoto();
    STATE.mode = mode;
    $('tree-btn').setAttribute('aria-pressed', mode === 'TREE');
    $('scatter-btn').setAttribute('aria-pressed', mode === 'SCATTER');
}
export function play(active, clean = false) {
    STATE.playing = active;
    document.body.classList.toggle('demo', active && clean);
    $('auto').setAttribute('aria-pressed', active);
    $('auto').setAttribute('aria-label', active ? '停止播放' : '自动播放');
    $('auto')
        .querySelector('use')
        .setAttribute('href', active ? '#pause' : '#play');
    $('auto').querySelector('span').textContent = active ? '停止播放' : '自动播放';
    if (active) {
        step = 0;
        elapsed = 0;
        setMode('TREE');
    }
}
export function stop() {
    if (STATE.playing) play(false);
}
export function updateDemo(dt) {
    if (!STATE.playing) return;
    elapsed += dt;
    if (elapsed < sequence[step][1]) return;
    elapsed = 0;
    step = (step + 1) % sequence.length;
    const mode = sequence[step][0];
    if (mode === 'FOCUS') {
        if (photoCount()) openPhoto(photoIndex() + 1, true);
    } else setMode(mode);
}

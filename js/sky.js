import * as THREE from 'three';
import { randomGenerator, TAU } from './utils.js';

// 静态夜空只在尺寸变化时绘制。冷色的远山和松林给暖色的前景留出轮廓。
export function createSky(w, h) {
    const canvas = document.createElement('canvas');
    const res = Math.min(2, 3500 / w, 2600 / h);
    canvas.width = w * res;
    canvas.height = h * res;
    const ctx = canvas.getContext('2d');
    ctx.scale(res, res);
    const r = randomGenerator(14);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    ['#030814', '#071428', '#14344b', '#193347', '#08121f'].forEach((c, i) =>
        grad.addColorStop(i / 4, c),
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    function halo(x, y, rx, ry, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    }
    halo(w * 0.5, h * 0.43, h * 0.62, h * 0.53, '#32829b47');
    halo(w * 0.5, h * 0.72, w * 0.6, h * 0.23, '#7198b641');
    for (let i = 0; i < (w * h) / 1240; i++) {
        const x = r() * w,
            y = r() * h * 0.83,
            rad = 0.28 + Math.pow(r(), 5) * 1.2;
        ctx.fillStyle = r() < 0.2 ? '#ffdfa2' : '#c6edff';
        ctx.globalAlpha = 0.15 + r() * 0.7;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, TAU);
        ctx.fill();
        if (rad > 1.28) {
            halo(x, y, rad * 7, rad * 7, '#95ddff55');
            ctx.fillRect(x - 0.35, y - 4, 0.7, 8);
            ctx.fillRect(x - 3, y - 0.3, 6, 0.6);
        }
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 95; i++) {
        const x = r() * w,
            y = r() * h * 0.8,
            rad = (0.01 + r() * 0.085) * h;
        halo(x, y, rad, rad, r() < 0.65 ? '#a0caff08' : '#ffe1ad09');
    }
    function pine(x, y, height, c) {
        ctx.beginPath();
        ctx.moveTo(x, y - height);
        for (let s of [1, -1]) {
            for (let i = 0; i < 22; i++) {
                const t = (s > 0 ? i : 21 - i) / 22;
                const width = (0.13 + r() * 0.08) * height * t;
                ctx.lineTo(x + s * width * 0.48, y - height * (1 - t));
                ctx.lineTo(x + s * width, y - height * (1 - t - 0.065 * r()));
            }
        }
        ctx.fillStyle = c;
        ctx.fill();
    }
    for (let l = 0; l < 4; l++) {
        const color = ['#1c384d', '#102b40', '#0b1e2f', '#071422'][l];
        const level = (x) =>
            h *
            (0.75 +
                l * 0.056 +
                0.023 * Math.sin((x / h) * 8 + l * 3) +
                0.016 * Math.sin((x / h) * 17 + l * 2) -
                0.088 * Math.pow((2 * x) / w - 1, 2));
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x < w + 4; x += 3) ctx.lineTo(x, level(x) + r() * 2);
        ctx.lineTo(w, h);
        ctx.fillStyle = color;
        ctx.fill();
        for (let i = 0; i < w / 2; i++) {
            const x = r() * w,
                y = level(x) + h * 0.01;
            const size =
                h * (0.016 + r() * 0.046) * (1 + l * 0.6) * (1 + Math.pow((2 * x) / w - 1, 4) * 1.6);
            pine(x, y, size, color);
        }
        if (l === 1 || l === 2)
            for (let i = 0; i < w / 10; i++) {
                const x = r() * w,
                    y = level(x) + r() * 14;
                if (Math.abs(x / w - 0.5) < 0.22 || r() < 0.36) continue;
                const z = 0.45 + r() * 0.85;
                halo(x, y, z * 9, z * 8, '#ffab5c75');
                ctx.fillStyle = '#ffdea8';
                ctx.fillRect(x, y, z * 2, z);
            }
    }
    halo(w * 0.5, h * 0.875, h * 0.39, h * 0.057, '#619abc42');
    const vignette = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        h * 0.22,
        w * 0.5,
        h * 0.48,
        Math.hypot(w, h) * 0.6,
    );
    vignette.addColorStop(0, '#02081200');
    vignette.addColorStop(1, '#010512b8');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
    const sky = new THREE.CanvasTexture(canvas);
    sky.colorSpace = THREE.SRGBColorSpace;
    return sky;
}

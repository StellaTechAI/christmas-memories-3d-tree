import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { scene } from './scene.js';
import { random } from './utils.js';

let snow, velocity;
export function createSnow() {
    const count = CONFIG.particles.snowCount;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const c = canvas.getContext('2d'),
        g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'white');
    g.addColorStop(0.19, '#fffc');
    g.addColorStop(0.48, '#fff4');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    velocity = new Float32Array(count);
    for (let i = 0; i < count; i++) {
        p[3 * i] = (random() - 0.5) * 116;
        p[3 * i + 1] = (random() - 0.5) * 70;
        p[3 * i + 2] = (random() - 0.5) * 82;
        velocity[i] = 0.7 + random() * 2.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    snow = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
            size: 0.58,
            color: 0xcde8ff,
            map: new THREE.CanvasTexture(canvas),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
            opacity: 0.67,
        }),
    );
    snow.frustumCulled = false;
    scene.add(snow);
}
export function updateSnow(dt) {
    if (STATE.reduced) return;
    const p = snow.geometry.attributes.position;
    for (let i = 0; i < velocity.length; i++) {
        p.array[3 * i] += (0.32 + Math.sin(STATE.time * 0.8 + i) * 0.6) * dt;
        p.array[3 * i + 1] -= velocity[i] * dt;
        if (p.array[3 * i + 1] < -35) {
            p.array[3 * i + 1] = 35;
            p.array[3 * i] = (random() - 0.5) * 116;
        }
    }
    p.needsUpdate = true;
}

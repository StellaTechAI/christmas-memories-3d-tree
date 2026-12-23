import { applyQuality, STATE } from './config.js';
import { initScene, scene, camera, renderer, controls, mainGroup, clock } from './scene.js';
import { createTree, updateStar } from './tree.js';
import { createDust, updateParticles } from './particle.js';
import { createSnow, updateSnow } from './snow.js';
import { loadInitialPhotos, updatePhotos, showing } from './photos.js';
import { initUI } from './ui.js';
import { updateDemo, play } from './demo.js';
import { $, clamp, damp, TAU } from './utils.js';

let transition = 0;
function animate() {
    const dt = Math.min(clock.getDelta(), 0.1);
    updateDemo(dt);
    if (!STATE.reduced) STATE.time += dt;
    controls.update();
    camera.updateMatrixWorld();
    const target = STATE.mode === 'TREE' ? 0 : 1;
    transition = STATE.reduced ? target : clamp(transition + ((target ? 1 : -1) * dt) / 1.65);
    STATE.spread = transition;
    const r = mainGroup.rotation;
    if (!STATE.userControllingCamera && !showing()) {
        if (STATE.hand.detected && target && !STATE.playing) {
            const diff = STATE.hand.x * Math.PI * 0.9 - r.y;
            r.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * damp(3, dt);
            r.x += (STATE.hand.y * 0.54 - r.x) * damp(3, dt);
        } else {
            if (!STATE.reduced) r.y = (r.y + dt * (target ? 0.068 : 0.107)) % TAU;
            r.x *= 1 - damp(3, dt);
        }
    }
    mainGroup.updateMatrixWorld(true);
    updateStar();
    updateParticles();
    updateSnow(dt);
    updatePhotos();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
function boot() {
    applyQuality();
    initScene();
    createTree();
    createDust();
    createSnow();
    initUI();
    if (new URLSearchParams(location.search).get('demo') === '1') play(true, true);
    animate();
    loadInitialPhotos();
    $('loader').style.opacity = 0;
    setTimeout(() => $('loader').remove(), 630);
}
try {
    boot();
} catch (e) {
    console.error(e);
    $('loader').textContent = '场景启动失败，请使用支持 WebGL 的最新版 Safari 或 Chrome。';
}

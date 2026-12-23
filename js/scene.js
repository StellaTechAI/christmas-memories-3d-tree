import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG, STATE } from './config.js';
import { createSky } from './sky.js';
import { $, clamp } from './utils.js';

export let scene, camera, renderer, controls, mainGroup;
export const clock = new THREE.Clock();
let homeDistance, sky;
export function initScene() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(41, innerWidth / innerHeight, 0.1, 250);
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, CONFIG.particles.pixelRatio));
    $('canvas-container').appendChild(renderer.domElement);
    mainGroup = new THREE.Group();
    scene.add(mainGroup);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.025).texture;
    room.dispose();
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xffedc8, 0x608fae, 0.85));
    const key = new THREE.DirectionalLight(0xffdda4, 2.25);
    key.position.set(4, 12, 7);
    const rim = new THREE.DirectionalLight(0xacdaff, 1.8);
    rim.position.set(-6, 5, -4);
    scene.add(key, rim);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !STATE.reduced;
    controls.dampingFactor = 0.085;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.29;
    controls.maxPolarAngle = Math.PI * 0.65;
    controls.target.set(0, 0.94, 0);
    camera.position.set(0, 3.2, 50);
    controls.addEventListener('start', () => (STATE.userControllingCamera = true));
    controls.addEventListener('end', () => (STATE.userControllingCamera = false));
    resize();
    window.addEventListener('resize', resize);
}

function resize() {
    const w = innerWidth,
        h = innerHeight;
    const distance = camera.position.distanceTo(controls.target);
    const zoom = homeDistance ? distance / homeDistance : 1;
    const usableHeight = Math.max(0.46, 1 - (h < 550 ? 116 : w < 720 ? 195 : 210) / h);
    const viewH = Math.max(38.2, 28.2 / usableHeight, (23.1 * h) / w);
    homeDistance = viewH / (2 * Math.tan((camera.fov * Math.PI) / 360));
    controls.minDistance = homeDistance * 0.52;
    controls.maxDistance = homeDistance * 2;
    camera.position
        .sub(controls.target)
        .setLength(homeDistance * clamp(zoom, 0.52, 2))
        .add(controls.target);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    controls.update();
    renderer.setSize(w, h);
    sky?.dispose();
    sky = createSky(w, h);
    scene.background = sky;
}
export function resetCamera() {
    camera.position.set(0, 0.94 + 0.042 * homeDistance, homeDistance);
    controls.update();
}

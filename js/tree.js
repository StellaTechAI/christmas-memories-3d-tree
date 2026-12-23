import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup, camera } from './scene.js';
import { ornaments, spark } from './particle.js';
import { TAU, random as rnd, ease } from './utils.js';

const H = CONFIG.particles.treeHeight,
    R = CONFIG.particles.treeRadius;
const radius = (t) => R * (1 - t) * (0.97 + 0.04 * Math.cos(t * TAU * 8)) + 0.17;
let pine, star;
const inverse = new THREE.Quaternion();
export function createTree() {
    pine = new THREE.Group();
    mainGroup.add(pine);
    branches();
    const sphere = new THREE.SphereGeometry(0.5, 20, 14);
    const gem = new THREE.IcosahedronGeometry(0.5, 0);
    const batches = [
        { geo: sphere, color: 0xffc55b, metal: 0.91, rough: 0.21 },
        { geo: sphere, color: 0xa3081e, metal: 0.44, rough: 0.16 },
        { geo: sphere, color: 0xffebca, metal: 0.38, rough: 0.25 },
        { geo: gem, color: 0xe29c39, metal: 0.94, rough: 0.16 },
        { geo: sphere, color: 0x0c5b4b, metal: 0.52, rough: 0.3 },
    ];
    const piles = batches.map(() => []);
    for (let i = 0; i < CONFIG.particles.count; i++) {
        const t = 0.975 * (1 - Math.sqrt(rnd())),
            a = rnd() * TAU,
            k = rnd();
        const r = radius(t) * (0.875 + rnd() * 0.21);
        const pos = new THREE.Vector3(Math.cos(a) * r, t * H - H / 2, Math.sin(a) * r);
        const size = (0.14 + 0.86 * rnd() ** 2.15) * (1 - 0.5 * t);
        const kind = k < 0.33 ? 0 : k < 0.55 ? 1 : k < 0.66 ? 2 : k < 0.83 ? 3 : 4;
        piles[kind].push({ pos, size, tilt: rnd() });
    }
    batches.forEach(({ geo, color, metal, rough }, i) => {
        const mat = new THREE.MeshStandardMaterial({
            color,
            metalness: metal,
            roughness: rough,
            envMapIntensity: 1.3,
        });
        ornaments(geo, mat, piles[i]);
    });
    // 两股错开的灯丝，随着高度逐渐收紧。
    for (let band = 0; band < 2; band++) {
        const points = [];
        for (let i = 0; i < 1150; i++) {
            const t = (i / 1150) * 0.965 + 0.015;
            const a = t * TAU * 5.3 + band * 0.22,
                rad = radius(t) * 1.065 + 0.36;
            const y = t * H - H / 2 + 0.32 * Math.sin(a * 2) + band * (0.42 + 0.27 * Math.sin(a * 3));
            const x = rad * Math.cos(a),
                z = rad * Math.sin(a);
            points.push(new THREE.Vector3(x, y, z));
            if (i % (band === 0 ? 4 : 6) === 0)
                spark(
                    x,
                    y,
                    z,
                    band === 0 ? 0.75 + rnd() * 0.96 : 0.45 + rnd() * 0.6,
                    band === 0 ? [1, 0.56, 0.16] : [1, 0.86, 0.49],
                    i % 20 === 0 ? 2 : 0,
                );
        }
        pine.add(
            new THREE.Mesh(
                new THREE.TubeGeometry(
                    new THREE.CatmullRomCurve3(points),
                    550,
                    band === 0 ? 0.027 : 0.015,
                    5,
                    false,
                ),
                new THREE.MeshBasicMaterial({ color: band === 0 ? 0xf4b950 : 0xffdb87 }),
            ),
        );
    }
    for (let i = 0; i < 245; i++) {
        const a = rnd() * TAU,
            t = rnd(),
            r = radius(t) * 1.04 + 0.3;
        spark(
            r * Math.cos(a),
            H * (t - 0.5),
            r * Math.sin(a),
            0.55 + rnd() * 1.4,
            [1, 0.69, 0.24],
            i % 3 === 0 ? 2 : 0,
        );
    }
    star = makeStar();
    mainGroup.add(star);
}

function branches() {
    // 每层松枝下垂，枝梢向外上翘。松针在一次绘制中完成，避免每根针创建对象。
    const verts = [],
        colors = [];
    const shade = ['#0c332f', '#124837', '#1e634f', '#2a735d', '#46846e', '#0b4039', '#487e65'].map(
        (c) => new THREE.Color(c),
    );
    const needle = (x, y, z, dx, dy, dz, w, angle, c, light) => {
        const sx = Math.sin(angle) * w,
            sz = Math.cos(angle) * w;
        if (y > 11.02) return;
        verts.push(x - sx, y, z + sz, x + sx, y, z - sz, x + dx, Math.min(11.14, y + dy), z + dz);
        for (const k of [0.3, 0.6, 1.2]) colors.push(c.r * light * k, c.g * light * k, c.b * light * k);
    };
    for (let layer = 0; layer < 20; layer++) {
        const t = layer / 20,
            branches = Math.floor(14 + 34 * (1 - t));
        for (let b = 0; b < branches; b++) {
            const a = ((b + rnd() * 0.28) * TAU) / branches + layer * 1.91;
            const radiusEnd = radius(t) * (0.85 + 0.23 * rnd());
            const n = Math.floor(CONFIG.particles.needles * (45 + 62 * (1 - t)));
            const baseY = (t - 0.5) * H + rnd() * 0.85;
            for (let i = 0; i < n; i++) {
                const f = rnd() ** 0.57;
                const radiusNow = radiusEnd * f;
                const theta = a + (0.5 - rnd()) * 0.23;
                const x = Math.cos(theta) * radiusNow,
                    z = Math.sin(theta) * radiusNow;
                const y = baseY + (1 - f) ** 1.8 * 2.8 + 0.5 * f ** 7 + rnd() * 0.9;
                const dir = a + (rnd() - 0.5) * 2.35,
                    size = (0.19 + rnd() * 0.76) * (1 - t * 0.55);
                const c = shade[Math.floor(rnd() * shade.length)];
                needle(
                    x,
                    y,
                    z,
                    Math.cos(dir) * size,
                    (rnd() - 0.5) * size * 1.25,
                    Math.sin(dir) * size,
                    (0.036 + rnd() * 0.084) * (1 - t * 0.34),
                    dir,
                    c,
                    0.23 + f ** 2 * 0.92,
                );
            }
        }
    }
    // 致密的外层枝梢形成高低错落的轮廓，每根小枝两侧对生松针。
    for (let layer = 0; layer < 16; layer++) {
        const t = layer / 16;
        const branches = Math.round(16 + 48 * (1 - t));
        for (let j = 0; j < branches; j++) {
            const a = (TAU * (j + rnd() * 0.6)) / branches + layer;
            const end = radius(t) * (0.89 + 0.165 * rnd());
            const startY = (t - 0.5) * H + 0.25 + rnd() * 0.66;
            const c = shade[Math.floor(rnd() * shade.length)];
            const count = Math.round(21 * CONFIG.particles.needles);
            const len = 1.1 + 1.4 * rnd();
            for (let i = 0; i < count; i++) {
                const f = i / count;
                const rr = Math.max(0.02, end - (1 - f) * len);
                const y = startY + 0.85 * (1 - f) ** 2 + 0.23 * f ** 4;
                const x = rr * Math.cos(a),
                    z = rr * Math.sin(a);
                for (const side of [-1, 1]) {
                    const d = a + side * (0.6 + rnd() * 0.86);
                    const l = (0.35 + 0.39 * rnd()) * (1 - f * 0.57) * (1 - t * 0.43);
                    needle(
                        x,
                        y,
                        z,
                        Math.cos(d) * l,
                        (rnd() - 0.42) * l,
                        Math.sin(d) * l,
                        0.052,
                        d,
                        c,
                        0.39 + 0.94 * f,
                    );
                }
            }
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    pine.add(
        new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    );
    // 针叶后方较暗的松枝使稀疏档位同样保持轮廓。
    for (let i = 0; i < 10; i++) {
        const t = i / 10,
            h = Math.min(6.5, H * (1 - t)),
            radiusNow = radius(t) * 0.72;
        const cone = new THREE.Mesh(
            new THREE.ConeGeometry(radiusNow, h, 27),
            new THREE.MeshStandardMaterial({ color: 0x031510, roughness: 0.96 }),
        );
        cone.position.y = (t - 0.5) * H + h / 2;
        pine.add(cone);
    }
}

function makeStar() {
    const group = new THREE.Group(),
        v = [],
        c = [];
    for (let i = 0; i < 10; i++) {
        for (const j of [i, i + 1]) {
            const a = (j * Math.PI) / 5 + Math.PI * 0.5,
                r = j % 2 === 0 ? 1.48 : 0.64;
            v.push(Math.cos(a) * r, Math.sin(a) * r, 0);
        }
        v.push(0, 0, 0.65);
        const col = new THREE.Color(i % 2 === 0 ? 0xffef9d : 0xffae29);
        c.push(...col.toArray(), ...col.toArray(), 1, 0.96, 0.72);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    group.add(
        new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    );
    const cvs = document.createElement('canvas');
    cvs.width = cvs.height = 256;
    const ctx = cvs.getContext('2d'),
        g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#fff8befe');
    g.addColorStop(0.18, '#ffb5288a');
    g.addColorStop(0.42, '#ff94162c');
    g.addColorStop(1, '#ffb32600');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    for (let i = 0; i < 10; i++) {
        ctx.rotate(Math.PI / 5);
        ctx.fillStyle = '#ffcb5a50';
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(0, -108);
        ctx.lineTo(2, 0);
        ctx.fill();
    }
    const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(cvs),
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        }),
    );
    glow.scale.setScalar(7.8);
    glow.position.z = -0.1;
    group.add(glow);
    group.position.y = 12.38;
    return group;
}
export function updateStar() {
    const f = 1 - ease((STATE.spread - 0.04) / 0.64);
    pine.visible = f > 0.003;
    pine.scale.set(f, Math.sqrt(f), f);
    star.visible = f > 0.003;
    star.scale.setScalar(f * (1 + 0.032 * Math.sin(STATE.time * 2)));
    star.quaternion.copy(inverse.copy(mainGroup.quaternion).invert()).multiply(camera.quaternion);
}

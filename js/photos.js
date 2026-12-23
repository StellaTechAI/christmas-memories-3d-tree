import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { camera, mainGroup, scene, renderer, controls } from './scene.js';
import { $, clamp, ease, TAU, toast } from './utils.js';

const album = [];
let current = -1,
    generation = 0,
    sample = true,
    busy = false,
    lastFocus = null,
    viewRequest = 0;
const sampleURLs =
    window.EMBEDDED_PHOTOS || Array.from({ length: 8 }, (_, i) => './assets/demo/' + (i + 1) + '.jpg');
const screen = new THREE.Vector3(),
    point = new THREE.Vector3();
const frameGeo = new THREE.PlaneGeometry(1, 1);
const edge = new THREE.MeshBasicMaterial({ color: 0xf6c877, transparent: true, depthWrite: false });
const matte = new THREE.MeshBasicMaterial({ color: 0xfff3d8, transparent: true, depthWrite: false });
export const photoCount = () => album.length;
export const showing = () => !$('viewer').hidden;
export const photoIndex = () => current;

function disposeAll() {
    for (const p of album) {
        if (p.fileURL) URL.revokeObjectURL(p.url);
        if (!p.card) continue;
        scene.remove(p.card);
        p.photo.material.map.dispose();
        p.photo.material.dispose();
    }
    current = -1;
    album.length = 0;
    $('strip').replaceChildren();
}

function addThumbnail(img, index) {
    // 底片栏使用小尺寸预览，拖到相册末尾也无需解码整组原图。
    const tile = document.createElement('canvas');
    tile.width = tile.height = 110;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    tile.getContext('2d').drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        110,
        110,
    );
    const btn = document.createElement('button');
    btn.appendChild(tile);
    btn.setAttribute('aria-label', '第 ' + (index + 1) + ' 张');
    btn.tabIndex = -1;
    btn.onclick = () => {
        manualAction();
        openPhoto(index);
    };
    $('strip').appendChild(btn);
}
let manualAction = () => {};
function highlight(index) {
    const strip = $('strip');
    strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const selected = strip.children[index];
    if (!selected) return;
    selected.setAttribute('aria-current', 'true');
    strip.scrollTo({
        left: selected.offsetLeft + (selected.offsetWidth - strip.clientWidth) / 2,
        behavior: STATE.reduced ? 'instant' : 'smooth',
    });
}
function createCard(item, img) {
    const { thumbSize } = CONFIG.photos,
        aspect = img.naturalWidth / img.naturalHeight;
    const w = Math.min(1, aspect),
        h = Math.min(1, 1 / aspect);
    const tiny = document.createElement('canvas');
    tiny.width = Math.max(1, Math.round(thumbSize * w));
    tiny.height = Math.max(1, Math.round(thumbSize * h));
    const ctx = tiny.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, tiny.width, tiny.height);
    const tex = new THREE.CanvasTexture(tiny);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const card = (item.card = new THREE.Group());
    const outer = new THREE.Mesh(frameGeo, edge);
    const paper = new THREE.Mesh(frameGeo, matte);
    const photo = (item.photo = new THREE.Mesh(
        frameGeo,
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    ));
    item.w = w + 0.105;
    item.h = h + 0.105;
    outer.scale.set(item.w, item.h, 1);
    paper.scale.set(w + 0.068, h + 0.068, 1);
    paper.position.z = 0.009;
    photo.scale.set(w, h, 1);
    photo.position.z = 0.018;
    card.add(outer, paper, photo);
    outer.renderOrder = 10;
    paper.renderOrder = 11;
    photo.renderOrder = 12;
    item.anchor = new THREE.Vector3();
    scene.add(card);
}

function layout() {
    const cards = album.filter((p) => p.card);
    const n = cards.length;
    cards.forEach((p, i) => {
        // 交错正面和背面的位置，旋转中照片依次出现。
        const t = n === 1 ? 0.5 : n <= 3 ? 0.29 + (0.39 * i) / (n - 1) : 0.16 + (0.6 * i) / (n - 1);
        const a = n === 1 ? 0 : n <= 3 ? (i % 2 === 0 ? -0.67 : 0.65) : i * 2.4 - 0.86;
        const r = CONFIG.particles.treeRadius * (1 - t) * 1.05 + 1.22;
        p.anchor.set(Math.sin(a) * r, (t - 0.5) * 22, Math.cos(a) * r);
        p.tilt = Math.sin(i * 2.43 + 0.8) * 0.126;
    });
    $('count').textContent = album.length || '';
    $('restore').hidden = sample;
    $('import-note').textContent = sample
        ? '首次添加会替换示例照片。照片仅在本页显示，刷新后清除。'
        : '已添加 ' + album.length + ' 张。继续添加会保留现有照片，刷新后清除。';
}

export function updatePhotos() {
    const n = Math.min(album.length, CONFIG.photos.visible);
    const f = ease((STATE.spread - 0.1) / 0.81),
        t = STATE.time;
    const distance = camera.position.distanceTo(controls.target);
    const vh = 2 * distance * Math.tan((camera.fov * Math.PI) / 360),
        vw = vh * camera.aspect;
    const portrait = innerWidth < innerHeight * 0.91;
    const mobileLayout = portrait && n > 4;
    // 两列交错展示，纵向间距随张数调整，给上方标题和下方按钮留出空间。
    const rows = Math.ceil(n / 2);
    const marginY = clamp(1 - 205 / innerHeight, 0.48, 0.78);
    const cardSpacing = marginY / rows;
    const frontLayer = f > 0.53;
    edge.depthTest = matte.depthTest = !frontLayer;
    for (let i = 0; i < n; i++) {
        const p = album[i],
            card = p.card;
        const a = (TAU * i) / n - Math.PI / 2 + (n % 2 === 0 ? 0.19 : 0);
        const orbit = n === 1 ? 0 : n <= 3 ? 0.7 : 1;
        const x = mobileLayout
            ? vw *
              (n % 2 === 1 && i === n - 1 ? 0 : (i % 2 === 0 ? -0.21 : 0.21) + 0.048 * Math.sin(i * 2.5))
            : orbit * vw * 0.3 * Math.cos(a);
        const y = mobileLayout
            ? vh *
              ((0.5 * rows - 0.5 - Math.floor(i / 2)) * cardSpacing -
                  0.032 +
                  (i % 2 === 0 ? 0.017 : -0.017))
            : orbit * vh * (portrait ? 0.263 : 0.266) * Math.sin(a);
        const shift = 0.35 * Math.sin(t * 0.8 + i);
        point.set(x, y + shift, -distance).applyMatrix4(camera.matrixWorld);
        // 只有少量照片时，让它们留在树的正面，避免转一圈才能再次找到。
        if (n <= 3) {
            card.position.copy(p.anchor);
            card.position.y -= controls.target.y;
            card.position.z -= distance;
            card.position.x += 0.22 * Math.sin(t * 0.5 + i);
            card.position.applyMatrix4(camera.matrixWorld);
        } else {
            card.position.copy(p.anchor).applyMatrix4(mainGroup.matrixWorld);
        }
        card.position.lerp(point, f);
        card.position.y += 0.1 * Math.sin(i + t);
        card.quaternion.copy(camera.quaternion);
        card.rotateZ(p.tilt * (1 - 0.55 * f) + 0.025 * Math.sin(t * 0.8 + i));
        const displaySize = mobileLayout
            ? Math.min(vw * 0.297, cardSpacing * vh * 0.73)
            : Math.min(vw * (portrait ? 0.26 : 0.129), vh * (n > 8 ? 0.134 : 0.16));
        const treeSize = n <= 3 ? 3.5 : 2.86;
        const size = treeSize + (displaySize - treeSize) * f;
        p.photo.material.depthTest = !frontLayer;
        card.renderOrder = frontLayer ? 100 + i : 2 + i;

        screen.copy(card.position).project(camera);
        p.cx = ((screen.x + 1) * innerWidth) / 2;
        p.cy = ((1 - screen.y) * innerHeight) / 2;
        const z = -point.copy(card.position).applyMatrix4(camera.matrixWorldInverse).z;
        const front = ease((distance - z + 1.25) / 2.6);
        const scale = size * (front + (1 - front) * ease(f / 0.43));
        card.scale.setScalar(Math.max(0.001, scale));
        const pixels = (scale * innerHeight * distance) / vh / z;
        p.width = p.w * pixels;
        p.height = p.h * pixels;
        p.visible = z > 0 && scale > 0.3;
        card.visible = scale > 0.002;
        p.z = z;
    }
}

function hit(x, y, slop = 0) {
    let nearest = null,
        best = Infinity;
    for (const p of album) {
        if (!p.visible) continue;
        const dx = x - p.cx,
            dy = y - p.cy;
        const a = p.tilt;
        const d = Math.hypot(dx, dy) + p.z * 0.03;
        if (
            Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < p.width / 2 + slop &&
            Math.abs(dy * Math.cos(a) + dx * Math.sin(a)) < p.height / 2 + slop &&
            d < best
        ) {
            nearest = p;
            best = d;
        }
    }
    return nearest;
}

export function initPhotos(onChoose) {
    manualAction = onChoose;
    const canvas = renderer.domElement;
    let origin, swipe;
    canvas.addEventListener('pointerdown', (e) => {
        origin = e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
    });
    canvas.addEventListener('pointermove', (e) => {
        if (e.buttons) return;
        canvas.style.cursor = hit(e.clientX, e.clientY, 3) ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointercancel', () => (origin = null));
    canvas.addEventListener('pointerup', (e) => {
        if (!origin || Math.hypot(origin.x - e.clientX, origin.y - e.clientY) > 7) return;
        const p = hit(e.clientX, e.clientY, e.pointerType === 'touch' ? 14 : 5);
        if (p) {
            onChoose();
            openPhoto(album.indexOf(p), true);
        }
        origin = null;
    });
    $('viewer').addEventListener('pointerdown', (e) => {
        swipe = e.target.closest('button,#strip') ? null : { x: e.clientX, y: e.clientY };
    });
    $('viewer').addEventListener('pointerup', (e) => {
        if (!swipe) return;
        const d = e.clientX - swipe.x;
        if (Math.abs(d) > 48 && Math.abs(d) > Math.abs(e.clientY - swipe.y)) {
            onChoose();
            stepPhoto(d < 0 ? 1 : -1);
        } else if (Math.abs(d) < 7 && e.target === $('viewer')) {
            onChoose();
            closePhoto();
        }
        swipe = null;
    });
}

async function readImage(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
}

async function loadList(inputs, replace, asSample = false) {
    const token = ++generation;
    busy = true;
    let good = 0,
        failed = 0;
    for (const file of inputs) {
        if (token !== generation) return;
        const fileURL = typeof file !== 'string';
        const url = fileURL ? URL.createObjectURL(file) : file;
        try {
            // 串行解码，树上只使用缩略图。相册以原图显示，不打包或上传个人文件。
            const img = await readImage(url);
            if (token !== generation) {
                if (fileURL) URL.revokeObjectURL(url);
                return;
            }
            if (!good && replace) {
                closePhoto();
                disposeAll();
                sample = asSample;
            }
            const item = { url, fileURL };
            if (album.length < CONFIG.photos.visible) createCard(item, img);
            addThumbnail(img, album.length);
            album.push(item);
            good++;
            layout();
            img.removeAttribute('src');
        } catch {
            if (fileURL) URL.revokeObjectURL(url);
            failed++;
        }
    }
    if (token !== generation) return;
    busy = false;
    return { good, failed };
}
export async function loadInitialPhotos() {
    const token = generation;
    if (!window.EMBEDDED_PHOTOS) {
        try {
            const res = await fetch(CONFIG.preload.manifest, { cache: 'no-cache' });
            const names = res.ok ? await res.json() : [];
            if (token !== generation) return;
            if (Array.isArray(names) && names.length) {
                const list = names
                    .filter((n) => typeof n === 'string')
                    .slice(0, CONFIG.photos.maxCount)
                    .map((n) => './images/' + n);
                await loadList(list, true);
                if (photoCount() || token + 1 !== generation) return;
            }
        } catch {
            /* 允许省略清单 */
        }
    }
    if (generation === token || (!album.length && !busy)) await restoreSamples();
}
export async function restoreSamples() {
    const stats = await loadList(sampleURLs, true, true);
    if (stats && !stats.good) toast('示例图未载入，可添加自己的照片');
}

export async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []).filter(
        (f) => f.type.startsWith('image/') && f.type !== 'image/svg+xml',
    );
    event.target.value = '';
    if (!files.length) {
        toast('请选择浏览器能读取的照片，例如 JPG 或 PNG');
        return;
    }
    if (busy && !sample) {
        toast('上一批照片仍在载入');
        return;
    }
    const room = CONFIG.photos.maxCount - (sample ? 0 : album.length);
    if (room <= 0) {
        toast('相册已满，最多 120 张');
        return;
    }
    toast('正在载入 ' + Math.min(room, files.length) + ' 张照片…');
    const stats = await loadList(files.slice(0, room), sample);
    if (!stats) return;
    const skipped = files.length - stats.good;
    toast(
        '已添加 ' +
            stats.good +
            ' 张' +
            (skipped ? '，跳过 ' + skipped + ' 张（容量上限或格式不支持）' : ''),
    );
}

export async function openPhoto(index = 0, fromScene = false) {
    if (!album.length) {
        toast('还没有照片，请先添加');
        return;
    }
    const token = ++viewRequest;
    const i = ((index % album.length) + album.length) % album.length;
    const p = album[i];
    const img = $('enlarged');
    const opening = !showing();
    if (opening) lastFocus = document.activeElement;
    current = i;
    $('viewer').hidden = false;
    $('app').inert = true;
    document.body.classList.add('viewing');
    if (opening) {
        $('leave').focus({ preventScroll: true });
        $('picture').style.opacity = 0;
    }
    $('number').textContent =
        String(i + 1).padStart(2, '0') + '  /  ' + String(album.length).padStart(2, '0');
    highlight(i);
    $('previous').disabled = $('next-btn').disabled = album.length < 2;
    const preview = new Image();
    preview.src = p.url;
    try {
        await preview.decode();
    } catch {
        if (token === viewRequest) {
            closePhoto();
            toast('这张照片无法读取');
        }
        return;
    }
    if (token !== viewRequest) return;
    img.src = preview.src;
    // 让浏览器按原始宽高比做 contain 布局，脱离相机的世界坐标和 3D 灯光。
    img.style.aspectRatio = preview.naturalWidth + '/' + preview.naturalHeight;
    img.style.width =
        'min(' +
        preview.naturalWidth +
        'px, var(--fit-width, 100vw), calc(var(--fit-height, 100dvh) * ' +
        preview.naturalWidth / preview.naturalHeight +
        '))';
    const frame = $('picture');
    frame.style.opacity = 1;
    if (STATE.reduced) return;
    const ox = fromScene && p.visible ? p.cx - innerWidth / 2 : 0;
    const oy = fromScene && p.visible ? p.cy - innerHeight / 2 : 0;
    frame.getAnimations().forEach((a) => a.cancel());
    frame.animate(
        [
            {
                transform:
                    'translate(' +
                    ox +
                    'px,' +
                    oy +
                    'px) scale(' +
                    (opening ? (fromScene ? 0.15 : 0.79) : 0.96) +
                    ')',
                opacity: 0.18,
            },
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
        ],
        { duration: opening ? 530 : 245, easing: 'cubic-bezier(.16,.8,.25,1)' },
    );
}
export function stepPhoto(step) {
    openPhoto(current < 0 ? 0 : current + step);
}
export function closePhoto() {
    viewRequest++;
    if (!showing()) return;
    $('viewer').hidden = true;
    $('enlarged').removeAttribute('src');
    $('app').inert = false;
    document.body.classList.remove('viewing');
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
}

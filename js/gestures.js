import { CONFIG, STATE } from './config.js';
import { $, toast } from './utils.js';
import { stepPhoto, showing } from './photos.js';
import { setMode } from './demo.js';

const local = window.GESTURE_ROOT;
const base = local || 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
const model = local
    ? local + '/hand_landmarker.task'
    : 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let epoch = 0,
    detector = null,
    stream = null,
    lastFrame = -1,
    errors = 0;
let candidate = '',
    since = 0,
    accepted = '';
const btn = $('camera-btn'),
    video = $('webcam');
export function disableCamera() {
    epoch++;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    detector?.close();
    detector = null;
    STATE.hand.detected = false;
    accepted = candidate = '';
    lastFrame = -1;
    errors = 0;
    $('webcam-wrapper').hidden = true;
    btn.setAttribute('aria-pressed', 'false');
    btn.querySelector('span').textContent = '手势控制';
}
export async function toggleCamera() {
    if (btn.getAttribute('aria-pressed') === 'true') {
        disableCamera();
        return;
    }
    const token = ++epoch;
    btn.setAttribute('aria-pressed', 'true');
    btn.querySelector('span').textContent = '加载中…';
    toast('正在加载手势模型，需要联网。再次点击可取消');
    try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error('无法访问摄像头');
        const { FilesetResolver, HandLandmarker } = await import(
            local ? local + '/vision_bundle.mjs' : base + '/+esm'
        );
        if (token !== epoch) return;
        const vision = await FilesetResolver.forVisionTasks(base + '/wasm');
        if (token !== epoch) return;
        const task = await HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: model, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: 1,
        });
        if (token !== epoch) {
            task.close();
            return;
        }
        detector = task;
        const device = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
        });
        if (token !== epoch) {
            device.getTracks().forEach((t) => t.stop());
            return;
        }
        stream = device;
        video.srcObject = device;
        await video.play();
        if (token !== epoch) return;
        $('webcam-wrapper').hidden = false;
        btn.querySelector('span').textContent = '关闭手势';
        $('status-info').textContent = '请伸出手';
        const tick = () => {
            if (epoch !== token) return;
            if (
                video.readyState >= 2 &&
                lastFrame !== video.currentTime &&
                !STATE.playing &&
                !$('help-panel').open
            ) {
                lastFrame = video.currentTime;
                try {
                    processHand(detector.detectForVideo(video, performance.now()).landmarks?.[0]);
                    errors = 0;
                } catch {
                    if (++errors >= 24) {
                        disableCamera();
                        toast('手势识别已中断，可继续触控或拖动');
                        return;
                    }
                }
            }
            requestAnimationFrame(tick);
        };
        tick();
    } catch (e) {
        if (token !== epoch) return;
        disableCamera();
        toast('手势未开启，请检查网络和摄像头权限。鼠标和触屏仍可使用');
    }
}
window.addEventListener('pagehide', disableCamera);

function processHand(lm) {
    const g = CONFIG.gestures,
        hand = STATE.hand;
    const distance = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    const length = lm ? distance(9, 0) : 0;
    if (length < g.minHandSize) {
        hand.detected = false;
        candidate = accepted = '';
        $('status-info').textContent = '未检测到手';
        return;
    }
    hand.detected = true;
    hand.x = (0.5 - lm[9].x) * 2;
    hand.y = (lm[9].y - 0.5) * 2;
    const extension = [8, 12, 16, 20].reduce((s, i) => s + distance(i, 0), 0) / (4 * length);
    const pinch = distance(4, 8) / length;
    $('debug-info').textContent = extension.toFixed(2) + ' · ' + pinch.toFixed(2);
    const next =
        extension < g.fistExtensionRatio
            ? 'TREE'
            : pinch < g.pinchRatio
              ? 'FOCUS'
              : extension > g.openExtensionRatio
                ? 'SCATTER'
                : '';
    const now = performance.now();
    if (next !== candidate) {
        candidate = next;
        since = now;
        return;
    }
    if (now - since < 140 || accepted === next) return;
    accepted = next;
    if (!next) return;
    if (next === 'FOCUS') stepPhoto(1);
    else if (showing() || STATE.mode !== next) setMode(next);
    $('status-info').textContent = {
        TREE: '握拳 · 圣诞树',
        SCATTER: '张开 · 星云',
        FOCUS: '捏合 · 相册',
    }[next];
}

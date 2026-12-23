// 粒子数、相册限制和手势阈值。视频预览和手势推理只在用户开启后启动。
export const CONFIG = {
    quality: {
        high: { count: 950, dustCount: 7100, snowCount: 650, pixelRatio: 2, needles: 1 },
        medium: { count: 700, dustCount: 4400, snowCount: 430, pixelRatio: 1.5, needles: 0.7 },
        low: { count: 440, dustCount: 2700, snowCount: 260, pixelRatio: 1.25, needles: 0.48 },
    },
    particles: { treeHeight: 22, treeRadius: 8.8 },
    camera: { z: 50, minDistance: 24, maxDistance: 115 },
    photos: { maxCount: 120, visible: 10, thumbSize: 384 },
    preload: { manifest: './images/manifest.json' },
    gestures: {
        fistExtensionRatio: 1.45,
        openExtensionRatio: 1.75,
        pinchRatio: 0.35,
        minHandSize: 0.035,
    },
};
export const STATE = {
    mode: 'TREE',
    spread: 0,
    hand: { detected: false, x: 0, y: 0 },
    userControllingCamera: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    playing: false,
    time: 0,
};
export function applyQuality() {
    const forced = new URLSearchParams(location.search).get('quality');
    const phone = matchMedia('(pointer:coarse)').matches;
    const auto =
        (navigator.hardwareConcurrency || 4) <= 4
            ? 'low'
            : phone || innerWidth < 700
              ? 'medium'
              : 'high';
    const tier = Object.hasOwn(CONFIG.quality, forced) ? forced : auto;
    Object.assign(CONFIG.particles, CONFIG.quality[tier]);
    return tier;
}

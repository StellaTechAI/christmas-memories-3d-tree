// Build a self-contained static site. No private images or third-party runtime requests.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
const out = 'dist/site';
const vision = 'node_modules/@mediapipe/tasks-vision';
const version = JSON.parse(readFileSync(vision + '/package.json', 'utf8')).version;
const runtime = 'vision-' + version;
const modelUrl =
    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const modelFile = 'dist/hand_landmarker.task';
const hash = (buf) => createHash('sha256').update(buf).digest('hex');
async function readModel() {
    if (existsSync(modelFile)) return readFileSync(modelFile);
    const res = await fetch(modelUrl);
    if (!res.ok) throw new Error('Model download failed (' + res.status + ')');
    return Buffer.from(await res.arrayBuffer());
}
const model = await readModel();
if (hash(model) !== 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1')
    throw new Error('Unexpected hand landmark model, check the source and version.');
writeFileSync(modelFile, model);
function emit(name, contents, compress = true) {
    const target = out + '/' + name;
    mkdirSync(target.substring(0, target.lastIndexOf('/')), { recursive: true });
    writeFileSync(target, contents);
    if (!compress) return;
    const gz = gzipSync(contents, { level: 9 });
    const br = brotliCompressSync(contents, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } });
    writeFileSync(target + '.gz', gz);
    writeFileSync(target + '.br', br);
}
function asset(src, compress = true) {
    const data = readFileSync(src);
    const name = 'static/' + hash(data).slice(0, 16) + '-' + src.split('/').at(-1);
    emit(name, data, compress);
    return './' + name;
}
const pictures = Array.from({ length: 8 }, (_, i) => asset('assets/demo/' + (i + 1) + '.jpg', false));
const font = asset('assets/GreatVibes.ttf');
const js = asset('dist/bundle.js');
const css = readFileSync('css/style.css', 'utf8').replace('../assets/GreatVibes.ttf', font);
const html = readFileSync('index.html', 'utf8')
    .replace('<link rel="stylesheet" href="css/style.css">', () => '<style>' + css + '</style>')
    .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
    .replace(
        '<script type="module" src="js/main.js"></script>',
        () =>
            '<script>window.EMBEDDED_PHOTOS=' +
            JSON.stringify(pictures) +
            // Dynamic imports run from the bundle in static/. Resolve the model directory from the page.
            ';window.GESTURE_ROOT=new URL("./' +
            runtime +
            '",document.baseURI).href;</script>\n<script src="' +
            js +
            '"></script>',
    );
if (!html.includes('window.GESTURE_ROOT') || html.includes('type="importmap"'))
    throw Error('Site template mismatch');
emit('index.html', html);
emit(runtime + '/hand_landmarker.task', model);
for (const name of [
    'vision_bundle.mjs',
    'wasm/vision_wasm_internal.js',
    'wasm/vision_wasm_internal.wasm',
    'wasm/vision_wasm_nosimd_internal.js',
    'wasm/vision_wasm_nosimd_internal.wasm',
]) {
    emit(runtime + '/' + name, readFileSync(vision + '/' + name));
}
emit(
    'credits.txt',
    [
        'LICENSE',
        'assets/THREE-LICENSE.txt',
        'assets/OFL.txt',
        'assets/MEDIAPIPE-LICENSE.txt',
        'assets/demo/sources.txt',
    ]
        .map((name) => readFileSync(name, 'utf8'))
        .join('\n\n') + '\nSource: https://github.com/StellaTechAI/christmas-memories-3d-tree\n',
);

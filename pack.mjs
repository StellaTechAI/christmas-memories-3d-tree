// 仅打包内置示例，不将 images 里的私人照片写入分享文件。
import { readFileSync, writeFileSync } from 'node:fs';
const read = (path) => readFileSync(path, 'utf8');
const embed = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64');
const photos = Array.from({ length: 8 }, (_, i) =>
    embed('assets/demo/' + (i + 1) + '.jpg', 'image/jpeg'),
);
const css = read('css/style.css').replace(
    '../assets/GreatVibes.ttf',
    embed('assets/GreatVibes.ttf', 'font/ttf'),
);
const bundle = read('dist/bundle.js').replaceAll('</script', '<\\/script');
const credits = ['LICENSE', 'assets/THREE-LICENSE.txt', 'assets/OFL.txt', 'assets/demo/sources.txt']
    .map(read)
    .join('\n\n')
    .replaceAll('--', '—');
const script =
    '<!--\nAdapted from https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo\n' +
    credits +
    '\n-->\n<script>window.EMBEDDED_PHOTOS=' +
    JSON.stringify(photos) +
    ';\n' +
    bundle +
    '\n</script>';
const source = read('index.html')
    .replace(/<link rel="stylesheet" href="css\/style.css"\s*\/?>/, () => '<style>' + css + '</style>')
    .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
    .replace('<script type="module" src="js/main.js"></script>', () => script);
if (
    !source.includes('window.EMBEDDED_PHOTOS=') ||
    source.includes('src="js/main.js"') ||
    source.includes('href="css/style.css"')
)
    throw new Error('单文件打包未完成，请核对入口。');
writeFileSync('dist/圣诞留影.html', source);

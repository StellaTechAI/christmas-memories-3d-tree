import { renderer, scene, camera } from './scene.js';
import { updateParticles } from './particle.js';
import { toast } from './utils.js';

export async function saveImage() {
    const gl = renderer.domElement;
    const canvas = document.createElement('canvas');
    const size = [gl.clientWidth, gl.clientHeight];
    const ratio = renderer.getPixelRatio();
    const factor = 3840 / Math.max(...size);
    try {
        renderer.setPixelRatio(factor);
        updateParticles();
        renderer.render(scene, camera);
        canvas.width = gl.width;
        canvas.height = gl.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(gl, 0, 0);
        const font = canvas.height * Math.min(0.086, (canvas.width / canvas.height) * 0.132);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe3a8';
        ctx.font = font + 'px Vibes, serif';
        ctx.shadowColor = '#ffc2588c';
        ctx.shadowBlur = font * 0.3;
        ctx.fillText('Merry Christmas', canvas.width / 2, canvas.height * 0.111);
    } finally {
        renderer.setPixelRatio(ratio);
        updateParticles();
        renderer.render(scene, camera);
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw Error('PNG encoding failed');
    const link = document.createElement('a');
    link.download = 'Christmas-Memories-' + Date.now() + '.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    toast('已生成 ' + canvas.width + ' × ' + canvas.height + ' 图片');
}

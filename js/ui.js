import { $, toast } from './utils.js';
import { STATE } from './config.js';
import {
    initPhotos,
    showing,
    closePhoto,
    stepPhoto,
    openPhoto,
    photoIndex,
    handleImageUpload,
    restoreSamples,
} from './photos.js';
import { setMode, play, stop } from './demo.js';
import { toggleCamera } from './gestures.js';
import { resetCamera } from './scene.js';
import { saveImage } from './capture.js';

function toggleMenu(open) {
    $('import-options').hidden = !open;
    $('upload').setAttribute('aria-expanded', open);
}
export function initUI() {
    initPhotos(stop);
    $('tree-btn').onclick = () => {
        stop();
        setMode('TREE');
    };
    $('scatter-btn').onclick = () => {
        stop();
        setMode('SCATTER');
    };
    $('gallery-btn').onclick = () => {
        stop();
        openPhoto(Math.max(0, photoIndex()));
    };
    $('leave').onclick = () => {
        stop();
        closePhoto();
    };
    $('previous').onclick = () => {
        stop();
        stepPhoto(-1);
    };
    $('next-btn').onclick = () => {
        stop();
        stepPhoto(1);
    };
    $('auto').onclick = () => play(!STATE.playing);
    $('help-btn').onclick = () => {
        stop();
        $('help-panel').showModal();
    };
    $('dismiss').onclick = () => $('help-panel').close();
    $('reset').onclick = () => {
        resetCamera();
        setMode('TREE');
        $('help-panel').close();
    };
    $('camera-btn').onclick = () => {
        stop();
        toggleCamera();
    };
    $('upload').onclick = () => {
        stop();
        toggleMenu($('import-options').hidden);
    };
    $('restore').onclick = () => {
        toggleMenu(false);
        restoreSamples();
    };
    $('choose-folder').hidden = !('webkitdirectory' in $('folder-input'));
    for (const type of ['file', 'folder']) {
        $(type + '-input').onchange = handleImageUpload;
        $(type === 'file' ? 'choose-files' : 'choose-folder').onclick = () => {
            toggleMenu(false);
            $(type + '-input').click();
        };
    }
    document.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('#import')) toggleMenu(false);
    });
    $('save-btn').onclick = async () => {
        $('save-btn').disabled = true;
        try {
            await saveImage();
        } catch {
            toast('保存失败，请稍后重试');
        } finally {
            $('save-btn').disabled = false;
        }
    };
    window.addEventListener('keydown', (e) => {
        if (
            e.altKey ||
            e.metaKey ||
            e.ctrlKey ||
            $('help-panel').open ||
            e.target instanceof HTMLInputElement
        )
            return;
        const key = e.key.toLowerCase();
        if (key === 'escape') {
            stop();
            closePhoto();
            toggleMenu(false);
            document.body.classList.remove('ui-hidden-all');
        } else if (showing()) {
            if (key === 'arrowleft' || key === 'arrowright') {
                stop();
                stepPhoto(key === 'arrowleft' ? -1 : 1);
            }
            if (key === 'tab') {
                const buttons = [
                    ...$('viewer').querySelectorAll('button:not(:disabled):not([tabindex="-1"])'),
                ];
                const idx = buttons.indexOf(document.activeElement);
                e.preventDefault();
                buttons[(idx + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
            }
        } else {
            if (key === 't' || key === 's') {
                stop();
                setMode(key === 't' ? 'TREE' : 'SCATTER');
            }
            if (key === 'h') document.body.classList.toggle('ui-hidden-all');
            if (key === 'd') document.body.classList.toggle('debug-visible');
            if (key === 'p') $('gallery-btn').click();
        }
    });
}

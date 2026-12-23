<div align="center">

# Christmas Memories · A Gesture-Controlled 3D Tree

**圣诞留影 · 用手势控制的 3D 圣诞树**

把照片挂上会下雪的圣诞树，张开手掌，让它们在星光中散开。  
Hang your photos on a snowy Christmas tree. Open your hand to scatter them among the stars.

**[在线体验 · Live demo](https://christmas.stella.net.cn/)**　·　[自动播放 · Autoplay](https://christmas.stella.net.cn/?demo=1)　·　[下载单文件版 · Download HTML](https://github.com/StellaTechAI/christmas-memories-3d-tree/raw/refs/heads/main/docs/index.html)

[https://christmas.stella.net.cn](https://christmas.stella.net.cn/)　·　[备用演示 · Mirror](https://stellatechai.github.io/christmas-memories-3d-tree/)

[![圣诞树 · Christmas tree](assets/tree-preview.png)](https://christmas.stella.net.cn/)

</div>

## 快速体验 · Quick start

1. 打开演示，点「添加照片」或手机左下角的 **＋**。第一批照片替换示例，之后可继续添加。  
   Open the demo and choose **添加照片** or tap **＋** on mobile. Your first selection replaces the examples. Later selections add to the album.
2. 拖动旋转，滚轮或双指缩放。点「星云」展开照片，点相框放大，滑动或点缩略图翻页。  
   Drag to rotate, then scroll or pinch to zoom. Select **星云** to spread out the photos. Tap a frame to enlarge it, then swipe or choose a thumbnail.
3. 点右上角下载按钮，保存一张不含操作界面的 PNG。长边为 3840 像素，画幅随窗口变化。  
   Use the download button in the top right to save a PNG without the controls. The image keeps the window’s aspect ratio and measures 3840 pixels on the longer side.

[![星云相册 · Photo galaxy](assets/galaxy-preview.png)](https://christmas.stella.net.cn/?demo=1)

## 交互 · Controls

| 操作 · Input | 中文 | English |
| --- | --- | --- |
| ✊ / T | 握拳聚成树 | Make a fist to bring the tree back together. |
| 🖐️ / S | 张开手掌散成星云，移动手掌旋转 | Open your hand to scatter the tree. Move your hand to rotate the scene. |
| 🤏 / P | 捏合看照片，松开再捏合换下一张。P 打开相册 | Pinch to view a photo. Release and pinch again to advance. P opens the album. |
| ← / → | 上一张、下一张 | Previous or next photo |
| H / Esc | H 隐藏或显示界面，Esc 退出相册或自动播放 | H toggles the controls. Esc closes the album or stops autoplay. |
| ▶ | 循环播放树形、星云和照片，每轮换一张 | Cycle through the tree, galaxy and a different photo each round. |

手势默认关闭。点右上角的手掌按钮，允许使用摄像头即可体验。再次点击可关闭。鼠标和触屏操作无需摄像头。  
Gestures are off by default. Select the hand icon and grant camera access to enable them. Select it again to stop. Mouse and touch controls work without a camera.

## 照片与隐私 · Photos and privacy

- 浏览器在本地读取照片、生成缩略图、绘制场景并识别手势。应用不会上传所选照片或摄像头画面。  
  The browser reads your files, makes thumbnails, renders the scene and tracks your hand locally. The app never uploads your photos or camera frames.
- 导入的照片只在当前页面有效。刷新或关闭页面后需重新选择。分享网址或单文件版时，其他人看到的是示例图。  
  Your selection lasts for the current page only. Reloading or closing it clears the album. Sharing the URL or HTML file shares the examples, not your personal photos.
- 相册最多容纳 120 张照片。树形和星云使用前 10 张的缩略图，可通过相册浏览全部照片。  
  Import up to 120 photos. The tree and galaxy use thumbnails of the first 10. The album lets you browse the entire selection.

## 本地运行 · Run locally

下载单文件版后用支持 WebGL 的浏览器打开。场景和照片浏览可离线使用。单文件版的手势功能需要联网，部分浏览器要求通过 HTTPS 或 localhost 访问摄像头。  
Open the downloaded HTML in a WebGL browser. The scene and album work offline. Gestures in the single-file version require a connection, and some browsers require HTTPS or localhost for camera access.

开发时在项目根目录启动静态服务，然后访问 [localhost](http://127.0.0.1:8000/)。源码入口通过 CDN 加载 Three.js。  
For development, run a static server from the project root and open [localhost](http://127.0.0.1:8000/). The development page loads Three.js from a CDN.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

可添加 `?demo=1` 自动播放，或用 `?quality=low`、`?quality=medium`、`?quality=high` 指定画质。  
Use `?demo=1` for autoplay. Choose a rendering preset with `?quality=low`, `?quality=medium` or `?quality=high`.

## 构建与部署 · Build and deploy

使用 Node.js 18 或更高版本，在项目根目录运行以下命令。  
Use Node.js 18 or later and run these commands from the project root.

```sh
npm ci
npm run build
npm run build:site
```

| 命令 · Command | 中文 | English |
| --- | --- | --- |
| `npm run build` | 生成单文件版 `dist/圣诞留影.html` | Builds the standalone HTML file. |
| `npm run build:site` | 生成 `dist/site/`，包含本地手势模型、WebAssembly、图片、字体和预压缩资源 | Builds a static site with same-origin gesture models, WebAssembly, photos, fonts and precompressed assets. |

正式演示使用独立的 HTTPS 静态站点。首次构建时需下载模型，也可预先将[模型文件](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)放到 `dist/hand_landmarker.task`。部署时仅发布 `dist/site/`。GitHub Pages 备用演示使用 `docs/index.html`。  
The live demo runs on a standalone HTTPS static host. The first site build downloads the [hand model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) unless you place it at `dist/hand_landmarker.task` first. Deploy only `dist/site/`. The GitHub Pages mirror uses `docs/index.html`.

## 许可与致谢 · License and credits

本项目基于 [Timo8848 的 Grand Luxury Tree](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) 改编。项目代码以 [MIT 许可](LICENSE) 开源，保留原作版权声明。  
Adapted from [Grand Luxury Tree by Timo8848](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo). The project code is available under the [MIT License](LICENSE), with the original copyright notice retained.

第三方资源适用各自的许可。  
Third-party assets retain their respective licenses.

[Three.js](assets/THREE-LICENSE.txt) · [MediaPipe](assets/MEDIAPIPE-LICENSE.txt) · [Great Vibes](assets/OFL.txt) · [Unsplash 示例照片 · Sample photo sources](assets/demo/sources.txt)

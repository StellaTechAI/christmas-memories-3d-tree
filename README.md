# 圣诞留影

[在线体验](https://weiyifeng.github.io/christmas-memories/) · [自动播放](https://weiyifeng.github.io/christmas-memories/?demo=1) · [下载单文件版](https://github.com/weiyifeng/christmas-memories/raw/refs/heads/main/docs/index.html)

在松枝和金色灯带间挂上自己的照片，用鼠标、触屏或手势，把圣诞树变成星云相册。

基于 [Grand Luxury Tree](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo/tree/d5e6ebfe8409161fa7d8ba7cbac501151a5f5b61) 的本地改版。保留原作 MIT 许可与版权信息。

## 打开与操作

下载并用浏览器打开单文件版（仓库中的 `docs/index.html`，也可以保存为「圣诞留影.html」）。这个文件已经包含 Three.js、英文字体和 8 张示例图。旋转、触屏、照片浏览、自动播放和保存图片均可离线使用。需要支持 WebGL 的浏览器。

- 拖动旋转，滚轮或双指缩放。右上方问号可恢复初始视角。
- 点「添加照片」或手机左下角的加号，可选照片或文件夹。第一批成功导入的照片会替换示例，后续批次追加。点同一菜单中的「恢复示例照片」可以重置。浏览器需能解码所选图片，建议使用 JPG、PNG 或 WebP。
- 照片仅在当前页面处理。刷新或关闭页面会清除本次导入，不会改动原文件。发送 HTML 给别人时，他们看到的仍是内置示例。
- 相册最多 120 张，树形与星云同时展示前 10 张中的可见照片。点相框或「相册」查看全部，点底部缩略图跳转，左右滑动或按方向键翻页，点空白处退出。
- 右下角播放键循环展示树形 6 秒、星云 5 秒、照片 4 秒，每轮换一张。通过右上方下载按钮导出不含操作按钮的 PNG，长边为 3840 像素，比例跟随窗口。
- 快捷键 T 聚树，S 星云，P 相册，H 隐藏界面，Esc 返回并停止自动播放，D 查看手势数据。

## 手势控制

手势默认关闭。点击右上角手掌按钮才会联网加载 MediaPipe 和模型，并请求摄像头权限。再次点击可以关闭。若浏览器限制本地文件使用摄像头，使用下方的本地服务或 HTTPS 打开。没有摄像头时可使用触屏和鼠标。

握拳聚树，张开手掌散开并随手移动旋转。捏合拇指与食指进入照片，松开再捏合可换下一张。识别需稳定约 140 毫秒。手势推理在设备上完成。

## 修改源码

在此目录执行以下命令，然后打开 [本地项目](http://127.0.0.1:8000/)。源码入口通过 CDN 加载 Three.js，需要联网。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

- [自动演示](http://127.0.0.1:8000/?demo=1) 隐藏操作界面。可加 `?quality=low`、`?quality=medium` 或 `?quality=high` 指定画质。
- 在 `images/manifest.json` 中填写放入同目录的照片文件名数组，可预设本地相册。清单与私人照片不会打入独立版。部署静态站点前请检查发布目录，以免公开私人文件。
- 树形、灯带、挂饰在 `js/tree.js`，粒子与散开轨迹在 `js/particle.js`，星空和雪在 `js/sky.js`、`js/snow.js`。相册、取景与导入由 `js/photos.js` 管理，阈值和画质在 `js/config.js`。

重新生成独立版需要 Node.js 和 npm。在本目录运行下列命令后打开 `dist/圣诞留影.html`。

```sh
npm install
npm run build
```

## 发布静态站点

GitHub Pages 从 `main` 分支的 `docs/` 发布。修改源码后运行 `npm run build`，将 `dist/圣诞留影.html` 复制为 `docs/index.html`，再提交更新。只发布内置示例，私人照片请勿提交。

## 资源

原作许可见 [LICENSE](LICENSE)。Three.js r160 许可见 [THREE-LICENSE.txt](assets/THREE-LICENSE.txt)。手势使用 MediaPipe Tasks Vision 0.10.3。Great Vibes 字体附 [OFL 许可](assets/OFL.txt)。8 张示例图来自 Unsplash，原图链接按相册顺序列在 [sources.txt](assets/demo/sources.txt)。

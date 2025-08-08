## SandTalk — 手势交互流沙 Demo

基于 MediaPipe Tasks Vision 手部关键点识别与简易“落沙”元胞自动机的浏览器交互小实验：对着摄像头做“拇指与食指捏合”手势，即可在画面上方“撒出彩色流沙”。

### 功能亮点
- **实时手势识别**：使用 MediaPipe Hands（Tasks Vision）检测手部关键点。
- **捏合触发**：拇指尖与食指尖距离低于阈值时在对应位置生成“沙粒”。
- **高性能渲染**：在低分辨率网格上进行物理更新，并以全屏 Canvas 叠加在摄像头视频上。

### 目录结构
```
SandTalk/
  ├─ index.html
  ├─ main.js
  └─ models/
      └─ hand_landmarker.task
```

### 运行环境与前置条件
- 操作系统：Windows/macOS/Linux（本项目在 Windows 10 上测试）
- 浏览器：Chrome/Edge 版本 114+（需支持 `getUserMedia` 与 ESM）
- 设备：带摄像头
- 网络：默认通过 `jsdelivr` 加载 MediaPipe 的 WASM 与脚本，建议可访问外网；若网络受限，见下文“常见问题”。
- 安全上下文要求：摄像头仅在 HTTPS 或 `localhost` 上可用，故请通过本地 HTTP 服务访问页面，勿直接用 `file://` 打开。

### 快速开始（启动步骤）
在项目根目录 `SandTalk` 下启动一个本地 HTTP 服务，并用浏览器打开 `http://localhost:<端口>/`：

1) 使用 Node（推荐，需已安装 Node.js）
```
npx http-server . -p 5173 --cors
```
然后访问：`http://localhost:5173/`

2) 使用 Python（任一 3.x 版本）
```
python -m http.server 5173
```
然后访问：`http://localhost:5173/`

3) 使用 VS Code Live Server（扩展）
- 在 VS Code 打开项目根目录，右键 `index.html` → Open with Live Server。

首次进入页面浏览器会弹出摄像头权限请求，请选择“允许”。

### 使用说明
- 对着摄像头，做“拇指与食指捏合”动作，即可在手指处看到彩色“流沙”生成与下落。
- 画面镜像：页面中视频默认做了水平镜像（便于“像照镜子”一样交互）。如不需要，可在 `index.html` 的样式中注释或移除 `video#cam { transform: scaleX(-1); }`。

### 常见问题与排错
- 无法调用摄像头/浏览器提示不安全上下文：
  - 请确保通过 `http://localhost:...` 打开页面，勿直接双击 `index.html`（`file://`）。
- 页面空白或控制台报错，指向 CDN 加载失败：
  - 这是 MediaPipe 依赖从 `jsdelivr` 加载失败。解决：
    - 连接可访问外网的网络；或
    - 使用代理/镜像；或
    - 将 `@mediapipe/tasks-vision` 的 wasm 与脚本下载并在本地以静态资源方式提供，然后把 `main.js` 中的 `FilesetResolver.forVisionTasks(...)` 的 URL 改为本地路径。 
- 模型文件 404：
  - 请确认 `models/hand_landmarker.task` 存在（项目已内置）。如移动了文件，需同步更新 `main.js` 中 `modelAssetPath` 的相对路径（当前为 `./models/hand_landmarker.task`）。
- 性能偏低：
  - 可在 `main.js` 中调小 `GRID_W/GRID_H` 或将 `stepSand(3)` 的迭代次数降低为 `2`。
- 画面左右相反：
  - 去掉 `index.html` 视频样式中的 `transform: scaleX(-1)`。

### 技术要点
- 动态按 URL 导入：`@mediapipe/tasks-vision@0.10.14`
- 本地模型：`models/hand_landmarker.task`
- 浏览器 API：`navigator.mediaDevices.getUserMedia`、`CanvasRenderingContext2D`、`requestAnimationFrame`

### 许可
未显式声明许可证。如需开源发行，建议补充开源许可证（例如 MIT）。



// 手势交互流沙 Demo（基于 MediaPipe Tasks Vision 手部关键点 + 简易落沙元胞自动机）

// 依赖按需通过 ESM 按 URL 加载（cdn.jsdelivr），避免本地构建配置
// 注意：国内网络可能需要科学网络；也可以把资源下载到本地改成本地路径

const video = document.getElementById('cam');
const overlay = document.getElementById('overlay');
const ctx = overlay.getContext('2d');
const hudEl = document.getElementById('status');

// 低分辨率沙子网格提高性能
const GRID_W = 190;
const GRID_H = 130;
// 栅格存 hue（0 空，1..360 为色相），更彩色
const grid = new Uint16Array(GRID_W * GRID_H);

// 预计算 0..359 的 HSL 颜色字符串（高饱和+高亮更“魔法”）
const hueTable = Array.from({ length: 360 }, (_, h) => `hsl(${h}, 95%, 60%)`);

function emitSand(gx, gy, count = 34) {
  for (let i = 0; i < count; i++) {
    const x = gx + ((Math.random() * 8 - 4) | 0);
    const y = gy + ((Math.random() * 4 - 2) | 0);
    if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
      const hue = (performance.now() / 20 + (x * 3 + y * 5)) % 360; // 随时间和位置变化
      grid[y * GRID_W + x] = 1 + (hue | 0);
    }
  }
}

// 物理化：给每个格子一个竖直速度 vy，vy 受到重力加速度影响，按速度执行多步位移
const vyGrid = new Float32Array(GRID_W * GRID_H);
const GRAVITY = 0.35;    // 重力加速度（像素格/帧^2）
const MAX_VY = 5.0;      // 终端速度上限
const SLIDE_PROB = 0.22; // 侧向滚落几率（越大越松散）
const FRICTION = 0.5;    // 斜滑时速度保留系数

function stepSand(iterations = 1) {
  for (let k = 0; k < iterations; k++) {
    for (let y = GRID_H - 2; y >= 0; y--) {
      const row = y * GRID_W;
      for (let x = 0; x < GRID_W; x++) {
        const i = row + x;
        const t = grid[i];
        if (t === 0) continue;

        // 更新速度
        let vy = Math.min(MAX_VY, vyGrid[i] + GRAVITY);
        let steps = Math.max(1, vy | 0); // 至少尝试一步
        let cx = x, cy = y, idx = i;
        let moved = false;
        while (steps-- > 0) {
          const downIdx = idx + GRID_W;
          if (cy < GRID_H - 1 && grid[downIdx] === 0) {
            // 直落一格
            grid[downIdx] = grid[idx]; grid[idx] = 0;
            vyGrid[downIdx] = vy; vyGrid[idx] = 0;
            cy += 1; idx = downIdx; moved = true; continue;
          }
          // 斜向滑动
          const leftFirst = ((cx ^ cy ^ k) & 1) === 1;
          const dl = downIdx - 1; const dr = downIdx + 1;
          if (leftFirst) {
            if (cx > 0 && grid[dl] === 0) {
              grid[dl] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[dl] = vy; vyGrid[idx] = 0;
              cx -= 1; cy += 1; idx = dl; moved = true; continue;
            }
            if (cx < GRID_W - 1 && grid[dr] === 0) {
              grid[dr] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[dr] = vy; vyGrid[idx] = 0;
              cx += 1; cy += 1; idx = dr; moved = true; continue;
            }
          } else {
            if (cx < GRID_W - 1 && grid[dr] === 0) {
              grid[dr] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[dr] = vy; vyGrid[idx] = 0;
              cx += 1; cy += 1; idx = dr; moved = true; continue;
            }
            if (cx > 0 && grid[dl] === 0) {
              grid[dl] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[dl] = vy; vyGrid[idx] = 0;
              cx -= 1; cy += 1; idx = dl; moved = true; continue;
            }
          }
          // 表面横向滚落（不降低高度但更松散）
          if (Math.random() < SLIDE_PROB) {
            if (cx > 0 && grid[idx - 1] === 0 && grid[dl] !== 0) {
              grid[idx - 1] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[idx - 1] = vy; vyGrid[idx] = 0;
              cx -= 1; idx = idx - 1; moved = true; continue;
            }
            if (cx < GRID_W - 1 && grid[idx + 1] === 0 && grid[dr] !== 0) {
              grid[idx + 1] = grid[idx]; grid[idx] = 0;
              vy *= FRICTION; vyGrid[idx + 1] = vy; vyGrid[idx] = 0;
              cx += 1; idx = idx + 1; moved = true; continue;
            }
          }
          // 被阻挡，停止
          vy = 0; vyGrid[idx] = 0;
          break;
        }
        // 如果没移动但有残余速度，衰减以避免震荡
        if (!moved && vyGrid[idx] > 0) vyGrid[idx] *= 0.2;
      }
    }
  }
}

// 画网格到全屏 canvas
function renderSand() {
  const { width, height } = overlay;
  const scaleX = width / GRID_W;
  const scaleY = height / GRID_H;
  const scale = Math.min(scaleX, scaleY);
  const offsetX = (width - GRID_W * scale) / 2;
  const offsetY = (height - GRID_H * scale) / 2;

  // 背景透明，叠加在视频上
  ctx.clearRect(0, 0, width, height);
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const t = grid[y * GRID_W + x];
      if (t === 0) continue;
      const hue = (t - 1) % 360;
      ctx.fillStyle = hueTable[hue];
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, scale, scale);
    }
  }
}

// MediaPipe Hands (Tasks Vision) 加载
let handLandmarker; // 实例
let lastVideoTime = -1;
let results = null;
let debugPinch = 0;

async function initHands() {
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
  const { FilesetResolver, HandLandmarker } = vision;
  const filesetResolver = await FilesetResolver.forVisionTasks(
    // 使用官方托管模型
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );
  handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      // 改为本地模型以避免外网 404
      modelAssetPath: './models/hand_landmarker.task',
    },
    numHands: 1,
    runningMode: 'VIDEO',
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.5,
  });
}

// 简易手势：拇指指尖与食指指尖距离小于阈值 + 手掌朝下（用几个点的 y 比较粗略判断）
function isPourGesture(landmarks) {
  if (!landmarks || landmarks.length === 0) return false;
  const lms = landmarks[0];
  const t4 = lms[4];
  const t8 = lms[8];
  const dx = t4.x - t8.x;
  const dy = t4.y - t8.y;
  const dist = Math.hypot(dx, dy);
  debugPinch = dist;
  // 放宽阈值；并加入时间稳定器（在主循环里用）
  const pinch = dist < 0.065;
  return pinch;
}

// 视频尺寸与画布自适应
function resizeCanvases() {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return;
  overlay.width = w;
  overlay.height = h;
}

// 摄像头
async function initCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
  video.srcObject = stream;
  await video.play();
  resizeCanvases();
}

// 主循环
function loop() {
  requestAnimationFrame(loop);
  if (!handLandmarker) return;

  const now = video.currentTime;
  if (lastVideoTime === now) {
    // Safari 某些情况下 currentTime 不更新，继续渲染也无妨
  }
  lastVideoTime = now;

  results = handLandmarker.detectForVideo(video, Date.now());
  const lms = results?.landmarks?.[0];

  // 将手指坐标映射到沙子网格，并在捏合时生成沙
  const pouring = lms && isPourGesture(results.landmarks);
  if (pouring) {
    const tip = lms[8]; // 食指尖
    // 归一化 [0,1] -> 网格坐标；注意视频做了镜像，x 也镜像一下
    const gx = Math.floor((1 - tip.x) * GRID_W);
    const gy = Math.floor(tip.y * GRID_H);
    emitSand(gx, gy, 30);
  }

  // 物理若干次更新提高效果
  stepSand(3);
  renderSand();

  // 调试可视化：画关键点与捏合距离
  if (lms) {
    ctx.save();
    ctx.strokeStyle = 'rgba(30,200,30,0.9)';
    ctx.fillStyle = 'rgba(30,200,30,0.9)';
    ctx.lineWidth = 2;
    for (const p of lms) {
      const x = (1 - p.x) * overlay.width;
      const y = p.y * overlay.height;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // 画捏合线
    const p4 = lms[4], p8 = lms[8];
    ctx.beginPath();
    ctx.moveTo((1 - p4.x) * overlay.width, p4.y * overlay.height);
    ctx.lineTo((1 - p8.x) * overlay.width, p8.y * overlay.height);
    ctx.stroke();
    ctx.restore();
  }

  // 已移除魔法特效渲染

  if (hudEl) {
    hudEl.textContent = `状态：hands=${results?.landmarks ? 'ON' : 'OFF'}, pinchDist=${debugPinch.toFixed(3)} ${pouring ? '(撒沙)' : ''}`;
  }
}

// 启动
(async function start() {
  try {
    await Promise.all([initCamera(), initHands()]);
    window.addEventListener('resize', resizeCanvases);
    loop();
  } catch (e) {
    console.error(e);
    alert('初始化失败：' + e.message);
  }
})();



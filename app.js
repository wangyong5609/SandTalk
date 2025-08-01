class SandGestureApp {
    constructor() {
        this.gestureDetector = null;
        this.sandSimulator = null;
        this.isInitialized = false;
        this.isPaused = false;
        
        // DOM 元素
        this.video = document.getElementById('video');
        this.videoCanvas = document.getElementById('videoCanvas');
        this.sandCanvas = document.getElementById('sandCanvas');
        this.startBtn = document.getElementById('startBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.gestureStatus = document.getElementById('gestureStatus');
        this.particleCount = document.getElementById('particleCount');
        this.colorMode = document.getElementById('colorMode');
        this.sandSize = document.getElementById('sandSize');
        
        this.initializeCanvases();
        this.setupEventListeners();
    }
    
    initializeCanvases() {
        // 设置视频画布尺寸
        this.videoCanvas.width = 640;
        this.videoCanvas.height = 480;
        
        // 设置沙子画布尺寸
        const rect = this.sandCanvas.getBoundingClientRect();
        this.sandCanvas.width = rect.width;
        this.sandCanvas.height = rect.height;
    }
    
    setupEventListeners() {
        // 开始按钮
        this.startBtn.addEventListener('click', () => {
            this.toggleCamera();
        });
        
        // 重置按钮
        this.resetBtn.addEventListener('click', () => {
            this.resetSand();
        });
        
        // 暂停按钮
        this.pauseBtn.addEventListener('click', () => {
            this.togglePause();
        });
        
        // 颜色模式选择
        this.colorMode.addEventListener('change', (e) => {
            this.changeColorMode(e.target.value);
        });
        
        // 沙子大小调整
        this.sandSize.addEventListener('input', (e) => {
            this.changeSandSize(parseInt(e.target.value));
        });
    }
    
    async initialize() {
        try {
            // 初始化手势检测器
            this.gestureDetector = new GestureDetector();
            await this.gestureDetector.initialize(this.video, this.videoCanvas);
            
            // 设置手势回调
            this.gestureDetector.setGestureCallback((gestureData) => {
                this.onGestureDetected(gestureData);
            });
            
            this.gestureDetector.setHandPositionCallback((x, y) => {
                this.onHandPosition(x, y);
            });
            
            // 初始化沙子模拟器
            this.sandSimulator = new SandSimulator(this.sandCanvas);
            
            this.isInitialized = true;
            this.startBtn.textContent = '停止摄像头';
            this.updateGestureStatus('摄像头已启动', 'active');
            
        } catch (error) {
            console.error('初始化失败:', error);
            this.updateGestureStatus('初始化失败: ' + error.message, 'error');
        }
    }
    
    async toggleCamera() {
        if (!this.isInitialized) {
            await this.initialize();
        } else {
            this.stopCamera();
        }
    }
    
    stopCamera() {
        if (this.gestureDetector) {
            this.gestureDetector.stop();
            this.gestureDetector = null;
        }
        
        if (this.sandSimulator) {
            this.sandSimulator.destroy();
            this.sandSimulator = null;
        }
        
        this.isInitialized = false;
        this.startBtn.textContent = '开始摄像头';
        this.updateGestureStatus('摄像头已停止');
        this.updateParticleCount(0);
    }
    
    onGestureDetected(gestureData) {
        if (!gestureData.isHandDetected) {
            this.updateGestureStatus('未检测到手势');
            this.stopSandGeneration();
            return;
        }
        
        let statusText = '';
        let statusClass = '';
        
        if (gestureData.isFingersTogether && gestureData.isMovingDown) {
            statusText = '检测到撒沙手势！';
            statusClass = 'sand-falling';
            this.startSandGeneration();
        } else if (gestureData.isFingersTogether) {
            statusText = '手指已并拢';
            statusClass = 'active';
            this.stopSandGeneration();
        } else if (gestureData.isMovingDown) {
            statusText = '手部向下移动';
            statusClass = 'active';
            this.stopSandGeneration();
        } else {
            statusText = '检测到手部';
            statusClass = 'active';
            this.stopSandGeneration();
        }
        
        this.updateGestureStatus(statusText, statusClass);
    }
    
    onHandPosition(x, y) {
        // 将视频坐标转换为沙子画布坐标
        const scaleX = this.sandCanvas.width / this.videoCanvas.width;
        const scaleY = this.sandCanvas.height / this.videoCanvas.height;
        
        const sandX = x * scaleX;
        const sandY = y * scaleY;
        
        if (this.sandSimulator) {
            this.sandSimulator.setGenerationPosition(sandX, sandY);
        }
    }
    
    startSandGeneration() {
        if (this.sandSimulator && !this.isPaused) {
            const position = this.sandSimulator.generationPosition;
            this.sandSimulator.startGenerating(position.x, position.y);
        }
    }
    
    stopSandGeneration() {
        if (this.sandSimulator) {
            this.sandSimulator.stopGenerating();
        }
    }
    
    resetSand() {
        if (this.sandSimulator) {
            this.sandSimulator.reset();
            this.updateParticleCount(0);
        }
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.pauseBtn.textContent = '继续';
            if (this.sandSimulator) {
                this.sandSimulator.pause();
            }
            this.updateGestureStatus('已暂停');
        } else {
            this.pauseBtn.textContent = '暂停';
            if (this.sandSimulator) {
                this.sandSimulator.resume();
            }
            this.updateGestureStatus('运行中', 'active');
        }
    }
    
    changeColorMode(mode) {
        if (this.sandSimulator) {
            this.sandSimulator.setColorMode(mode);
        }
    }
    
    changeSandSize(size) {
        if (this.sandSimulator) {
            this.sandSimulator.setParticleSize(size);
        }
    }
    
    updateGestureStatus(text, className = '') {
        this.gestureStatus.textContent = text;
        this.gestureStatus.className = 'gesture-status';
        if (className) {
            this.gestureStatus.classList.add(className);
        }
    }
    
    updateParticleCount(count) {
        if (count === undefined && this.sandSimulator) {
            count = this.sandSimulator.getParticleCount();
        }
        this.particleCount.textContent = `沙粒数量: ${count}`;
    }
    
    // 定期更新粒子数量
    startParticleCountUpdate() {
        setInterval(() => {
            if (this.sandSimulator && this.isInitialized) {
                this.updateParticleCount();
            }
        }, 100);
    }
}

// 当页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    const app = new SandGestureApp();
    app.startParticleCountUpdate();
    
    // 添加一些使用说明
    console.log('🎯 手势识别沙子模拟器');
    console.log('📝 使用说明:');
    console.log('1. 点击"开始摄像头"按钮启动摄像头');
    console.log('2. 将手放在摄像头前，手指并拢向下移动');
    console.log('3. 当检测到撒沙手势时，会自动生成彩色沙子');
    console.log('4. 可以调整沙子颜色和大小');
    console.log('5. 点击"重置沙子"清除所有沙子');
    console.log('6. 点击"暂停"暂停物理模拟');
});
class GestureDetector {
    constructor() {
        this.hands = null;
        this.camera = null;
        this.video = null;
        this.canvas = null;
        this.ctx = null;
        this.onGestureDetected = null;
        this.onHandPosition = null;
        
        // 手势状态
        this.isHandDetected = false;
        this.isFingersTogether = false;
        this.isMovingDown = false;
        this.lastHandPosition = null;
        this.gestureHistory = [];
        this.maxHistoryLength = 10;
        
        // 手势阈值
        this.fingerTogetherThreshold = 0.05; // 手指并拢的距离阈值
        this.downwardMotionThreshold = 0.02; // 向下移动的速度阈值
        this.handConfidenceThreshold = 0.7; // 手部检测置信度阈值
    }
    
    async initialize(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext('2d');
        
        // 初始化MediaPipe Hands
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });
        
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });
        
        this.hands.onResults((results) => this.onResults(results));
        
        // 初始化摄像头
        this.camera = new Camera(this.video, {
            onFrame: async () => {
                await this.hands.send({image: this.video});
            },
            width: 640,
            height: 480
        });
        
        return this.camera.start();
    }
    
    onResults(results) {
        // 清空画布
        this.ctx.save();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制视频帧
        this.ctx.drawImage(results.image, 0, 0, this.canvas.width, this.canvas.height);
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // 绘制手部关键点
            this.drawLandmarks(landmarks);
            
            // 检测手势
            this.detectGesture(landmarks);
        } else {
            this.resetGesture();
        }
        
        this.ctx.restore();
    }
    
    drawLandmarks(landmarks) {
        // 绘制手部连接线
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],     // 拇指
            [0, 5], [5, 6], [6, 7], [7, 8],     // 食指
            [5, 9], [9, 10], [10, 11], [11, 12], // 中指
            [9, 13], [13, 14], [14, 15], [15, 16], // 无名指
            [13, 17], [17, 18], [18, 19], [19, 20], // 小指
            [0, 17] // 手腕到小指根部
        ];
        
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        
        connections.forEach(([start, end]) => {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];
            
            this.ctx.beginPath();
            this.ctx.moveTo(startPoint.x * this.canvas.width, startPoint.y * this.canvas.height);
            this.ctx.lineTo(endPoint.x * this.canvas.width, endPoint.y * this.canvas.height);
            this.ctx.stroke();
        });
        
        // 绘制关键点
        this.ctx.fillStyle = '#ff0000';
        landmarks.forEach((landmark) => {
            this.ctx.beginPath();
            this.ctx.arc(
                landmark.x * this.canvas.width,
                landmark.y * this.canvas.height,
                5, 0, 2 * Math.PI
            );
            this.ctx.fill();
        });
    }
    
    detectGesture(landmarks) {
        // 获取关键点
        const wrist = landmarks[0];
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];
        
        // 计算手掌中心位置
        const palmCenter = {
            x: wrist.x,
            y: wrist.y
        };
        
        // 更新手部位置
        if (this.lastHandPosition) {
            const deltaY = palmCenter.y - this.lastHandPosition.y;
            this.isMovingDown = deltaY > this.downwardMotionThreshold;
        }
        
        this.lastHandPosition = palmCenter;
        
        // 检查手指是否并拢
        const fingerDistances = [
            this.getDistance(thumbTip, indexTip),
            this.getDistance(indexTip, middleTip),
            this.getDistance(middleTip, ringTip),
            this.getDistance(ringTip, pinkyTip)
        ];
        
        const avgDistance = fingerDistances.reduce((a, b) => a + b, 0) / fingerDistances.length;
        this.isFingersTogether = avgDistance < this.fingerTogetherThreshold;
        
        // 检查是否为"撒沙子"手势
        const isSandGesture = this.isFingersTogether && this.isMovingDown;
        
        // 更新手势历史
        this.gestureHistory.push({
            isSandGesture: isSandGesture,
            timestamp: Date.now()
        });
        
        if (this.gestureHistory.length > this.maxHistoryLength) {
            this.gestureHistory.shift();
        }
        
        // 平滑手势检测
        const recentGestures = this.gestureHistory.slice(-3);
        const isConsistentGesture = recentGestures.every(g => g.isSandGesture);
        
        // 更新手势状态
        this.isHandDetected = true;
        
        // 回调函数
        if (this.onGestureDetected) {
            this.onGestureDetected({
                isHandDetected: true,
                isFingersTogether: this.isFingersTogether,
                isMovingDown: this.isMovingDown,
                isSandGesture: isConsistentGesture,
                handPosition: palmCenter
            });
        }
        
        if (this.onHandPosition && isConsistentGesture) {
            // 转换坐标到沙子画布
            const sandX = palmCenter.x * this.canvas.width;
            const sandY = palmCenter.y * this.canvas.height;
            this.onHandPosition(sandX, sandY);
        }
    }
    
    resetGesture() {
        this.isHandDetected = false;
        this.isFingersTogether = false;
        this.isMovingDown = false;
        this.lastHandPosition = null;
        this.gestureHistory = [];
        
        if (this.onGestureDetected) {
            this.onGestureDetected({
                isHandDetected: false,
                isFingersTogether: false,
                isMovingDown: false,
                isSandGesture: false,
                handPosition: null
            });
        }
    }
    
    getDistance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    setGestureCallback(callback) {
        this.onGestureDetected = callback;
    }
    
    setHandPositionCallback(callback) {
        this.onHandPosition = callback;
    }
    
    stop() {
        if (this.camera) {
            this.camera.stop();
        }
    }
}
class SandSimulator {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext('2d');
        this.width = canvasElement.width;
        this.height = canvasElement.height;
        
        // Matter.js 模块
        this.Engine = Matter.Engine;
        this.Render = Matter.Render;
        this.World = Matter.World;
        this.Bodies = Matter.Bodies;
        this.Composite = Matter.Composite;
        this.Events = Matter.Events;
        this.Runner = Matter.Runner;
        
        // 物理引擎
        this.engine = null;
        this.world = null;
        this.renderer = null;
        this.runner = null;
        
        // 沙子粒子数组
        this.particles = [];
        this.maxParticles = 1000;
        this.particleSize = 4;
        this.colorMode = 'rainbow';
        
        // 生成状态
        this.isGenerating = false;
        this.generationPosition = { x: this.width / 2, y: 50 };
        this.generationTimer = null;
        this.generationInterval = 50; // 毫秒
        
        // 颜色配置
        this.colorModes = {
            rainbow: () => this.getRandomRainbowColor(),
            warm: () => this.getRandomWarmColor(),
            cool: () => this.getRandomCoolColor(),
            gold: () => this.getRandomGoldColor()
        };
        
        this.initializePhysics();
        this.setupEventListeners();
    }
    
    initializePhysics() {
        // 创建物理引擎
        this.engine = this.Engine.create();
        this.world = this.engine.world;
        
        // 设置重力
        this.engine.world.gravity.y = 1;
        
        // 创建地面
        const ground = this.Bodies.rectangle(
            this.width / 2, 
            this.height - 20, 
            this.width, 
            40, 
            { 
                isStatic: true,
                render: { fillStyle: '#8B4513' }
            }
        );
        
        // 创建左右边界
        const leftWall = this.Bodies.rectangle(
            0, 
            this.height / 2, 
            20, 
            this.height, 
            { 
                isStatic: true,
                render: { fillStyle: '#654321' }
            }
        );
        
        const rightWall = this.Bodies.rectangle(
            this.width, 
            this.height / 2, 
            20, 
            this.height, 
            { 
                isStatic: true,
                render: { fillStyle: '#654321' }
            }
        );
        
        // 添加到世界
        this.World.add(this.world, [ground, leftWall, rightWall]);
        
        // 创建渲染器
        this.renderer = this.Render.create({
            canvas: this.canvas,
            engine: this.engine,
            options: {
                width: this.width,
                height: this.height,
                wireframes: false,
                background: '#1a1a1a',
                showVelocity: false,
                showAngleIndicator: false
            }
        });
        
        // 启动渲染器
        this.Render.run(this.renderer);
        
        // 创建运行器
        this.runner = this.Engine.createRunner();
        this.Runner.run(this.runner, this.engine);
        
        // 设置粒子更新事件
        this.Events.on(this.engine, 'beforeUpdate', () => {
            this.updateParticleColors();
        });
    }
    
    setupEventListeners() {
        // 调整画布大小
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
    }
    
    resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }
    
    startGenerating(x, y) {
        if (this.isGenerating) return;
        
        this.isGenerating = true;
        this.generationPosition = { x, y };
        
        this.generationTimer = setInterval(() => {
            this.generateParticle();
        }, this.generationInterval);
    }
    
    stopGenerating() {
        if (!this.isGenerating) return;
        
        this.isGenerating = false;
        if (this.generationTimer) {
            clearInterval(this.generationTimer);
            this.generationTimer = null;
        }
    }
    
    generateParticle() {
        if (this.particles.length >= this.maxParticles) {
            this.removeOldestParticle();
        }
        
        // 添加一些随机性
        const offsetX = (Math.random() - 0.5) * 20;
        const offsetY = (Math.random() - 0.5) * 10;
        
        const x = this.generationPosition.x + offsetX;
        const y = this.generationPosition.y + offsetY;
        
        // 创建沙子粒子
        const particle = this.Bodies.rectangle(
            x, y,
            this.particleSize, this.particleSize,
            {
                friction: 0.8,
                restitution: 0.1,
                density: 0.003,
                render: {
                    fillStyle: this.getCurrentColor()
                }
            }
        );
        
        // 添加到世界和粒子数组
        this.World.add(this.world, particle);
        this.particles.push(particle);
    }
    
    removeOldestParticle() {
        if (this.particles.length === 0) return;
        
        const oldestParticle = this.particles.shift();
        this.World.remove(this.world, oldestParticle);
    }
    
    updateParticleColors() {
        // 可选：根据位置或其他因素更新粒子颜色
        // 这里可以根据需要实现动态颜色变化
    }
    
    getCurrentColor() {
        const colorFunc = this.colorModes[this.colorMode];
        return colorFunc ? colorFunc() : '#FFD700';
    }
    
    getRandomRainbowColor() {
        const colors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    getRandomWarmColor() {
        const colors = ['#FF6B6B', '#FF8E53', '#FF6B9D', '#FFD93D', '#FF6B35', '#F7931E'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    getRandomCoolColor() {
        const colors = ['#4ECDC4', '#45B7D1', '#96CEB4', '#DDA0DD', '#98D8C8', '#6C5CE7'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    getRandomGoldColor() {
        const colors = ['#FFD700', '#FFA500', '#FF8C00', '#DAA520', '#B8860B', '#CD853F'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    setColorMode(mode) {
        this.colorMode = mode;
    }
    
    setParticleSize(size) {
        this.particleSize = size;
    }
    
    setGenerationPosition(x, y) {
        this.generationPosition = { x, y };
    }
    
    reset() {
        this.stopGenerating();
        
        // 移除所有粒子
        this.particles.forEach(particle => {
            this.World.remove(this.world, particle);
        });
        this.particles = [];
    }
    
    pause() {
        if (this.runner) {
            this.Runner.stop(this.runner);
        }
    }
    
    resume() {
        if (this.runner) {
            this.Runner.run(this.runner, this.engine);
        }
    }
    
    getParticleCount() {
        return this.particles.length;
    }
    
    destroy() {
        this.stopGenerating();
        
        if (this.runner) {
            this.Runner.stop(this.runner);
        }
        
        if (this.renderer) {
            this.Render.stop(this.renderer);
        }
        
        if (this.engine) {
            this.Engine.clear(this.engine);
        }
    }
}
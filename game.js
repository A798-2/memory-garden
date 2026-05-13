
// 像素机甲对战游戏 - 主逻辑
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameState = {
    isPlaying: false,
    winner: null,
    players: []
};

// 按键状态
const keys = {};

// 粒子系统
let particles = [];

// 玩家类
class Player {
    constructor(id, x, color) {
        this.id = id;
        this.x = x;
        this.y = 400;
        this.width = 48;
        this.height = 64;
        this.speed = 4;
        this.hp = 100;
        this.maxHp = 100;
        this.isDefending = false;
        this.isAttacking = false;
        this.attackCooldown = 0;
        this.defendCooldown = 0;
        this.attackFrame = 0;
        this.hurtFrame = 0;
        this.color = color;
        this.direction = id === 1 ? 1 : -1;
    }

    update(enemy) {
        // 更新冷却
        if (this.attackCooldown &gt; 0) this.attackCooldown--;
        if (this.defendCooldown &gt; 0) {
            this.defendCooldown--;
            if (this.defendCooldown === 0) this.isDefending = false;
        }
        
        // 更新动画帧
        if (this.attackFrame &gt; 0) this.attackFrame--;
        if (this.hurtFrame &gt; 0) this.hurtFrame--;
        
        // 移动
        const moveKey = this.id === 1 ? ['a', 'd'] : ['ArrowLeft', 'ArrowRight'];
        if (keys[moveKey[0]]) {
            this.x -= this.speed;
            this.direction = -1;
        }
        if (keys[moveKey[1]]) {
            this.x += this.speed;
            this.direction = 1;
        }
        
        // 边界限制
        this.x = Math.max(50, Math.min(canvas.width - 50 - this.width, this.x));
        
        // 攻击
        const attackKey = this.id === 1 ? 'j' : '1';
        if (keys[attackKey] &amp;&amp; this.attackCooldown === 0 &amp;&amp; !this.isDefending) {
            this.isAttacking = true;
            this.attackFrame = 20;
            this.attackCooldown = 40;
            
            // 检查攻击命中
            const attackRange = 80;
            const distance = Math.abs(this.x + this.width / 2 - (enemy.x + enemy.width / 2));
            
            if (distance &lt; attackRange) {
                if (enemy.isDefending) {
                    // 防御成功
                    enemy.takeDamage(5);
                    createParticles(enemy.x + enemy.width / 2, enemy.y, '#ffff00', 5);
                } else {
                    // 成功命中
                    enemy.takeDamage(20);
                    createParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff4444', 10);
                }
            }
            setTimeout(() =&gt; this.isAttacking = false, 300);
        }
        
        // 防御
        const defendKey = this.id === 1 ? 'k' : '2';
        if (keys[defendKey] &amp;&amp; this.defendCooldown === 0 &amp;&amp; !this.isAttacking) {
            this.isDefending = true;
            this.defendCooldown = 60;
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        this.hurtFrame = 15;
        if (this.hp &lt;= 0) {
            this.hp = 0;
            endGame(this.id === 1 ? 2 : 1);
        }
        updateHealthUI();
    }

    draw() {
        ctx.save();
        
        // 受伤闪烁效果
        if (this.hurtFrame &gt; 0 &amp;&amp; this.hurtFrame % 4 &lt; 2) {
            ctx.globalAlpha = 0.5;
        }
        
        const drawX = this.x;
        const drawY = this.y;
        
        // 绘制机甲身体
        this.drawMech(drawX, drawY);
        
        ctx.restore();
    }

    drawMech(x, y) {
        const scale = this.direction;
        ctx.save();
        
        if (scale === -1) {
            ctx.translate(x + this.width, y);
            ctx.scale(-1, 1);
            x = 0;
            y = 0;
        }
        
        // 颜色配置
        const primaryColor = this.color;
        const darkColor = this.color === '#00f3ff' ? '#0088aa' : '#aa2233';
        const accentColor = this.color === '#00f3ff' ? '#88ffff' : '#ff8888';
        
        // 腿部
        ctx.fillStyle = darkColor;
        ctx.fillRect(x + 8, y + 40, 12, 24); // 左腿
        ctx.fillRect(x + 28, y + 40, 12, 24); // 右腿
        
        // 身体
        ctx.fillStyle = primaryColor;
        ctx.fillRect(x + 4, y + 16, 40, 28);
        
        // 身体细节
        ctx.fillStyle = darkColor;
        ctx.fillRect(x + 8, y + 20, 32, 8);
        ctx.fillStyle = accentColor;
        ctx.fillRect(x + 12, y + 32, 24, 4);
        
        // 头部
        ctx.fillStyle = primaryColor;
        ctx.fillRect(x + 14, y, 20, 20);
        
        // 眼睛
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(x + 18, y + 6, 4, 4);
        ctx.fillRect(x + 26, y + 6, 4, 4);
        
        // 手臂
        if (this.isAttacking) {
            // 攻击动画
            ctx.fillStyle = primaryColor;
            ctx.fillRect(x + 40, y + 18, 20, 12);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + 56, y + 16, 16, 16);
        } else if (this.isDefending) {
            // 防御动画
            ctx.fillStyle = '#888888';
            ctx.fillRect(x - 8, y + 12, 16, 32);
            ctx.fillStyle = '#aaaaaa';
            ctx.fillRect(x - 4, y + 16, 8, 24);
        } else {
            // 普通姿势
            ctx.fillStyle = darkColor;
            ctx.fillRect(x - 4, y + 20, 8, 16);
            ctx.fillRect(x + 44, y + 20, 8, 16);
        }
        
        ctx.restore();
    }
}

// 粒子类
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8 - 2;
        this.life = 30;
        this.maxLife = 30;
        this.color = color;
        this.size = 4 + Math.random() * 4;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.3;
        this.life--;
    }

    draw() {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(
            Math.floor(this.x - this.size / 2),
            Math.floor(this.y - this.size / 2),
            this.size,
            this.size
        );
        ctx.globalAlpha = 1;
    }
}

// 创建粒子
function createParticles(x, y, color, count) {
    for (let i = 0; i &lt; count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// 绘制背景
function drawBackground() {
    // 天空渐变
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(0.5, '#16213e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 星星
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i &lt; 30; i++) {
        const x = (i * 73) % canvas.width;
        const y = (i * 47) % 300;
        const size = (i % 3) + 1;
        ctx.fillRect(x, y, size, size);
    }
    
    // 地面
    ctx.fillStyle = '#2d3a4a';
    ctx.fillRect(0, 480, canvas.width, 120);
    
    // 地面纹理
    ctx.fillStyle = '#3d4a5a';
    for (let i = 0; i &lt; 20; i++) {
        ctx.fillRect(i * 45, 490, 30, 4);
    }
    
    // 网格线
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i &lt; canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 480);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
}

// 更新游戏状态
function update() {
    if (!gameState.isPlaying) return;
    
    // 更新玩家
    gameState.players[0].update(gameState.players[1]);
    gameState.players[1].update(gameState.players[0]);
    
    // 更新粒子
    particles = particles.filter(p =&gt; {
        p.update();
        return p.life &gt; 0;
    });
}

// 渲染
function render() {
    drawBackground();
    
    // 渲染粒子
    particles.forEach(p =&gt; p.draw());
    
    // 渲染玩家
    if (gameState.players.length &gt; 0) {
        gameState.players[0].draw();
        gameState.players[1].draw();
    }
}

// 游戏主循环
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// 初始化游戏
function initGame() {
    gameState.players = [
        new Player(1, 100, '#00f3ff'),
        new Player(2, 650, '#e94560')
    ];
    gameState.isPlaying = true;
    gameState.winner = null;
    particles = [];
    updateHealthUI();
}

// 更新血量UI
function updateHealthUI() {
    if (gameState.players.length === 0) return;
    
    const p1 = game
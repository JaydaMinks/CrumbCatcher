class Catcher {
    constructor(game) {
        this.game = game;
        this.spritesheet = ASSET_MANAGER.getAsset("./assets/weevilwalking.png");
        
        // --- SCALE SETTING ---
        this.scale = 1.85; 
        
        this.width = 64; 
        this.height = 64;
        
        // 5 frames, each frame lasts 0.1 seconds
        this.animator = new Animator(this.spritesheet, 0, 0, this.width, this.height, 5, 0.1);

        this.x = 512;
        this.y = 650;
        this.speed = 400;
        
        this.moving = false;
        this.facing = 1; // 1 for Right, -1 for Left
    };

    update() {
        if (this.game.sceneManager && this.game.sceneManager.paused) return;

        this.moving = false;
        let actualSpeed = this.speed;

        if (this.game.keys["ArrowLeft"] || this.game.keys["a"]) {
            this.x -= actualSpeed * this.game.clockTick;
            this.moving = true;
            this.facing = -1; 
        }
        if (this.game.keys["ArrowRight"] || this.game.keys["d"]) {
            this.x += actualSpeed * this.game.clockTick;
            this.moving = true;
            this.facing = 1;
        }

        // Boundary check (adjusted for scale)
        if (this.x < 0) this.x = 0;
        if (this.x > 1024 - (this.width * this.scale)) this.x = 1024 - (this.width * this.scale);
    };

    draw(ctx) {
        
        if (this.facing === 1) { 
            ctx.save();
            ctx.scale(-1, 1);
            
            this.animator.drawFrame(this.game.clockTick, ctx, -this.x - (this.width * this.scale), this.y, this.scale, this.moving);
            ctx.restore();
        } else {
            this.animator.drawFrame(this.game.clockTick, ctx, this.x, this.y, this.scale, this.moving);
        }
    };
}

class FallingObject {
    constructor(game, x, speed, type) {
        Object.assign(this, { game, x, speed, type });
        this.y = -20;
        this.radius = 8;
        this.removeFromWorld = false;
    };

    update() {
        if (this.game.sceneManager && this.game.sceneManager.paused) return;
        this.y += this.speed * this.game.clockTick;

        // Collision Check with Catcher
        let catcher = this.game.entities.find(e => e instanceof Catcher);
        if (catcher && this.y + this.radius > catcher.y && 
            this.x > catcher.x && this.x < catcher.x + catcher.width) {
            
            this.removeFromWorld = true;
            this.game.sceneManager.collect(this.type);
        }

        // Screen Boundary Check
        if (this.y > this.game.ctx.canvas.height) {
            this.removeFromWorld = true;
        }
    };

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.type === "crumb" ? "Gold" : "LightGray";
        ctx.fill();
        ctx.strokeStyle = "Black";
        ctx.stroke();
        ctx.closePath();
    };
}

class SceneManager {
    constructor(game) {
        this.game = game;
        this.game.sceneManager = this;
        this.levels = [
            { id: 1,  goal: 10, time: 30, speed: 200, rate: 1.0,  dust: 0.15 },
            { id: 2,  goal: 15, time: 35, speed: 250, rate: 0.9,  dust: 0.15 },
            { id: 3,  goal: 20, time: 40, speed: 300, rate: 0.8,  dust: 0.20 },
            { id: 4,  goal: 25, time: 45, speed: 350, rate: 0.7,  dust: 0.20 },
            { id: 5,  goal: 30, time: 50, speed: 400, rate: 0.6,  dust: 0.25 },
            { id: 6,  goal: 35, time: 55, speed: 450, rate: 0.5,  dust: 0.25 },
            { id: 7,  goal: 40, time: 60, speed: 525, rate: 0.4,  dust: 0.30 },
            { id: 8,  goal: 45, time: 60, speed: 600, rate: 0.35, dust: 0.30 },
            { id: 9,  goal: 50, time: 60, speed: 700, rate: 0.3,  dust: 0.35 },
            { id: 10, goal: 60, time: 60, speed: 850, rate: 0.2,  dust: 0.40 }
        ];
        this.currentLevelIdx = 0;
        this.state = "PLAYING"; 
        this.paused = false;
        this.escKeyDown = false;
        this.resetLevel();
    };

    resetLevel() {
        let lvl = this.levels[this.currentLevelIdx];
        this.score = 0;
        this.timeLeft = lvl.time;
        this.spawnTimer = 0;
        this.paused = false;
        this.game.entities.forEach(entity => {
            if (entity instanceof FallingObject) entity.removeFromWorld = true;
        });
        this.state = "PLAYING";
    };

    collect(type) {
        if (this.state !== "PLAYING" || this.paused) return;
        this.score = (type === "crumb") ? this.score + 1 : Math.max(0, this.score - 2);
    };

    update() {
        // ESC Toggle Logic
        if (this.game.keys["Escape"]) {
            if (!this.escKeyDown) {
                this.paused = !this.paused;
                this.escKeyDown = true;
            }
        } else {
            this.escKeyDown = false;
        }

        if (this.paused) return; // Stop SceneManager logic

        let lvl = this.levels[this.currentLevelIdx];
        if (this.state === "PLAYING") {
            this.timeLeft -= this.game.clockTick;
            this.spawnTimer += this.game.clockTick;
            if (this.spawnTimer > lvl.rate) {
                const x = randomInt(this.game.ctx.canvas.width - 40) + 20;
                this.game.addEntity(new FallingObject(this.game, x, lvl.speed, Math.random() < lvl.dust ? "dust" : "crumb"));
                this.spawnTimer = 0;
            }
            if (this.score >= lvl.goal) this.state = "LEVEL_COMPLETE";
            else if (this.timeLeft <= 0) this.state = "GAME_OVER";
        } 

        if (this.game.click) {
            const {x, y} = this.game.click;
            const clickedLeft = (x >= 300 && x <= 500 && y >= 400 && y <= 450);
            const clickedRight = (x >= 524 && x <= 724 && y >= 400 && y <= 450);

            if (this.state === "LEVEL_COMPLETE") {
                if (clickedLeft) {
                    if (this.currentLevelIdx < 9) this.currentLevelIdx++;
                    else this.currentLevelIdx = 0;
                    this.resetLevel();
                }
                if (clickedRight) window.location.href = "about:blank";
            } else if (this.state === "GAME_OVER") {
                if (clickedLeft) this.resetLevel();
                if (clickedRight) window.location.href = "about:blank";
            }
            this.game.click = null;
        }
    };

    draw(ctx) {
        // UI
        ctx.fillStyle = (this.currentLevelIdx === 9) ? "Red" : "Black";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`Level: ${this.levels[this.currentLevelIdx].id}`, 20, 40);
        ctx.fillText(`Crumbs: ${this.score} / ${this.levels[this.currentLevelIdx].goal}`, 20, 70);
        ctx.fillText(`Time: ${Math.ceil(this.timeLeft)}s`, 20, 100);

        if (this.paused) {
            this.drawOverlay(ctx, "PAUSED", "Press ESC to Resume", null, null);
        } else if (this.state === "LEVEL_COMPLETE") {
            const isWin = (this.currentLevelIdx === 9);
            this.drawOverlay(ctx, isWin ? "Congratulations!" : "Level Clear!", 
                             isWin ? "You are the crumb consumer!" : "Ready for more?", 
                             isWin ? "Restart" : `Level ${this.currentLevelIdx + 2}`, "Exit");
        } else if (this.state === "GAME_OVER") {
            this.drawOverlay(ctx, "GAME OVER", "The floor is still dirty!", "Try Again", "Exit");
        }
    };

    drawOverlay(ctx, title, sub, b1, b2) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillRect(0, 0, 1024, 768);
        ctx.textAlign = "center";
        ctx.fillStyle = "White";
        ctx.font = "bold 50px Arial";
        ctx.fillText(title, 512, 300);
        ctx.font = "24px Arial";
        ctx.fillText(sub, 512, 350);
        if (b1) {
            this.drawButton(ctx, 300, 400, 200, 50, b1, "#2ecc71");
            this.drawButton(ctx, 524, 400, 200, 50, b2, "#e74c3c");
        }
    };

    drawButton(ctx, x, y, w, h, text, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "White";
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = "White";
        ctx.font = "bold 20px Arial";
        ctx.fillText(text, x + w/2, y + h/2 + 7);
    };
}

// --- Initialization ---
const gameEngine = new GameEngine();
const ASSET_MANAGER = new AssetManager();
ASSET_MANAGER.queueDownload("./assets/weevilwalking.png");

ASSET_MANAGER.downloadAll(() => {
    const canvas = document.getElementById("gameWorld");
    const ctx = canvas.getContext("2d");

    gameEngine.init(ctx);

    // Order matters for drawing layers
    gameEngine.addEntity(new SceneManager(gameEngine));
    gameEngine.addEntity(new Catcher(gameEngine));

    gameEngine.start();
});
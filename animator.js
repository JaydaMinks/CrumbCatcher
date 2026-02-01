class Animator {
    constructor(spritesheet, xStart, yStart, width, height, frameCount, frameDuration) {
        Object.assign(this, { spritesheet, xStart, yStart, width, height, frameCount, frameDuration });
        this.elapsedTime = 0;
        this.totalTime = frameCount * frameDuration;
    };

    drawFrame(tick, ctx, x, y, scale, moving) {
        if (moving) {
            this.elapsedTime += tick;
            if (this.elapsedTime > this.totalTime) this.elapsedTime -= this.totalTime;
        } else {
            // If not moving, stay on the first frame (or idle frame)
            this.elapsedTime = 0;
        }

        const frame = this.currentFrame();

        ctx.drawImage(this.spritesheet,
            this.xStart + this.width * frame, this.yStart, // Source from sheet
            this.width, this.height,                        // Source dimensions
            x, y,                                          // Destination canvas
            this.width * scale, this.height * scale);      // Destination dimensions
    };

    currentFrame() {
        return Math.floor(this.elapsedTime / this.frameDuration);
    };

    isDone() {
        return (this.elapsedTime >= this.totalTime);
    };
};
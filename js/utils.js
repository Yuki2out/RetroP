export function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

export function flash(col) {
    const el = document.getElementById('pFlash');
    el.style.background = col;
    el.style.opacity = '.38';
    setTimeout(() => el.style.opacity = '0', 80);
}

export class Particle {
    constructor(x, y, col) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 320;
        this.vy = -Math.random() * 280 - 40;
        this.life = 0.5 + Math.random() * 0.4;
        this.ml = this.life;
        this.sz = 2 + Math.random() * 5;
        this.col = col;
    }

    update(dt) {
        this.vy += 420 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life / this.ml;
        ctx.fillStyle = this.col;
        ctx.shadowColor = this.col;
        ctx.shadowBlur = 5;
        ctx.fillRect(this.x - this.sz / 2, this.y - this.sz / 2, this.sz, this.sz);
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }
}

export class FloatText {
    constructor(x, y, txt, col) {
        this.x = x;
        this.y = y;
        this.txt = txt;
        this.col = col;
        this.life = 1.3;
        this.ml = 1.3;
        this.vy = -65;
    }

    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life / this.ml;
        ctx.font = "bold 15px 'Orbitron',monospace";
        ctx.fillStyle = this.col;
        ctx.shadowColor = this.col;
        ctx.shadowBlur = 10;
        ctx.textAlign = 'center';
        ctx.fillText(this.txt, this.x, this.y);
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }
}
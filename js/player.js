import { keys, jp } from './input.js';
import { sfx } from './audio.js';
import { clamp } from './utils.js';

export class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.w = 28;
        this.h = 42;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.facing = 1;
        this.attackTimer = 0;
        this.attackDur = 0.18;
        this.attackCD = 0;
        this.parryTimer = 0;
        this.parryWin = 0.22;
        this.parryCD = 0;
        this.stunTimer = 0;
        this.iframe = 0;
        this.hitFlash = 0;
        this.hp = 100;
        this.maxHp = 100;
        this.score = 0;
        this.parryCount = 0;
        this.combo = 0;
        this.comboT = 0;
        this.af = 0;
        this.at = 0;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get attacking() { return this.attackTimer > 0; }
    get parrying() { return this.parryTimer > 0; }

    get atkBox() {
        return this.facing > 0
            ? { x: this.x + this.w, y: this.y + 8, w: 38, h: 26 }
            : { x: this.x - 38, y: this.y + 8, w: 38, h: 26 };
    }

    get parryBox() {
        return this.facing > 0
            ? { x: this.x + this.w - 6, y: this.y + 2, w: 34, h: this.h - 4 }
            : { x: this.x - 28, y: this.y + 2, w: 34, h: this.h - 4 };
    }

    update(dt, ground) {
        // cooldowns
        if (this.attackCD > 0) this.attackCD -= dt;
        if (this.parryCD > 0) this.parryCD -= dt;
        if (this.iframe > 0) this.iframe -= dt;
        if (this.hitFlash > 0) this.hitFlash -= dt;
        if (this.attackTimer > 0) this.attackTimer -= dt;
        if (this.parryTimer > 0) this.parryTimer -= dt;
        if (this.comboT > 0) {
            this.comboT -= dt;
            if (this.comboT <= 0) this.combo = 0;
        }

        // stunned
        if (this.stunTimer > 0) {
            this.stunTimer -= dt;
            this.vy += 1400 * dt;
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this._ground(ground);
            this._bounds();
            return;
        }

        // parry input
        if ((jp['KeyK'] || jp['KeyZ']) && this.parryCD <= 0 && !this.attacking) {
            this.parryTimer = this.parryWin;
            this.parryCD = 0.55;
            sfx.parry();
        }

        // attack input
        if (jp['KeyJ'] && this.attackCD <= 0 && !this.parrying) {
            this.attackTimer = this.attackDur;
            this.attackCD = 0.32;
            sfx.attack();
        }

        // movement
        this.vx = 0;
        if (keys['KeyA'] || keys['ArrowLeft']) { this.vx = -210; this.facing = -1; }
        if (keys['KeyD'] || keys['ArrowRight']) { this.vx = 210; this.facing = 1; }

        // jump
        if ((jp['Space'] || jp['KeyW'] || jp['ArrowUp']) && this.onGround) {
            this.vy = -520;
            this.onGround = false;
            sfx.jump();
        }

        // physics
        this.vy += 1300 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this._ground(ground);
        this._bounds();

        // animation
        this.at += dt;
        if (this.at > 0.1) {
            this.af = (this.af + 1) % 4;
            this.at = 0;
        }
    }

    _ground(g) {
        if (this.y + this.h >= g) {
            this.y = g - this.h;
            this.vy = 0;
            this.onGround = true;
        } else {
            this.onGround = false;
        }
    }

    _bounds() {
        this.x = clamp(this.x, 0, document.getElementById('gc').width - this.w);
    }

    takeHit(dmg, fromX) {
        if (this.iframe > 0 || this.parrying) return false;
        this.hp -= dmg;
        this.hitFlash = 0.18;
        this.stunTimer = 0.28;
        this.vx = (this.x > fromX ? 1 : -1) * 180;
        this.vy = -120;
        this.iframe = 0.6;
        sfx.hit();
        return true;
    }

    draw(ctx) {
        const px = Math.round(this.x), py = Math.round(this.y);
        if (this.iframe > 0 && Math.floor(this.iframe * 10) % 2 === 0) return;

        const col = this.hitFlash > 0 ? '#ff4060' : this.parrying ? '#00ffff' : '#00ff41';
        ctx.shadowColor = col;
        ctx.shadowBlur = this.parrying ? 22 : 8;

        // legs
        const lo = this.onGround ? Math.sin(this.af * 1.6) * 4 : 0;
        ctx.fillStyle = '#009922';
        ctx.fillRect(px + 4, py + 32, 10, 10 + lo);
        ctx.fillRect(px + 14, py + 32, 10, 10 - lo);

        // torso
        ctx.fillStyle = col;
        ctx.fillRect(px + 3, py + 14, 22, 20);

        // head
        ctx.fillStyle = '#aaffcc';
        ctx.fillRect(px + 5, py + 2, 18, 13);

        // visor
        ctx.fillStyle = this.parrying ? '#00ffff' : '#003311';
        ctx.fillRect(px + 7, py + 4, 14, 6);

        // arms
        if (this.attacking) {
            const ax = this.facing > 0 ? px + 23 : px - 12;
            ctx.fillStyle = '#00ff41';
            ctx.fillRect(ax, py + 17, 14, 7);
            ctx.fillStyle = '#ffff00';
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 12;
            ctx.fillRect(ax + (this.facing > 0 ? 10 : 0), py + 15, 6, 11);
        } else {
            ctx.fillStyle = '#00cc33';
            ctx.fillRect(px - 5, py + 16, 8, 8);
            ctx.fillRect(px + 25, py + 16, 8, 8);
        }

        // parry shield
        if (this.parrying) {
            const sx = this.facing > 0 ? px + this.w + 4 : px - 4;
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 28;
            ctx.beginPath();
            ctx.arc(sx, py + this.h / 2, 20, -Math.PI * 0.6, Math.PI * 0.6, this.facing < 0);
            ctx.stroke();
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#00ffff';
            ctx.beginPath();
            ctx.arc(sx, py + this.h / 2, 20, -Math.PI * 0.6, Math.PI * 0.6, this.facing < 0);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.shadowBlur = 0;
    }
}
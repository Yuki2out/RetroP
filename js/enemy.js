import { FSM } from './fsm.js';
import { overlap, flash } from './utils.js';
import { sfx } from './audio.js';

// Enemy FSM state definitions (shared with all enemies)
export const ES = {
    IDLE: {
        enter() { this.st = 1 + Math.random() * 1.5; },
        update(dt) {
            this.vx *= 0.88;
            this.st -= dt;
            if (this.st <= 0) this.fsm.go('PATROL');
            if (this._dist() < 230) this.fsm.go('CHASE');
        }
    },
    PATROL: {
        enter() { this.pdir = Math.random() > 0.5 ? 1 : -1; this.st = 2 + Math.random() * 2; },
        update(dt) {
            this.vx = this.pdir * 85;
            this.st -= dt;
            if (this.st <= 0 || this.x < 10 || this.x > this.game.canvas.width - 50) {
                this.pdir *= -1;
                this.st = 2 + Math.random() * 2;
            }
            if (this._dist() < 210) this.fsm.go('CHASE');
        }
    },
    CHASE: {
        enter() { this.st = 0; },
        update(dt) {
            const dx = this.tgt.cx - this.cx;
            this.vx = Math.sign(dx) * 170;
            this.facing = Math.sign(dx) || 1;
            this.st -= dt;
            if (this._dist() > 320) this.fsm.go('PATROL');
            if (this._dist() < 70 && this.st <= 0) this.fsm.go('ATTACK');
        }
    },
    ATTACK: {
        enter() { this.st = 0.48; this.hasHit = false; this.windup = 0.18; sfx.attack(); },
        update(dt) {
            this.vx *= 0.7;
            this.windup -= dt;
            this.st -= dt;
            if (this.windup <= 0 && !this.hasHit) {
                this.hasHit = true;
                this._tryHit();
            }
            if (this.st <= 0) {
                if (this.hp < this.maxHp * 0.22) this.fsm.go('FLEE');
                else if (this._dist() < 75) this.fsm.go('ATTACK');
                else this.fsm.go('CHASE');
            }
        }
    },
    STUN: {
        enter() { this.st = 2.0; sfx.stun(); },
        update(dt) {
            this.vx *= 0.82;
            this.st -= dt;
            if (this.st <= 0) {
                this.fsm.go(this.hp < this.maxHp * 0.22 ? 'FLEE' : 'CHASE');
            }
        }
    },
    FLEE: {
        enter() { this.st = 3; },
        update(dt) {
            const dx = this.tgt.cx - this.cx;
            this.vx = -Math.sign(dx) * 210;
            this.facing = Math.sign(dx) || 1;
            this.st -= dt;
            if (this.st <= 0 || this._dist() > 320) this.fsm.go('PATROL');
        }
    },
    DEAD: {
        enter() { this.dt = 1.2; sfx.die(); },
        update(dt) { this.dt -= dt; this.vx *= 0.82; }
    }
};

export class Enemy {
    constructor(x, y, target, wave, game) {
        this.x = x;
        this.y = y;
        this.w = 36;
        this.h = 42;
        this.vx = 0;
        this.vy = 0;
        this.facing = -1;
        this.tgt = target;
        this.game = game;   // reference to Game instance (for addText, addParts)
        const s = 1 + wave * 0.45;
        this.maxHp = Math.round(40 * s);
        this.hp = this.maxHp;
        this.dmg = 10 + wave * 3;
        this.pulse = Math.random() * Math.PI * 2;
        this.hf = 0;
        this.af = 0;
        this.at2 = 0;
        // state machine props
        this.st = 0;
        this.pdir = 1;
        this.windup = 0;
        this.hasHit = false;
        this.dt = 0;
        this.fsm = new FSM(this, ES, 'PATROL');
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get isDead() { return this.fsm.state === 'DEAD'; }

    get atkBox() {
        return this.facing > 0
            ? { x: this.x + this.w, y: this.y + 8, w: 32, h: this.h - 14 }
            : { x: this.x - 32, y: this.y + 8, w: 32, h: this.h - 14 };
    }

    _dist() {
        return Math.hypot(this.tgt.cx - this.cx, this.tgt.cy - this.cy);
    }

    _tryHit() {
        const p = this.tgt;
        if (!overlap(this.atkBox, { x: p.x, y: p.y, w: p.w, h: p.h })) return;

        if (p.parrying && overlap(this.atkBox, p.parryBox)) {
            // Parried!
            p.parryCount++;
            p.combo++;
            p.comboT = 2;
            const pts = 150 * p.combo;
            p.score += pts;
            this.fsm.go('STUN');
            flash('#00ffff');
            this.game.addText(p.cx, p.y - 16, `PARRY! +${pts}`, '#00ffff');
        } else {
            if (p.takeHit(this.dmg, this.cx)) flash('#ff0040');
        }
    }

    takeHit(dmg) {
        this.hp -= dmg;
        this.hf = 0.14;
        if (this.hp <= 0) {
            this.hp = 0;
            this.fsm.go('DEAD');
        }
    }

    update(dt, ground) {
        this.pulse += dt * 2.2;
        if (this.hf > 0) this.hf -= dt;
        this.fsm.update(dt);
        this.vy += 1050 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.y + this.h >= ground) {
            this.y = ground - this.h;
            this.vy = 0;
        }
        this.x = Math.min(Math.max(this.x, 0), this.game.canvas.width - this.w);
        this.at2 += dt;
        if (this.at2 > 0.11) {
            this.af = (this.af + 1) % 4;
            this.at2 = 0;
        }
    }

    draw(ctx) {
        const px = Math.round(this.x), py = Math.round(this.y);
        const s = this.fsm.state;
        const isDead = s === 'DEAD', isStun = s === 'STUN', isAtk = s === 'ATTACK';
        const fade = isDead ? Math.max(0, this.dt / 1.2) : 1;
        let col = '#ff00ff';
        if (isStun) col = '#ffff00';
        else if (isDead) col = '#330033';
        else if (this.hp < this.maxHp * 0.3) col = '#ff6600';
        if (this.hf > 0) col = '#ffffff';

        ctx.globalAlpha = fade;
        ctx.shadowColor = col;
        ctx.shadowBlur = 10 + Math.sin(this.pulse) * 5;

        // attack telegraph
        if (isAtk && this.windup > 0) {
            ctx.fillStyle = '#ff000033';
            ctx.fillRect(px - 4, py - 4, this.w + 8, this.h + 8);
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            ctx.strokeRect(px - 4, py - 4, this.w + 8, this.h + 8);
        }

        // hex body
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(px + 18, py + 1);
        ctx.lineTo(px + 34, py + 11);
        ctx.lineTo(px + 34, py + 31);
        ctx.lineTo(px + 18, py + 41);
        ctx.lineTo(px + 2, py + 31);
        ctx.lineTo(px + 2, py + 11);
        ctx.closePath();
        ctx.fill();

        if (!isDead) {
            ctx.fillStyle = isStun ? '#000' : '#11001a';
            ctx.fillRect(px + 8, py + 10, 20, 20);
            if (isStun) {
                ctx.fillStyle = '#ffff00';
                ctx.font = 'bold 12px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('x', px + 13, py + 24);
                ctx.fillText('x', px + 23, py + 24);
            } else {
                ctx.fillStyle = isAtk ? '#ff0000' : '#ff00ff';
                ctx.shadowColor = ctx.fillStyle;
                ctx.shadowBlur = 8;
                ctx.fillRect(px + 10, py + 14, 6, 6);
                ctx.fillRect(px + 20, py + 14, 6, 6);
            }

            // HP bar
            const bx = px - 1, by = py - 11;
            ctx.fillStyle = '#220033';
            ctx.fillRect(bx, by, 38, 5);
            ctx.fillStyle = this.hp > this.maxHp * 0.4 ? '#ff00ff' : '#ff4400';
            ctx.fillRect(bx, by, 38 * (this.hp / this.maxHp), 5);
            ctx.strokeStyle = '#ff00ff55';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx, by, 38, 5);
        }

        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }
}
import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { keys, jp } from './input.js';
import { Particle, FloatText, flash } from './utils.js';
import { sfx } from './audio.js';

export class Game {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.gnd = canvas.height - 60;
        this.player = new Player(canvas.width / 2 - 14, this.gnd - 42);
        this.enemies = [];
        this.parts = [];
        this.texts = [];
        this.wave = 1;
        this.waveCooldown = 0;
        this.paused = false;
        this.over = false;
        this.lastT = null;
        this.raf = null;
        this.stars = Array.from({ length: 55 }, () => ({
            x: Math.random() * 900,
            y: Math.random() * 380,
            s: 0.5 + Math.random() * 2
        }));

        this._bindUI();
        this._spawnWave();
    }

    _bindUI() {
        this._kd = e => {
            if (e.code === 'Escape' && !this.over) this.togglePause();
        };
        document.addEventListener('keydown', this._kd);
        this._blur = () => {
            if (!this.paused && !this.over) this.togglePause();
        };
        window.addEventListener('blur', this._blur);
    }

    unbindUI() {
        document.removeEventListener('keydown', this._kd);
        window.removeEventListener('blur', this._blur);
    }

    togglePause() {
        this.paused = !this.paused;
        document.getElementById('pauseScreen').classList.toggle('hidden', !this.paused);
    }

    _spawnWave() {
        const n = Math.min(this.wave, 5);
        for (let i = 0; i < n; i++) {
            setTimeout(() => {
                if (this.over) return;
                const side = i % 2 === 0 ? 20 : this.canvas.width - 56;
                this.enemies.push(new Enemy(side, this.gnd - 42, this.player, this.wave, this));
            }, i * 900);
        }
        this.addText(this.canvas.width / 2, this.canvas.height / 2 - 30, `WAVE ${this.wave}`, '#ffff00');
        this.waveCooldown = n * 0.9 + 3.5;
    }

    addText(x, y, text, col) {
        this.texts.push(new FloatText(x, y, text, col));
    }

    addParts(x, y, col, n = 10) {
        for (let i = 0; i < n; i++) this.parts.push(new Particle(x, y, col));
    }

    update(dt) {
        if (this.paused || this.over) return;

        const p = this.player;
        this.gnd = this.canvas.height - 60;

        p.update(dt, this.gnd);

        // player attack
        if (p.attacking) {
            for (const e of this.enemies) {
                if (e.isDead) continue;
                if (this._overlap(p.atkBox, { x: e.x, y: e.y, w: e.w, h: e.h })) {
                    const counter = e.fsm.state === 'STUN';
                    const dmg = counter ? 30 : 15;
                    e.takeHit(dmg);
                    this.addParts(e.cx, e.cy, '#ff00ff', 7);
                    const pts = dmg * 5 * (p.combo + 1);
                    p.score += pts;
                    p.combo++;
                    p.comboT = 2;
                    this.addText(e.cx, e.y - 8,
                        counter ? `COUNTER! +${pts}` : `+${pts}`,
                        counter ? '#ffff00' : '#00ff41');
                    if (e.isDead) {
                        this.addParts(e.cx, e.cy, '#ff00ff', 18);
                        const kp = 500 * this.wave;
                        p.score += kp;
                        this.addText(e.cx, e.y - 28, `DELETED! +${kp}`, '#ff00ff');
                    }
                }
            }
        }

        // update enemies
        for (const e of this.enemies) e.update(dt, this.gnd);

        // remove dead enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            if (this.enemies[i].isDead && this.enemies[i].dt <= 0) this.enemies.splice(i, 1);
        }

        // wave progression
        this.waveCooldown -= dt;
        if (this.waveCooldown <= 0) {
            const alive = this.enemies.filter(e => !e.isDead);
            if (alive.length === 0 && this.enemies.every(e => e.dt <= 0)) {
                this.enemies = [];
                this.wave++;
                this.waveCooldown = 9999;
                setTimeout(() => {
                    if (!this.over) this._spawnWave();
                }, 1800);
            }
        }

        // particles & texts
        for (let i = this.parts.length - 1; i >= 0; i--) {
            this.parts[i].update(dt);
            if (this.parts[i].life <= 0) this.parts.splice(i, 1);
        }
        for (let i = this.texts.length - 1; i >= 0; i--) {
            this.texts[i].update(dt);
            if (this.texts[i].life <= 0) this.texts.splice(i, 1);
        }

        if (p.hp <= 0) this._end();
    }

    _overlap(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    _end() {
        this.over = true;
        this.unbindUI();
        const p = this.player;
        document.getElementById('finalScore').textContent = String(p.score).padStart(6, '0');
        document.getElementById('finalParries').textContent = String(p.parryCount).padStart(2, '0');
        setTimeout(() => document.getElementById('goScreen').classList.remove('hidden'), 700);
        window.dispatchEvent(new CustomEvent('gameOver'));
    }

    _drawBg() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000510';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        for (const s of this.stars) {
            ctx.fillStyle = 'rgba(160,220,255,.4)';
            ctx.fillRect(s.x, s.y, s.s, s.s);
        }
        // perspective grid
        const hor = this.gnd - 70, vp = this.canvas.width / 2;
        ctx.strokeStyle = '#00ffff14';
        ctx.lineWidth = 1;
        for (let gx = -this.canvas.width; gx < this.canvas.width * 2; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(vp + (gx - vp) * 0.04, hor);
            ctx.lineTo(gx, this.gnd + 60);
            ctx.stroke();
        }
        for (let i = 0; i < 7; i++) {
            const t = i / 7;
            ctx.beginPath();
            ctx.moveTo(0, hor + (this.gnd - hor + 60) * t);
            ctx.lineTo(this.canvas.width, hor + (this.gnd - hor + 60) * t);
            ctx.stroke();
        }
        ctx.fillStyle = '#050011';
        ctx.fillRect(0, this.gnd, this.canvas.width, this.canvas.height - this.gnd);
        ctx.strokeStyle = '#ff00ff66';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, this.gnd, this.canvas.width, this.canvas.height - this.gnd);
        // scanlines
        ctx.fillStyle = 'rgba(0,0,0,.1)';
        for (let y = 0; y < this.canvas.height; y += 4) ctx.fillRect(0, y, this.canvas.width, 2);
    }

    _drawHUD() {
        const ctx = this.ctx;
        const p = this.player;
        const hbw = 160, hbh = 12, hbx = 12, hby = 12;
        ctx.fillStyle = '#110022';
        ctx.fillRect(hbx, hby, hbw, hbh);
        const r = Math.max(0, p.hp / p.maxHp);
        const hc = r > 0.5 ? '#00ff41' : r > 0.25 ? '#ffff00' : '#ff0040';
        ctx.fillStyle = hc;
        ctx.shadowColor = hc;
        ctx.shadowBlur = 6;
        ctx.fillRect(hbx, hby, hbw * r, hbh);
        ctx.strokeStyle = hc + '55';
        ctx.lineWidth = 1;
        ctx.strokeRect(hbx, hby, hbw, hbh);
        ctx.shadowBlur = 0;
        ctx.font = "10px 'Share Tech Mono',monospace";
        ctx.textAlign = 'left';
        ctx.fillStyle = '#aaffaa';
        ctx.fillText(`HP ${Math.max(0, p.hp)}`, hbx + hbw + 8, hby + 10);

        ctx.fillStyle = p.parryCD <= 0 ? '#00ffff' : '#334455';
        if (p.parryCD <= 0) {
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 8;
        }
        ctx.fillText(p.parryCD <= 0 ? '[ PARRY READY ]' : '[ PARRY CD... ]', hbx, hby + 26);
        ctx.shadowBlur = 0;

        ctx.font = "bold 15px 'Orbitron',monospace";
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffff00';
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 8;
        ctx.fillText(String(p.score).padStart(7, '0'), this.canvas.width - 12, 22);
        ctx.shadowBlur = 0;

        ctx.font = "11px 'Share Tech Mono',monospace";
        ctx.fillStyle = '#ff00ff';
        ctx.fillText(`WAVE ${this.wave}`, this.canvas.width - 12, 40);
        ctx.fillStyle = '#00ffff';
        ctx.fillText(`PARRIES: ${p.parryCount}`, this.canvas.width - 12, 56);

        if (p.combo > 1 && p.comboT > 0) {
            ctx.textAlign = 'center';
            ctx.font = `bold ${14 + Math.min(p.combo, 10)}px 'Orbitron',monospace`;
            ctx.fillStyle = '#ffff00';
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 14;
            ctx.fillText(`${p.combo}x COMBO!`, this.canvas.width / 2, 28);
            ctx.shadowBlur = 0;
        }

        ctx.font = "9px 'Share Tech Mono'";
        ctx.textAlign = 'left';
        const stateColors = {
            IDLE: '#555', PATROL: '#00aaff', CHASE: '#ff8800',
            ATTACK: '#ff0040', STUN: '#ffff00', FLEE: '#ff00ff', DEAD: '#333'
        };
        this.enemies.forEach((e, i) => {
            ctx.fillStyle = stateColors[e.fsm.state] || '#fff';
            ctx.fillText(`DRONE_${i + 1}: ${e.fsm.state}`, 12, this.canvas.height - 14 - i * 13);
        });

        ctx.shadowBlur = 0;
        ctx.textAlign = 'left';
    }

    draw() {
        this._drawBg();
        for (const p of this.parts) p.draw(this.ctx);
        for (const e of this.enemies) e.draw(this.ctx);
        this.player.draw(this.ctx);
        for (const t of this.texts) t.draw(this.ctx);
        this._drawHUD();
    }

    loop(ts) {
        if (!this.lastT) this.lastT = ts;
        const dt = Math.min((ts - this.lastT) / 1000, 0.05);
        this.lastT = ts;

        this.update(dt);
        this.draw();

        // clear just-pressed flags
        for (const k in jp) delete jp[k];

        if (!this.over) this.raf = requestAnimationFrame(ts => this.loop(ts));
    }

    start() {
        this.raf = requestAnimationFrame(ts => this.loop(ts));
    }
}
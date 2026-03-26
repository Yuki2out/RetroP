export class FSM {
    constructor(owner, defs, init) {
        this.owner = owner;
        this.defs = defs;
        this.state = null;
        this.t = 0;
        this._go(init);
    }

    _go(next) {
        if (next === this.state) return;
        this.defs[this.state]?.exit?.call(this.owner);
        this.state = next;
        this.t = 0;
        this.defs[this.state]?.enter?.call(this.owner);
    }

    go(next) {
        this._go(next);
    }

    update(dt) {
        this.t += dt;
        this.defs[this.state]?.update?.call(this.owner, dt);
    }
}
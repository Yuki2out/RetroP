let muted = false;
let AC = null;

function getAC() {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    return AC;
}

function tone(f, type, dur, vol = 0.28) {
    if (muted) return;
    try {
        const a = getAC();
        const o = a.createOscillator();
        const g = a.createGain();
        o.connect(g);
        g.connect(a.destination);
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(vol, a.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
        o.start();
        o.stop(a.currentTime + dur);
    } catch (e) {}
}

export const sfx = {
    jump:   () => tone(300, 'square', .15, .2),
    attack: () => { tone(200, 'sawtooth', .1, .3); tone(280, 'square', .08, .2); },
    parry:  () => { tone(900, 'square', .06, .4); tone(1300, 'sine', .1, .35); },
    hit:    () => tone(100, 'sawtooth', .25, .3),
    die:    () => { tone(440, 'square', .12, .15); tone(200, 'sawtooth', .2, .25); },
    stun:   () => { tone(620, 'square', .06, .35); tone(380, 'square', .1, .45); },
};

export function toggleMute() {
    muted = !muted;
    return muted;
}

export function isMuted() {
    return muted;
}
// Global input state
export const keys = {};
export const jp = {}; // just-pressed keys (cleared each frame)

export function initInput() {
    document.addEventListener('keydown', e => {
        if (!keys[e.code]) jp[e.code] = true;
        keys[e.code] = true;
        if (e.code === 'Space') e.preventDefault();
    });

    document.addEventListener('keyup', e => {
        keys[e.code] = false;
    });

    // Map canvas click to 'K' (parry)
    const canvas = document.getElementById('gc');
    canvas.addEventListener('click', () => {
        jp['KeyK'] = true;
    });
}
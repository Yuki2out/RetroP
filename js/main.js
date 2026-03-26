import { initInput } from './input.js';
import { toggleMute, isMuted } from './audio.js';
import { Game } from './game.js';

// DOM elements
const canvas = document.getElementById('gc');
const ctx = canvas.getContext('2d');
const muteBtn = document.getElementById('muteBtn');
const playBtn = document.getElementById('playBtn');
const restartBtn = document.getElementById('restartBtn');
const resumeBtn = document.getElementById('resumeBtn');
const toMenuFromPause = document.getElementById('toMenuFromPause');
const toMenuFromGO = document.getElementById('toMenuFromGO');
const menuScreen = document.getElementById('menuScreen');
const pauseScreen = document.getElementById('pauseScreen');
const goScreen = document.getElementById('goScreen');

let currentGame = null;

function resizeCanvas() {
    canvas.width = Math.min(window.innerWidth, 900);
    canvas.height = Math.min(window.innerHeight, 540);
    if (currentGame) {
        currentGame.gnd = canvas.height - 60;
    }
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function startGame() {
    if (currentGame) {
        currentGame.unbindUI();
        cancelAnimationFrame(currentGame.raf);
    }
    menuScreen.classList.add('hidden');
    goScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    currentGame = new Game(canvas, ctx);
    currentGame.start();
    window.dispatchEvent(new CustomEvent('gameStart'));
}

function returnToMenu() {
    if (currentGame) {
        currentGame.unbindUI();
        cancelAnimationFrame(currentGame.raf);
        currentGame = null;
    }
    menuScreen.classList.remove('hidden');
    pauseScreen.classList.add('hidden');
    goScreen.classList.add('hidden');
}

// UI listeners
playBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
resumeBtn.addEventListener('click', () => {
    if (currentGame) currentGame.togglePause();
});
toMenuFromPause.addEventListener('click', returnToMenu);
toMenuFromGO.addEventListener('click', returnToMenu);

muteBtn.addEventListener('click', () => {
    const muted = toggleMute();
    muteBtn.textContent = muted ? '♫ OFF' : '♫ ON';
});

document.addEventListener('keydown', e => {
    if (e.key === 'm' || e.key === 'M') {
        const muted = toggleMute();
        muteBtn.textContent = muted ? '♫ OFF' : '♫ ON';
    }
});

// pause on tab switch
document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentGame && !currentGame.over && !currentGame.paused) {
        currentGame.togglePause();
    }
});

// prevent right-click and wheel on canvas
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => e.preventDefault(), { passive: false });

// initial splash text
ctx.fillStyle = '#000510';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.font = "13px 'Orbitron',monospace";
ctx.fillStyle = '#00ffff33';
ctx.textAlign = 'center';
ctx.fillText('BOOT GAME TO INITIALIZE', canvas.width / 2, canvas.height / 2);

// init global input
initInput();
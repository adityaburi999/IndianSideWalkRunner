import './style.css';
import { IndianRunnerGame } from './game';
import { sound } from './audio';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const startScreen = document.getElementById('start-screen')!;
const pauseScreen = document.getElementById('pause-screen')!;
const gameoverScreen = document.getElementById('gameover-screen')!;

const scoreVal = document.getElementById('score-val')!;
const distVal = document.getElementById('dist-val')!;
const coinVal = document.getElementById('coin-val')!;
const multBadge = document.getElementById('mult-badge')!;
const chaiBarWrap = document.getElementById('chai-bar-wrap')!;
const chaiFill = document.getElementById('chai-fill')!;
const toastContainer = document.getElementById('toast-container')!;
const warningBanner = document.getElementById('warning-banner')!;

const startBest = document.getElementById('start-best')!;
const goScore = document.getElementById('go-score')!;
const goDist = document.getElementById('go-dist')!;
const goCoins = document.getElementById('go-coins')!;
const goBest = document.getElementById('go-best')!;
const trollReason = document.getElementById('troll-reason')!;
const newBestBadge = document.getElementById('new-best-badge')!;

const soundBtn = document.getElementById('sound-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;

const game = new IndianRunnerGame(canvas, {
  onHudUpdate: ({ score, distance, coins, multiplier, chaiRatio }) => {
    scoreVal.textContent = score.toLocaleString();
    distVal.textContent = `${distance}m`;
    coinVal.textContent = `₹ ${coins}`;
    multBadge.textContent = `${multiplier}x`;

    if (chaiRatio > 0) {
      chaiBarWrap.classList.remove('hidden');
      chaiFill.style.width = `${Math.min(100, chaiRatio * 100)}%`;
    } else {
      chaiBarWrap.classList.add('hidden');
    }
  },
  onToast: (text) => {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  },
  onCarWarning: (show) => {
    warningBanner.classList.toggle('hidden', !show);
  },
  onGameOver: ({ score, distance, coins, best, isNewBest, reason }) => {
    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
    goScore.textContent = score.toLocaleString();
    goDist.textContent = `${distance}m`;
    goCoins.textContent = `₹ ${coins}`;
    goBest.textContent = best.toLocaleString();
    trollReason.textContent = reason;
    newBestBadge.classList.toggle('hidden', !isNewBest);
  },
});

startBest.textContent = game.getBestScore().toLocaleString();

function beginRun() {
  startScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start();
}

document.getElementById('start-btn')!.addEventListener('click', beginRun);
document.getElementById('retry-btn')!.addEventListener('click', beginRun);
document.getElementById('restart-pause-btn')!.addEventListener('click', beginRun);

pauseBtn.addEventListener('click', () => {
  game.pause();
  pauseScreen.classList.remove('hidden');
});

document.getElementById('resume-btn')!.addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  game.resume();
});

soundBtn.addEventListener('click', () => {
  const on = sound.toggle();
  soundBtn.textContent = on ? '🔊' : '🔇';
  if (on && game.state === 'PLAYING') {
    sound.startBeat();
  }
});

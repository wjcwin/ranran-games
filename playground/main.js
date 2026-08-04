/**
 * main.js
 * 汪汪公主乐园全局控制器（大厅路由、PWA 注册、星星持久化、静默引导）
 */

class FriendsAppController {
  constructor() {
    this.config = null;
    this.audio = new AudioSynthesizer();
    this.activeGame = null;
    this.activeRenderer = null;

    // 持久化星星（专属于汪汪公主乐园）
    this.starsCollected = parseInt(localStorage.getItem('friends_stars_collected') || '0', 10);

    this.inactivityTimer = null;
    this.inactivityInterval = 3000;
    this.lastActivityTime = Date.now();

    this.lobbyPage = document.getElementById('lobby-page');
    this.gamePage = document.getElementById('game-page');
    this.gameContainer = document.getElementById('game-container');
    this.homeBtn = document.getElementById('home-btn');
    this.muteBtn = document.getElementById('mute-btn');
    this.starCountDisplay = document.getElementById('star-count-display');
    this.successModal = document.getElementById('success-modal');
    this.modalContinueBtn = document.getElementById('modal-continue-btn');
  }

  async initialize() {
    this.updateStarsDisplay();

    try {
      const response = await fetch('./assets/config.json');
      this.config = await response.json();
    } catch (e) {
      console.error('Failed to load playground config.', e);
    }

    this.bindEvents();
    this.resetInactivityTimer();
  }

  updateStarsDisplay() {
    this.starCountDisplay.textContent = this.starsCollected;
    localStorage.setItem('friends_stars_collected', this.starsCollected);
  }

  addStar() {
    this.starsCollected += 1;
    this.updateStarsDisplay();
    this.audio.playSparkle();
  }

  bindEvents() {
    document.getElementById('card-ball').addEventListener('click', () => this.launchGame('ballBounce'));
    document.getElementById('card-puddle').addEventListener('click', () => this.launchGame('puddleJump'));
    document.getElementById('card-princess').addEventListener('click', () => this.launchGame('princessBall'));
    document.getElementById('card-dino').addEventListener('click', () => this.launchGame('dinoDay'));

    this.homeBtn.addEventListener('click', () => {
      this.audio.playPop();
      this.returnToLobby();
    });

    this.muteBtn.addEventListener('click', () => {
      const isCurrentlyMuted = this.audio.isMuted;
      this.audio.setMuted(!isCurrentlyMuted);
      this.muteBtn.textContent = !isCurrentlyMuted ? '🔇' : '🔊';
      this.audio.playPop();
    });

    this.modalContinueBtn.addEventListener('click', () => {
      this.audio.playPop();
      this.hideSuccessModal();
      this.returnToLobby();
    });

    window.addEventListener('mousedown', () => this.resetInactivityTimer());
    window.addEventListener('mousemove', () => this.resetInactivityTimer());
    window.addEventListener('touchstart', () => this.resetInactivityTimer());
    window.addEventListener('touchmove', () => this.resetInactivityTimer());
  }

  launchGame(gameId) {
    this.audio.playPop();
    this.resetInactivityTimer();
    this.cleanupActiveGame();

    this.lobbyPage.classList.remove('active');
    this.gamePage.classList.add('active');
    this.homeBtn.style.display = 'flex';

    if (gameId === 'ballBounce') {
      this.activeGame = new BallBounceGame(this.config.ballBounceGame);
    } else if (gameId === 'puddleJump') {
      this.activeGame = new PuddleJumpGame(this.config.puddleJumpGame);
    } else if (gameId === 'princessBall') {
      this.activeGame = new PrincessBallGame(this.config.princessBallGame);
    } else if (gameId === 'dinoDay') {
      this.activeGame = new DinoDayGame(this.config.dinoDayGame);
    }

    if (this.activeGame) {
      this.activeRenderer = new FriendsRenderer(this.gameContainer, this.activeGame, this.audio, this.config);

      this.activeGame.addEventListener('statechanged', (state) => {
        if (state.status === 'COMPLETED' && !this.isSuccessModalShown) {
          setTimeout(() => this.showSuccessModal(), 900);
        }
      });

      this.activeGame.start();
      this.activeRenderer.initialize();
    }
  }

  cleanupActiveGame() {
    if (this.activeRenderer) {
      this.activeRenderer.destroy();
      this.activeRenderer = null;
    }
    if (this.activeGame) {
      this.activeGame = null;
    }
    this.gameContainer.innerHTML = '';
    this.removeGuidanceCue();
  }

  returnToLobby() {
    this.cleanupActiveGame();
    this.gamePage.classList.remove('active');
    this.lobbyPage.classList.add('active');
    this.homeBtn.style.display = 'none';
  }

  showSuccessModal() {
    this.isSuccessModalShown = true;
    this.addStar();
    this.successModal.classList.add('show');
  }

  hideSuccessModal() {
    this.isSuccessModalShown = false;
    this.successModal.classList.remove('show');
  }

  resetInactivityTimer() {
    this.lastActivityTime = Date.now();
    this.removeGuidanceCue();

    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
    }

    this.inactivityTimer = setTimeout(() => {
      this.showGuidanceCue();
    }, this.inactivityInterval);
  }

  showGuidanceCue() {
    if (!this.activeGame || this.activeGame.state.status !== 'PLAYING') return;
    this.removeGuidanceCue();

    const hand = document.createElement('div');
    hand.id = 'toddler-guidance-cue';
    hand.className = 'magic-hand-cue';
    hand.innerHTML = '👉✨';

    let targetX = 400;
    let targetY = 300;

    if (this.activeRenderer && this.activeRenderer.getGuidanceTarget) {
      const target = this.activeRenderer.getGuidanceTarget();
      if (target) {
        const canvas = this.activeRenderer.canvas;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          targetX = rect.left + (target.x / canvas.width) * rect.width;
          targetY = rect.top + (target.y / canvas.height) * rect.height - 16;
        }
      }
    }

    hand.style.left = targetX + 'px';
    hand.style.top = targetY + 'px';
    document.body.appendChild(hand);
  }

  removeGuidanceCue() {
    const hand = document.getElementById('toddler-guidance-cue');
    if (hand) {
      hand.remove();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.friendsApp = new FriendsAppController();
  window.friendsApp.initialize();
});

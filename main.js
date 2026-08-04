/**
 * main.js
 * 全局核心控制器 (大厅路由、PWA 注册、公共状态生命周期)
 */

class AppController {
  constructor() {
    this.config = null;
    this.audio = new AudioSynthesizer();
    this.activeGame = null;
    this.activeRenderer = null;
    
    // Persistent stars count
    this.starsCollected = parseInt(localStorage.getItem('ranran_stars_collected') || '0', 10);
    
    this.inactivityTimer = null;
    this.inactivityInterval = 3000; // 3 seconds of inactivity triggers a guidance hint
    this.lastActivityTime = Date.now();
    
    // DOM bindings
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
    // 1. Render persistent stars
    this.updateStarsDisplay();
    
    // 2. Fetch Assets Config
    try {
      const response = await fetch('./assets/config.json');
      this.config = await response.json();
    } catch (e) {
      console.error('Failed to load assets/config.json, using offline default configuration.', e);
      // Fallback configuration if fetch fails (e.g. strict offline mode)
      this.config = this.getFallbackConfig();
    }

    // 3. Bind UI event listeners
    this.bindEvents();
    
    // 4. Start user activity observer for toddler guidance
    this.startInactivityObserver();
  }

  updateStarsDisplay() {
    this.starCountDisplay.textContent = this.starsCollected;
    localStorage.setItem('ranran_stars_collected', this.starsCollected);
  }

  addStar() {
    this.starsCollected += 1;
    this.updateStarsDisplay();
    this.audio.playSparkle(); // Magical feedback sound
  }

  bindEvents() {
    // Lobby game selection cards
    document.getElementById('card-matching').addEventListener('click', () => this.launchGame('matching'));
    document.getElementById('card-painting').addEventListener('click', () => this.launchGame('painting'));
    document.getElementById('card-jigsaw').addEventListener('click', () => this.launchGame('jigsaw'));
    document.getElementById('card-counting').addEventListener('click', () => this.launchGame('counting'));

    // Controls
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

    // Success Modal button
    this.modalContinueBtn.addEventListener('click', () => {
      this.audio.playPop();
      this.hideSuccessModal();
      this.returnToLobby();
    });

    // Reset inactivity timer on any user touch/click interaction
    window.addEventListener('mousedown', () => this.resetInactivityTimer());
    window.addEventListener('mousemove', () => this.resetInactivityTimer());
    window.addEventListener('touchstart', () => this.resetInactivityTimer());
    window.addEventListener('touchmove', () => this.resetInactivityTimer());
  }

  launchGame(gameId) {
    this.audio.playPop();
    this.resetInactivityTimer();

    // Clean up if a game is already active (defensive coding)
    this.cleanupActiveGame();

    // Transition Screens
    this.lobbyPage.classList.remove('active');
    this.gamePage.classList.add('active');
    this.homeBtn.style.display = 'flex';

    // Core instantiations based on game selection
    if (gameId === 'matching') {
      const levelData = this.config.matchingGame.levels[0];
      this.activeGame = new MatchingGame(this.config.matchingGame.snapRadius, levelData);
      this.activeRenderer = new DOMRenderer(this.gameContainer, this.activeGame, this.audio);
    } else if (gameId === 'painting') {
      const illustrationData = this.config.paintingGame.illustrations[0];
      this.activeGame = new PaintingGame(this.config.paintingGame.palette, illustrationData);
      this.activeRenderer = new CanvasRenderer(this.gameContainer, this.activeGame, this.audio);
    } else if (gameId === 'jigsaw') {
      const levelData = this.config.jigsawGame.levels[0];
      this.activeGame = new JigsawGame(this.config.jigsawGame.snapTolerance, levelData);
      this.activeRenderer = new CanvasRenderer(this.gameContainer, this.activeGame, this.audio);
    } else if (gameId === 'counting') {
      this.activeGame = new CountingGame(
        this.config.countingGame.bubbleCount,
        this.config.countingGame.floatSpeedRange,
        this.config.countingGame.bubbleColors
      );
      this.activeRenderer = new DOMRenderer(this.gameContainer, this.activeGame, this.audio);
    }

    // Initialize Game & Renderer
    if (this.activeGame && this.activeRenderer) {
      // Listen for game completion to award stars
      this.activeGame.addEventListener('statechanged', (state) => {
        if (state.status === 'COMPLETED' && !this.isSuccessModalShown) {
          setTimeout(() => this.showSuccessModal(), 600);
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

  // Activity observer for guiding toddler interactions (blinking cues)
  startInactivityObserver() {
    this.resetInactivityTimer();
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
    // Only show guidance if in active game and game is currently PLAYING
    if (!this.activeGame || this.activeGame.state.status !== 'PLAYING') return;

    this.removeGuidanceCue();

    // Create a cute blinking magic hand hint on screen
    const hand = document.createElement('div');
    hand.id = 'toddler-guidance-cue';
    hand.className = 'magic-hand-cue';
    hand.innerHTML = '👉✨';

    // Place hint close to the first uncompleted target
    const gameState = this.activeGame.getState();
    let targetX = 400;
    let targetY = 300;

    if (this.activeGame.state.gameId === 'matching') {
      const unmatched = gameState.items.find(i => !i.isMatched);
      if (unmatched) {
        // Map 0-1000 percentage coordinate to viewport pixels within container
        const rect = this.gameContainer.getBoundingClientRect();
        targetX = rect.left + (unmatched.currentX / 1000) * rect.width;
        targetY = rect.top + (unmatched.currentY / 1000) * rect.height - 20;
      }
    } else if (this.activeGame.state.gameId === 'painting') {
      // Highlight a paint region or color palette circle
      const palette = document.querySelector('.paint-palette');
      if (palette) {
        const rect = palette.getBoundingClientRect();
        targetX = rect.left + rect.width / 2;
        targetY = rect.top - 40;
      }
    } else if (this.activeGame.state.gameId === 'jigsaw') {
      const unsnapped = gameState.pieces.find(p => !p.isSnapped);
      if (unsnapped) {
        const rect = this.gameContainer.getBoundingClientRect();
        targetX = rect.left + (unsnapped.currentX / 1000) * rect.width;
        targetY = rect.top + (unsnapped.currentY / 1000) * rect.height - 20;
      }
    } else if (this.activeGame.state.gameId === 'counting') {
      const activeBubble = gameState.bubbles.find(b => !b.isPopped);
      if (activeBubble) {
        const rect = this.gameContainer.getBoundingClientRect();
        targetX = rect.left + (activeBubble.x / 1000) * rect.width;
        targetY = rect.top + (activeBubble.y / 1000) * rect.height;
      }
    }

    hand.style.left = `${targetX}px`;
    hand.style.top = `${targetY}px`;
    document.body.appendChild(hand);
  }

  removeGuidanceCue() {
    const hand = document.getElementById('toddler-guidance-cue');
    if (hand) {
      hand.remove();
    }
  }

  getFallbackConfig() {
    return {
      "global": {
        "appName": "梦幻童话仙境",
        "customCursor": { "url": "assets/images/magic_wand.svg", "offsetX": 0, "offsetY": 0 },
        "themeColors": { "pastelPink": "#FFC6FF", "pastelBlue": "#BDB2FF", "pastelLavender": "#E8AEFF", "pastelMint": "#CAFFBF" },
        "bgmUrls": []
      },
      "matchingGame": {
        "snapRadius": 80,
        "levels": [{
          "levelId": 1,
          "items": [
            { "id": "matching_item_circle", "shape": "circle", "imageUrl": "assets/images/pet_circle.svg", "initialX": 150, "initialY": 650 },
            { "id": "matching_item_star", "shape": "star", "imageUrl": "assets/images/pet_star.svg", "initialX": 450, "initialY": 650 },
            { "id": "matching_item_heart", "shape": "heart", "imageUrl": "assets/images/pet_heart.svg", "initialX": 750, "initialY": 650 }
          ],
          "slots": [
            { "id": "matching_slot_circle", "shape": "circle", "targetX": 150, "targetY": 250 },
            { "id": "matching_slot_star", "shape": "star", "targetX": 450, "targetY": 250 },
            { "id": "matching_slot_heart", "shape": "heart", "targetX": 750, "targetY": 250 }
          ]
        }]
      },
      "paintingGame": {
        "palette": ["#FFADAD", "#FFD6A5", "#FDFFB6", "#CAFFBF", "#9BF6FF", "#BDB2FF", "#FFC6FF"],
        "illustrations": [{
          "id": "unicorn",
          "title": "小独角兽",
          "svgPath": "assets/images/unicorn.svg",
          "regions": [
            { "id": "horn", "name": "独角" },
            { "id": "body", "name": "身体" },
            { "id": "wing", "name": "翅膀" },
            { "id": "hair", "name": "头发" },
            { "id": "tail", "name": "尾巴" },
            { "id": "ground", "name": "魔法草地" }
          ]
        }]
      },
      "jigsawGame": {
        "snapTolerance": 30,
        "levels": [{
          "levelId": 1,
          "bgImageUrl": "assets/images/forest_bg.svg",
          "pieces": [
            { "id": "jigsaw_piece_1", "clipPath": "M 0 0 L 100 0 L 100 100 L 0 100 Z", "initialX": 150, "initialY": 650, "correctX": 150, "correctY": 200 },
            { "id": "jigsaw_piece_2", "clipPath": "M 100 0 L 200 0 L 200 100 L 100 100 Z", "initialX": 450, "initialY": 650, "correctX": 250, "correctY": 200 },
            { "id": "jigsaw_piece_3", "clipPath": "M 200 0 L 300 0 L 300 100 L 200 100 Z", "initialX": 750, "initialY": 650, "correctX": 350, "correctY": 200 }
          ]
        }]
      },
      "countingGame": {
        "bubbleCount": 5,
        "floatSpeedRange": [0.8, 1.8],
        "bubbleColors": ["#FFADAD", "#FFD6A5", "#FDFFB6", "#CAFFBF", "#9BF6FF", "#BDB2FF", "#FFC6FF"]
      }
    };
  }
}

// App bootstrapping
window.addEventListener('DOMContentLoaded', () => {
  window.app = new AppController();
  window.app.initialize();
});

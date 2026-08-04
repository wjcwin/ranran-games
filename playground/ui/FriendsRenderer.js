/**
 * FriendsRenderer.js
 * 汪汪公主乐园统一 Canvas 渲染层
 *
 * 负责 4 款游戏的可爱角色绘制（小狗/小猪/恐龙宝宝/狗狗公主）、
 * 鼠标点击交互、粒子特效与 60 FPS 动画循环。
 * 所有角色均为程序化矢量绘制，零图片资源加载。
 */

class FriendsRenderer {
  constructor(container, gameCore, audio, config) {
    this.container = container;
    this.gameCore = gameCore;
    this.audio = audio;
    this.config = config;

    this.canvas = null;
    this.ctx = null;
    this.animationFrameId = null;
    this.time = 0;

    this.hitRects = [];
    this.particles = [];
    this.lastStatus = null;
    this.lastStars = 0;

    this.boundMouseDown = this.onMouseDown.bind(this);
    this.boundTouchStart = this.onTouchStart.bind(this);
  }

  initialize() {
    this.container.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'friends-canvas-wrapper';

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.config.global.canvasWidth || 800;
    this.canvas.height = this.config.global.canvasHeight || 520;
    this.canvas.className = 'friends-canvas';
    this.ctx = this.canvas.getContext('2d');

    wrapper.appendChild(this.canvas);
    this.container.appendChild(wrapper);

    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    this.canvas.addEventListener('touchstart', this.boundTouchStart, { passive: false });

    const state = this.gameCore.getState();
    this.lastStatus = state.status;
    this.lastStars = state.stars || 0;

    this.startLoop();
  }

  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('mousedown', this.boundMouseDown);
      this.canvas.removeEventListener('touchstart', this.boundTouchStart);
    }
    this.container.innerHTML = '';
  }

  getEventCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.round(((clientX - rect.left) / rect.width) * this.canvas.width),
      y: Math.round(((clientY - rect.top) / rect.height) * this.canvas.height)
    };
  }

  startLoop() {
    const loop = (timestamp) => {
      this.time = timestamp / 1000 || 0;

      const state = this.gameCore.getState();
      if (state.status === 'COMPLETED' && this.lastStatus !== 'COMPLETED') {
        this.audio.playFanfare();
        this.spawnConfetti();
      }
      this.lastStatus = state.status;

      if (this.gameCore.update) {
        this.gameCore.update();
      }

      this.updateParticles();
      this.draw();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  /* =========================================================================
   * 绘制调度
   * ========================================================================= */
  draw() {
    const state = this.gameCore.getState();
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.hitRects = [];

    if (state.gameId === 'ballBounce') {
      this.drawBallBounce(state);
    } else if (state.gameId === 'puddleJump') {
      this.drawPuddleJump(state);
    } else if (state.gameId === 'princessBall') {
      this.drawPrincessBall(state);
    } else if (state.gameId === 'dinoDay') {
      this.drawDinoDay(state);
    }

    this.drawParticles();
  }

  drawBallBounce(state) {
    const cfg = this.config.ballBounceGame;
    const colors = this.config.global.characters.puppy;
    const groundY = cfg.groundY;

    this.drawMeadow(groundY);

    const ballX = state.ball.x;
    const ballY = groundY - state.ball.height;

    // 皮球地面影子（随高度缩小）
    const shadowScale = Math.max(0.35, 1 - state.ball.height / 320);
    this.ctx.fillStyle = 'rgba(74, 52, 63, 0.18)';
    this.ctx.beginPath();
    this.ctx.ellipse(ballX, groundY + 6, 26 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // 运动轨迹星点
    if (state.ball.height > 10) {
      this.ctx.fillStyle = 'rgba(255, 213, 79, 0.7)';
      for (let i = 0; i < 3; i++) {
        const tt = (this.time * 2 + i * 0.35) % 1;
        this.ctx.globalAlpha = 0.55 * (1 - tt);
        this.ctx.beginPath();
        this.ctx.arc(ballX - tt * 30, ballY + tt * 60, 4 - tt * 2, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.globalAlpha = 1;
    }

    // 大皮球（带压扁拉伸）
    const stretch = Math.max(-9, Math.min(9, state.ball.vy * 0.22));
    this.drawBall(ballX, ballY, 28, { stretch: stretch });

    // 小狗跑向皮球
    this.drawPuppy(ballX - 74, groundY, 1, colors, {
      bouncePulse: state.puppy.bouncePulse,
      cheer: state.puppy.cheer,
      wag: Math.sin(this.time * 6)
    });

    this.drawHint(state.hint);
    this.drawStarJar(state.stars, state.starTarget);
  }

  drawPuddleJump(state) {
    const colors = this.config.global.characters.pig;

    this.drawMeadow(460);

    state.puddles.forEach((puddle) => {
      const isNext = state.currentIndex < state.sequence.length &&
        puddle.id === state.sequence[state.currentIndex];
      this.drawPuddle(puddle, {
        isNext: isNext,
        glowPhase: state.glowPhase
      });
    });

    this.drawPig(state.pig.x, state.pig.y, 1, colors, {
      jumping: state.pig.jumping,
      wag: Math.sin(this.time * 5)
    });

    this.drawHint(state.hint);
    this.drawStarJar(state.stars, state.starTarget);
  }

  drawPrincessBall(state) {
    const colors = this.config.global.characters.princess;

    if (state.phase === 'DRESSING') {
      this.drawBallroom();

      const outfit = this.resolveOutfit(state.outfit);
      this.drawPrincess(400, 392, 1, colors, outfit, {
        twirling: false,
        wag: Math.sin(this.time * 4)
      });

      this.drawOutfitPalette(state);
      this.drawHint(state.hint);
    } else {
      this.drawBallroom();

      // 小公主转圈
      this.ctx.save();
      this.ctx.translate(400, 392);
      const angle = state.princess.twirling ? state.princess.twirlPhase * Math.PI * 2 : Math.sin(this.time * 2) * 0.08;
      this.ctx.rotate(angle);
      this.ctx.translate(-400, -392);
      const outfit = this.resolveOutfit(state.outfit);
      this.drawPrincess(400, 392, 1, colors, outfit, {
        twirling: state.princess.twirling,
        wag: Math.sin(this.time * 5)
      });
      this.ctx.restore();

      // 小伙伴一起跳舞
      const friends = state.friends;
      const friendPositions = [
        { x: 180, y: 470, scale: 0.7 },
        { x: 620, y: 470, scale: 0.7 },
        { x: 400, y: 490, scale: 0.6 }
      ];
      friends.forEach((friend, i) => {
        const pos = friendPositions[i] || friendPositions[0];
        const bob = Math.sin(friend.bobPhase) * 6;
        if (friend.kind === 'puppy') {
          this.drawPuppy(pos.x, pos.y + bob, pos.scale, this.config.global.characters.puppy, { wag: Math.sin(this.time * 6) });
        } else if (friend.kind === 'pig') {
          this.drawPig(pos.x, pos.y + bob, pos.scale, this.config.global.characters.pig, { wag: Math.sin(this.time * 5) });
        } else if (friend.kind === 'dino') {
          this.drawDino(pos.x, pos.y + bob, pos.scale, this.config.global.characters.dino, { pulse: 0 });
        }
      });

      this.drawHint(state.hint);
      this.drawStarJar(state.danceCount, state.danceTarget);
    }
  }

  drawDinoDay(state) {
    const colors = this.config.global.characters.dino;
    const activity = state.activities[state.activityIndex];
    const completedCount = state.activityIndex;

    this.drawMeadow(470);

    this.drawDino(400, 340, 1, colors, {
      pulse: state.dino.pulse,
      sleepy: state.dino.mood === 'sleepy'
    });

    if (activity) {
      if (activity.id === 'feed') {
        this.drawStrawberries(state);
      } else if (activity.id === 'play') {
        this.drawPlayBall(state);
      } else if (activity.id === 'dance') {
        this.drawDanceNotes(state);
      } else if (activity.id === 'sleep') {
        this.drawBed(state);
      }
      this.drawHint(activity.hint);
    }

    this.drawActivityDots(state.activities, completedCount);
    this.drawStarJar(completedCount, state.activities.length);
  }

  /* =========================================================================
   * 场景背景
   * ========================================================================= */
  drawMeadow(groundY) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    sky.addColorStop(0, this.config.global.themeColors.skyTop);
    sky.addColorStop(0.72, this.config.global.themeColors.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // 太阳
    ctx.fillStyle = '#FFE28A';
    ctx.beginPath();
    ctx.arc(78, 78, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(78, 78, 48, 0, Math.PI * 2);
    ctx.fill();

    // 云朵
    this.drawClouds();

    // 远山
    ctx.fillStyle = '#D9F2CC';
    ctx.beginPath();
    ctx.ellipse(180, groundY + 20, 240, 90, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#CDEABB';
    ctx.beginPath();
    ctx.ellipse(620, groundY + 24, 280, 100, 0, Math.PI, 0);
    ctx.fill();

    // 草地
    const grass = ctx.createLinearGradient(0, groundY - 10, 0, this.canvas.height);
    grass.addColorStop(0, this.config.global.themeColors.grass);
    grass.addColorStop(1, this.config.global.themeColors.grassDark);
    ctx.fillStyle = grass;
    ctx.fillRect(0, groundY - 10, this.canvas.width, this.canvas.height - groundY + 10);

    // 小花
    const flowerColors = ['#FF9EC4', '#FFD54F', '#C9A8F2', '#9BD3F7'];
    for (let i = 0; i < 12; i++) {
      const fx = (i * 137 + 40) % this.canvas.width;
      const fy = groundY + 18 + ((i * 53) % (this.canvas.height - groundY - 26));
      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF6';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBallroom() {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    sky.addColorStop(0, '#FDE7F1');
    sky.addColorStop(0.75, '#F3D9F2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawClouds();

    // 舞池地板
    ctx.fillStyle = '#FBE3EE';
    ctx.fillRect(0, 420, this.canvas.width, 100);
    ctx.strokeStyle = 'rgba(255, 143, 196, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 100, 420);
      ctx.lineTo(i * 100, this.canvas.height);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(this.canvas.width, 420);
    ctx.stroke();

    // 彩旗
    const flagColors = ['#FF9EC4', '#FFD54F', '#9BD3F7', '#A8E6B0', '#C9A8F2'];
    for (let i = 0; i < 16; i++) {
      const fx = 20 + i * 48;
      const sway = Math.sin(this.time * 2 + i * 0.4) * 4;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx, 18);
      ctx.lineTo(fx + 22, 34 + sway);
      ctx.lineTo(fx + 44, 18);
      ctx.closePath();
      ctx.fill();
    }

    // 背景星光
    for (let i = 0; i < 10; i++) {
      const sx = (i * 173 + 30) % 770;
      const sy = 60 + ((i * 97) % 320);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 1.5 + i));
      this.ctx.globalAlpha = tw;
      this.drawStar5(sx, sy, 5, 2.2, this.time + i);
      this.ctx.fillStyle = '#FFF3B0';
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    }
  }

  drawClouds() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 230 + this.time * 9) % (this.canvas.width + 140)) - 70;
      const cy = 46 + (i % 2) * 42;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 16, 0, Math.PI * 2);
      ctx.arc(cx + 42, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* =========================================================================
   * 角色绘制
   * ========================================================================= */
  drawPuppy(x, y, scale, colors, opts) {
    const ctx = this.ctx;
    const s = scale || 1;
    const p = (opts && opts.bouncePulse) || 0;
    const bob = p > 0 ? -Math.sin(p * Math.PI) * 14 * s : 0;
    const wag = (opts && opts.wag !== undefined) ? opts.wag : Math.sin(this.time * 5);
    const cheer = opts && opts.cheer;
    const headY = y - 94 * s + bob;

    // 腿
    ctx.fillStyle = colors.fur;
    this.roundRect(x - 30 * s, y - 34 * s, 18 * s, 34 * s, 8 * s);
    ctx.fill();
    this.roundRect(x + 12 * s, y - 34 * s, 18 * s, 34 * s, 8 * s);
    ctx.fill();

    // 身体
    ctx.fillStyle = colors.fur;
    ctx.beginPath();
    ctx.ellipse(x, y - 48 * s + bob * 0.3, 44 * s, 36 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // 肚皮
    ctx.fillStyle = colors.furLight;
    ctx.beginPath();
    ctx.ellipse(x, y - 42 * s + bob * 0.3, 26 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 尾巴
    ctx.save();
    ctx.translate(x - 42 * s, y - 64 * s + bob * 0.3);
    ctx.rotate(wag * 0.8);
    ctx.strokeStyle = colors.fur;
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-16 * s, -12 * s, -8 * s, -26 * s);
    ctx.stroke();
    ctx.restore();

    // 耳朵
    ctx.fillStyle = colors.ear;
    ctx.beginPath();
    ctx.ellipse(x - 33 * s, headY - 25 * s, 13 * s, 23 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 33 * s, headY - 25 * s, 13 * s, 23 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();
    // 内耳
    ctx.fillStyle = colors.furLight;
    ctx.beginPath();
    ctx.ellipse(x - 33 * s, headY - 21 * s, 6.5 * s, 12 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 33 * s, headY - 21 * s, 6.5 * s, 12 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 头
    ctx.fillStyle = colors.fur;
    ctx.beginPath();
    ctx.arc(x, headY, 40 * s, 0, Math.PI * 2);
    ctx.fill();

    // 口鼻
    ctx.fillStyle = '#FFF6EE';
    ctx.beginPath();
    ctx.ellipse(x, headY + 15 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5B4038';
    ctx.beginPath();
    ctx.ellipse(x, headY + 9 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5B4038';
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, headY + 14 * s, 7 * s, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // 眼睛
    this.drawEyes(x - 16 * s, x + 16 * s, headY - 3 * s, 6.5 * s, opts);

    // 腮红
    ctx.fillStyle = '#FFA9C4';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(x - 26 * s, headY + 8 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 26 * s, headY + 8 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 项圈
    ctx.fillStyle = colors.collar;
    this.roundRect(x - 18 * s, headY + 27 * s, 36 * s, 10 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = colors.badge || '#FFD54F';
    ctx.beginPath();
    ctx.arc(x, headY + 32 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();

    // 开心星星
    if (cheer) {
      this.drawStar5(x + 24 * s, headY - 34 * s, 9 * s, 4 * s, this.time);
      ctx.fillStyle = '#FFD54F';
      ctx.fill();
      this.drawStar5(x - 30 * s, headY - 22 * s, 6 * s, 2.6 * s, -this.time);
      ctx.fillStyle = '#FF9EC4';
      ctx.fill();
    }
  }

  drawPig(x, y, scale, colors, opts) {
    const ctx = this.ctx;
    const s = scale || 1;
    const jumping = opts && opts.jumping;
    const wag = (opts && opts.wag !== undefined) ? opts.wag : Math.sin(this.time * 5);
    const headY = y - 88 * s;

    // 腿
    ctx.fillStyle = colors.skin;
    this.roundRect(x - 28 * s, y - 30 * s, 16 * s, 30 * s, 7 * s);
    ctx.fill();
    this.roundRect(x + 12 * s, y - 30 * s, 16 * s, 30 * s, 7 * s);
    ctx.fill();

    // 身体
    ctx.fillStyle = colors.skin;
    ctx.beginPath();
    ctx.ellipse(x, y - 46 * s, 42 * s, 34 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.skinLight;
    ctx.beginPath();
    ctx.ellipse(x, y - 40 * s, 24 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 卷尾巴
    ctx.strokeStyle = colors.skin;
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - 42 * s, y - 58 * s, 9 * s, Math.PI * 0.5, Math.PI * 1.9 + wag * 0.4);
    ctx.stroke();

    // 耳朵
    ctx.fillStyle = colors.skin;
    ctx.beginPath();
    ctx.moveTo(x - 38 * s, headY - 24 * s);
    ctx.quadraticCurveTo(x - 46 * s, headY - 48 * s, x - 24 * s, headY - 34 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 38 * s, headY - 24 * s);
    ctx.quadraticCurveTo(x + 46 * s, headY - 48 * s, x + 24 * s, headY - 34 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.skinLight;
    ctx.beginPath();
    ctx.moveTo(x - 35 * s, headY - 27 * s);
    ctx.quadraticCurveTo(x - 40 * s, headY - 42 * s, x - 28 * s, headY - 33 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 35 * s, headY - 27 * s);
    ctx.quadraticCurveTo(x + 40 * s, headY - 42 * s, x + 28 * s, headY - 33 * s);
    ctx.closePath();
    ctx.fill();

    // 头
    ctx.fillStyle = colors.skin;
    ctx.beginPath();
    ctx.arc(x, headY, 38 * s, 0, Math.PI * 2);
    ctx.fill();

    // 猪鼻子
    ctx.fillStyle = colors.snout;
    ctx.beginPath();
    ctx.ellipse(x, headY + 14 * s, 19 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C76B8D';
    ctx.beginPath();
    ctx.arc(x - 7 * s, headY + 14 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.arc(x + 7 * s, headY + 14 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    // 嘴
    ctx.strokeStyle = '#C76B8D';
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, headY + 22 * s, 6 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 眼睛
    this.drawEyes(x - 15 * s, x + 15 * s, headY - 2 * s, 6.5 * s, opts);

    // 腮红
    ctx.fillStyle = '#FFA9C4';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x - 25 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 25 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 跳跃时的开心
    if (jumping) {
      this.drawStar5(x + 22 * s, headY - 30 * s, 7 * s, 3 * s, this.time);
      ctx.fillStyle = '#FFD54F';
      ctx.fill();
    }
  }

  drawDino(x, y, scale, colors, opts) {
    const ctx = this.ctx;
    const s = scale || 1;
    const pulse = (opts && opts.pulse) || 0;
    const sleepy = opts && opts.sleepy;
    const bounce = pulse > 0 ? -Math.sin(pulse * Math.PI) * 10 * s : 0;
    const headY = y - 86 * s + bounce * 0.4;

    // 尾巴
    ctx.strokeStyle = colors.skin;
    ctx.lineWidth = 16 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 40 * s, y - 52 * s);
    ctx.quadraticCurveTo(x - 70 * s, y - 66 * s, x - 76 * s, y - 40 * s + Math.sin(this.time * 4) * 4 * s);
    ctx.stroke();

    // 腿
    ctx.fillStyle = colors.skin;
    this.roundRect(x - 30 * s, y - 26 * s, 20 * s, 26 * s, 8 * s);
    ctx.fill();
    this.roundRect(x + 12 * s, y - 26 * s, 20 * s, 26 * s, 8 * s);
    ctx.fill();

    // 身体
    ctx.fillStyle = colors.skin;
    ctx.beginPath();
    ctx.ellipse(x, y - 42 * s + bounce * 0.4, 46 * s, 34 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // 肚皮
    ctx.fillStyle = colors.belly;
    ctx.beginPath();
    ctx.ellipse(x, y - 34 * s + bounce * 0.4, 28 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 背刺
    ctx.fillStyle = colors.spike;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 16 * s - 7 * s, y - 64 * s + bounce * 0.4 + Math.abs(i) * 4 * s);
      ctx.lineTo(x + i * 16 * s, y - 86 * s + bounce * 0.4 + Math.abs(i) * 2 * s);
      ctx.lineTo(x + i * 16 * s + 7 * s, y - 64 * s + bounce * 0.4 + Math.abs(i) * 4 * s);
      ctx.closePath();
      ctx.fill();
    }

    // 小手臂
    ctx.fillStyle = colors.skin;
    this.roundRect(x - 42 * s, y - 56 * s + bounce * 0.4, 14 * s, 9 * s, 4 * s);
    ctx.fill();
    this.roundRect(x + 30 * s, y - 56 * s + bounce * 0.4, 14 * s, 9 * s, 4 * s);
    ctx.fill();

    // 头
    ctx.fillStyle = colors.skin;
    ctx.beginPath();
    ctx.arc(x, headY, 38 * s, 0, Math.PI * 2);
    ctx.fill();

    // 头顶小花
    ctx.fillStyle = '#FF9EC4';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + this.time;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 8 * s, headY - 42 * s + Math.sin(a) * 6 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(x, headY - 42 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛（睡觉时闭上）
    this.drawEyes(x - 14 * s, x + 14 * s, headY - 2 * s, 8 * s, { sleepy: sleepy });

    // 微笑
    ctx.strokeStyle = '#3F7A3A';
    ctx.lineWidth = 2.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, headY + 12 * s, 9 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 腮红
    ctx.fillStyle = '#FFA9C4';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x - 24 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 24 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 睡觉 Zzz
    if (sleepy) {
      ctx.fillStyle = '#9B8FC0';
      ctx.font = '700 20px "Fredoka", "YouYuan", sans-serif';
      ctx.fillText('Z', x + 30 * s, headY - 30 * s);
      ctx.fillText('z', x + 44 * s, headY - 48 * s);
    }
  }

  drawPrincess(x, y, scale, colors, outfit, opts) {
    const ctx = this.ctx;
    const s = scale || 1;
    const twirling = opts && opts.twirling;
    const wag = (opts && opts.wag !== undefined) ? opts.wag : Math.sin(this.time * 4);
    const headY = y - 96 * s;
    const dressColor = (outfit && outfit.dress) ? outfit.dress.color : '#FF9EC4';
    const crownColor = (outfit && outfit.crown) ? outfit.crown.color : '#FFD54F';
    const shoeColor = (outfit && outfit.shoes) ? outfit.shoes.color : '#FF8FC4';
    const wandType = (outfit && outfit.wand) ? outfit.wand.id : 'star';
    const wandColor = (outfit && outfit.wand) ? outfit.wand.color : '#FFD54F';

    // 鞋
    ctx.fillStyle = shoeColor;
    this.roundRect(x - 32 * s, y - 10 * s, 20 * s, 10 * s, 5 * s);
    ctx.fill();
    this.roundRect(x + 12 * s, y - 10 * s, 20 * s, 10 * s, 5 * s);
    ctx.fill();

    // 裙摆
    const waistY = y - 64 * s;
    ctx.fillStyle = dressColor;
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, waistY);
    ctx.lineTo(x - 52 * s, y);
    ctx.lineTo(x + 52 * s, y);
    ctx.lineTo(x + 22 * s, waistY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, waistY + 6 * s);
    ctx.lineTo(x - 38 * s, y - 6 * s);
    ctx.lineTo(x - 16 * s, y - 6 * s);
    ctx.lineTo(x - 8 * s, waistY + 6 * s);
    ctx.closePath();
    ctx.fill();

    // 上身
    ctx.fillStyle = dressColor;
    ctx.beginPath();
    ctx.ellipse(x, waistY - 2 * s, 26 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 魔法棒
    ctx.save();
    ctx.strokeStyle = '#E8B96A';
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 40 * s, waistY - 8 * s);
    ctx.lineTo(x + 58 * s, waistY - 46 * s);
    ctx.stroke();
    if (wandType === 'heart') {
      this.drawHeart(x + 60 * s, waistY - 54 * s, 10 * s);
      ctx.fillStyle = wandColor;
      ctx.fill();
    } else {
      this.drawStar5(x + 60 * s, waistY - 54 * s, 12 * s, 5 * s, this.time);
      ctx.fillStyle = wandColor;
      ctx.fill();
    }
    ctx.restore();

    // 尾巴
    ctx.save();
    ctx.translate(x - 44 * s, y - 60 * s);
    ctx.rotate(wag * 0.7);
    ctx.strokeStyle = colors.fur;
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-16 * s, -10 * s, -9 * s, -24 * s);
    ctx.stroke();
    ctx.restore();

    // 耳朵
    ctx.fillStyle = colors.fur;
    ctx.beginPath();
    ctx.ellipse(x - 32 * s, headY - 26 * s, 12 * s, 22 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 32 * s, headY - 26 * s, 12 * s, 22 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.furLight;
    ctx.beginPath();
    ctx.ellipse(x - 32 * s, headY - 22 * s, 6 * s, 11 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 32 * s, headY - 22 * s, 6 * s, 11 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 头
    ctx.fillStyle = colors.fur;
    ctx.beginPath();
    ctx.arc(x, headY, 38 * s, 0, Math.PI * 2);
    ctx.fill();

    // 皇冠 / 蝴蝶结 / 花环
    if (outfit && outfit.crown && outfit.crown.id === 'bow') {
      this.drawBow(x, headY - 38 * s, 15 * s, crownColor);
    } else if (outfit && outfit.crown && outfit.crown.id === 'flower') {
      ctx.fillStyle = crownColor;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 8 * s, headY - 38 * s + Math.sin(a) * 6 * s, 5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(x, headY - 38 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.drawCrown(x, headY - 40 * s, 22 * s, crownColor);
    }

    // 口鼻
    ctx.fillStyle = '#FFF6EE';
    ctx.beginPath();
    ctx.ellipse(x, headY + 14 * s, 18 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5B4038';
    ctx.beginPath();
    ctx.ellipse(x, headY + 8 * s, 6 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5B4038';
    ctx.lineWidth = 2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, headY + 13 * s, 6 * s, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // 眼睛
    this.drawEyes(x - 15 * s, x + 15 * s, headY - 3 * s, 6.5 * s, opts);

    // 腮红
    ctx.fillStyle = '#FFA9C4';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(x - 24 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 24 * s, headY + 8 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 转圈星光
    if (twirling) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + this.time * 3;
        this.drawStar5(x + Math.cos(a) * 62 * s, headY - 10 * s + Math.sin(a) * 44 * s, 6 * s, 2.6 * s, a);
        ctx.fillStyle = ['#FFD54F', '#FF9EC4', '#9BD3F7', '#C9A8F2'][i];
        ctx.fill();
      }
    }
  }

  drawCrown(x, y, size, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - size, y + size * 0.55);
    ctx.lineTo(x - size, y - size * 0.15);
    ctx.lineTo(x - size * 0.55, y + size * 0.25);
    ctx.lineTo(x, y - size * 0.5);
    ctx.lineTo(x + size * 0.55, y + size * 0.25);
    ctx.lineTo(x + size, y - size * 0.15);
    ctx.lineTo(x + size, y + size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(x, y + size * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBow(x, y, size, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - size, y - size * 0.9, x - size * 0.8, y + size * 0.1);
    ctx.quadraticCurveTo(x - size * 0.9, y + size * 0.8, x, y);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + size, y - size * 0.9, x + size * 0.8, y + size * 0.1);
    ctx.quadraticCurveTo(x + size * 0.9, y + size * 0.8, x, y);
    ctx.fill();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEyes(x1, x2, y, r, opts) {
    const ctx = this.ctx;
    if (opts && opts.sleepy) {
      ctx.strokeStyle = '#4A343F';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x1, y, r * 0.8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(x2, y, r * 0.8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#4A343F';
    ctx.beginPath();
    ctx.arc(x1, y, r, 0, Math.PI * 2);
    ctx.arc(x2, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x1 - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    ctx.arc(x2 - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  /* =========================================================================
   * 道具绘制
   * ========================================================================= */
  drawBall(x, y, r, opts) {
    const ctx = this.ctx;
    const stretch = opts && opts.stretch ? opts.stretch : 0;
    const w = r * 2 + stretch;
    const h = r * 2 - stretch;

    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.2, x, y, r);
    grad.addColorStop(0, '#FFB3A7');
    grad.addColorStop(0.55, '#FF7A6B');
    grad.addColorStop(1, '#F05A4C');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 白色条纹
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, -0.55, 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, Math.PI - 0.55, Math.PI + 0.55);
    ctx.stroke();

    // 高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPuddle(puddle, opts) {
    const ctx = this.ctx;
    const isNext = opts && opts.isNext;
    const glowPhase = (opts && opts.glowPhase) || 0;

    // 泥坑外沿
    ctx.fillStyle = 'rgba(74, 52, 63, 0.12)';
    ctx.beginPath();
    ctx.ellipse(puddle.x, puddle.y + 4, puddle.radius + 5, puddle.radius * 0.42 + 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 泥坑本体（半透明水色）
    ctx.fillStyle = puddle.color + 'AA';
    ctx.beginPath();
    ctx.ellipse(puddle.x, puddle.y, puddle.radius, puddle.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 波纹
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(puddle.x, puddle.y, puddle.radius * 0.62, puddle.radius * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(puddle.x, puddle.y, puddle.radius * 0.34, puddle.radius * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 当前目标泥坑：发光 + 跳动星星提示
    if (isNext) {
      const glow = 0.55 + 0.45 * Math.sin(glowPhase * 2);
      ctx.save();
      ctx.shadowColor = puddle.color;
      ctx.shadowBlur = 14 + glow * 10;
      ctx.fillStyle = puddle.color;
      ctx.beginPath();
      ctx.ellipse(puddle.x, puddle.y, puddle.radius, puddle.radius * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bobY = puddle.y - puddle.radius * 0.7 - Math.sin(glowPhase * 3) * 6;
      this.drawStar5(puddle.x, bobY, 11, 4.6, glowPhase);
      ctx.fillStyle = '#FFD54F';
      ctx.fill();
    }
  }

  drawStrawberries(state) {
    const ctx = this.ctx;
    const progress = state.activities[0].progress;
    const positions = [
      { x: 210, y: 330 },
      { x: 560, y: 300 },
      { x: 650, y: 350 }
    ];

    for (let i = progress; i < positions.length; i++) {
      const pos = positions[i];
      const bob = Math.sin(this.time * 3 + i) * 5;
      this.drawStrawberry(pos.x, pos.y + bob, 15);
      this.hitRects.push({
        type: 'activity',
        x: pos.x - 26,
        y: pos.y - 24 + bob,
        w: 52,
        h: 48,
        data: 'feed'
      });
    }
  }

  drawStrawberry(x, y, size) {
    const ctx = this.ctx;
    ctx.fillStyle = '#FF6F91';
    ctx.beginPath();
    ctx.moveTo(x, y + size);
    ctx.bezierCurveTo(x - size, y + size * 0.2, x - size * 0.85, y - size * 0.85, x, y - size * 0.3);
    ctx.bezierCurveTo(x + size * 0.85, y - size * 0.85, x + size, y + size * 0.2, x, y + size);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(x - size * 0.25, y - size * 0.15, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // 叶子
    ctx.fillStyle = '#5FC96B';
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.45);
    ctx.quadraticCurveTo(x - size * 0.45, y - size * 0.75, x - size * 0.18, y - size * 0.95);
    ctx.quadraticCurveTo(x, y - size * 0.62, x + size * 0.18, y - size * 0.95);
    ctx.quadraticCurveTo(x + size * 0.45, y - size * 0.75, x, y - size * 0.45);
    ctx.closePath();
    ctx.fill();
    // 籽
    ctx.fillStyle = '#FFE28A';
    for (let i = 0; i < 4; i++) {
      const a = -0.5 + i * 0.35;
      ctx.beginPath();
      ctx.arc(x + Math.sin(a) * size * 0.35, y + Math.cos(a) * size * 0.28 - size * 0.1, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayBall(state) {
    const ctx = this.ctx;
    const progress = state.activities[1] ? state.activities[1].progress : 0;
    if (progress >= 3) return;
    const bob = Math.abs(Math.sin(this.time * 2.2)) * 26;
    const bx = 560;
    const by = 360 - bob;
    this.drawBall(bx, by, 24, { stretch: Math.sin(this.time * 2.2) * 6 });
    ctx.fillStyle = 'rgba(74, 52, 63, 0.18)';
    ctx.beginPath();
    ctx.ellipse(bx, 366, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    this.hitRects.push({
      type: 'activity',
      x: bx - 34,
      y: by - 30,
      w: 68,
      h: 60,
      data: 'play'
    });
  }

  drawDanceNotes(state) {
    const ctx = this.ctx;
    const progress = state.activities[2] ? state.activities[2].progress : 0;
    const positions = [
      { x: 540, y: 300 },
      { x: 630, y: 260 },
      { x: 590, y: 350 }
    ];
    for (let i = progress; i < positions.length; i++) {
      const pos = positions[i];
      const bob = Math.sin(this.time * 4 + i * 1.8) * 6;
      this.drawMusicNote(pos.x, pos.y + bob, ['#FF8FC4', '#9BD3F7', '#C9A8F2'][i]);
      this.hitRects.push({
        type: 'activity',
        x: pos.x - 30,
        y: pos.y - 34 + bob,
        w: 60,
        h: 66,
        data: 'dance'
      });
    }
  }

  drawMusicNote(x, y, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x - 12, y + 14, 11, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 4, y - 14, 5, 28);
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 14);
    ctx.quadraticCurveTo(x + 18, y - 22, x + 22, y - 8);
    ctx.quadraticCurveTo(x + 18, y - 2, x + 10, y - 8);
    ctx.closePath();
    ctx.fill();
  }

  drawBed(state) {
    const ctx = this.ctx;
    const progress = state.activities[3] ? state.activities[3].progress : 0;
    const bx = 580;
    const by = 410;

    // 床架
    ctx.fillStyle = '#C99A6B';
    this.roundRect(bx - 70, by - 46, 140, 12, 6);
    ctx.fill();
    this.roundRect(bx - 62, by - 50, 12, 50, 5);
    ctx.fill();
    this.roundRect(bx + 50, by - 50, 12, 50, 5);
    ctx.fill();

    // 枕头
    ctx.fillStyle = '#FFF8F0';
    this.roundRect(bx - 55, by - 52, 46, 16, 8);
    ctx.fill();

    // 被子
    ctx.fillStyle = '#FFB3CF';
    this.roundRect(bx - 60, by - 42, 120, 36, 12);
    ctx.fill();
    ctx.fillStyle = '#FFF3B0';
    this.drawStar5(bx - 30, by - 28, 5, 2.2, 0.4);
    ctx.fill();
    this.drawStar5(bx + 10, by - 24, 4, 1.8, 0.9);
    ctx.fill();

    if (progress === 0) {
      this.hitRects.push({
        type: 'activity',
        x: bx - 74,
        y: by - 58,
        w: 148,
        h: 62,
        data: 'sleep'
      });
    }

    // 哄睡爱心提示
    if (progress > 0) {
      ctx.fillStyle = '#FFD54F';
      ctx.font = '700 22px "Fredoka", "YouYuan", sans-serif';
      ctx.fillText('晚安~', bx, by - 62);
    }
  }

  /* =========================================================================
   * 装扮界面
   * ========================================================================= */
  drawOutfitPalette(state) {
    const ctx = this.ctx;
    const options = this.config.princessBallGame.outfitOptions;
    const groups = [
      { category: 'dress', icon: '👗', list: options.dress },
      { category: 'crown', icon: '👑', list: options.crown },
      { category: 'shoes', icon: '👟', list: options.shoes },
      { category: 'wand', icon: '✨', list: options.wand }
    ];

    const cardW = 118;
    const cardH = 50;
    const gap = 8;
    let x = 30;
    let rowY = 408;

    groups.forEach(group => {
      group.list.forEach(opt => {
        if (x + cardW > 780) {
          x = 30;
          rowY += cardH + 8;
        }
        const selected = state.outfit[group.category] === opt.id;

        ctx.fillStyle = selected ? '#FFF6D8' : 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = selected ? '#FFB74D' : 'rgba(74, 52, 63, 0.14)';
        ctx.lineWidth = selected ? 3 : 1.5;
        this.roundRect(x, rowY, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = opt.color;
        ctx.beginPath();
        ctx.arc(x + 22, rowY + cardH / 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#5B4038';
        ctx.font = '600 15px "Fredoka", "YouYuan", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(group.icon + ' ' + opt.name, x + 42, rowY + 25);

        this.hitRects.push({
          type: 'outfit',
          x: x,
          y: rowY,
          w: cardW,
          h: cardH,
          data: { category: group.category, optionId: opt.id }
        });

        x += cardW + gap;
      });
    });

    // 全部装扮完成 → 舞会按钮
    if (state.dressedCount >= this.outfitCategoryCount()) {
      const btn = { x: 612, y: 56, w: 168, h: 50 };
      const pulse = 1 + Math.sin(this.time * 4) * 0.04;
      ctx.save();
      ctx.translate(btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.scale(pulse, pulse);
      ctx.translate(-(btn.x + btn.w / 2), -(btn.y + btn.h / 2));
      ctx.fillStyle = '#FF8FC4';
      this.roundRect(btn.x, btn.y, btn.w, btn.h, 25);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.font = '700 20px "Fredoka", "YouYuan", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('开始舞会 💖', btn.x + btn.w / 2, btn.y + 33);
      ctx.restore();

      this.hitRects.push({
        type: 'dance',
        x: btn.x,
        y: btn.y,
        w: btn.w,
        h: btn.h,
        data: 'startDance'
      });
    }
  }

  outfitCategoryCount() {
    return Object.keys(this.config.princessBallGame.outfitOptions).length;
  }

  resolveOutfit(outfit) {
    const options = this.config.princessBallGame.outfitOptions;
    const resolved = {};
    Object.keys(outfit || {}).forEach(category => {
      const id = outfit[category];
      const match = (options[category] || []).find(o => o.id === id);
      resolved[category] = match || null;
    });
    return resolved;
  }

  /* =========================================================================
   * 顶部 HUD
   * ========================================================================= */
  drawHint(text) {
    if (!text) return;
    const ctx = this.ctx;
    ctx.font = '700 23px "Fredoka", "YouYuan", sans-serif';
    const width = ctx.measureText(text).width;
    const x = (this.canvas.width - width) / 2 - 22;
    const y = 28;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    this.roundRect(x, y - 19, width + 44, 40, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 143, 196, 0.35)';
    ctx.lineWidth = 2;
    this.roundRect(x, y - 19, width + 44, 40, 20);
    ctx.stroke();

    ctx.fillStyle = '#7B4A5C';
    ctx.textAlign = 'center';
    ctx.fillText(text, this.canvas.width / 2, y + 7);
  }

  drawStarJar(stars, target) {
    const ctx = this.ctx;
    const jx = 716;
    const jy = 46;
    const w = 78;
    const h = 82;
    const full = stars >= target;

    // 玻璃罐
    ctx.fillStyle = full ? 'rgba(255, 241, 176, 0.95)' : 'rgba(255, 255, 255, 0.75)';
    this.roundRect(jx - w / 2, jy - h / 2, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = full ? '#FFB74D' : 'rgba(74, 52, 63, 0.25)';
    ctx.lineWidth = 2.5;
    this.roundRect(jx - w / 2, jy - h / 2, w, h, 18);
    ctx.stroke();

    // 罐口
    ctx.fillStyle = '#C99A6B';
    this.roundRect(jx - w / 2 + 6, jy - h / 2 - 6, w - 12, 12, 4);
    ctx.fill();

    // 罐内星星
    const maxCols = 2;
    const cols = Math.min(maxCols, Math.ceil(target / 2) || 1);
    for (let i = 0; i < Math.min(stars, target); i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const sx = jx - w / 2 + 22 + col * 26;
      const sy = jy - h / 2 + 22 + row * 26;
      const pulse = full ? Math.sin(this.time * 3 + i) * 1.5 : 0;
      this.drawStar5(sx, sy, 9 + pulse, 3.8, i * 0.5);
      ctx.fillStyle = '#FFD54F';
      ctx.fill();
    }

    // 完成闪光
    if (full) {
      ctx.fillStyle = '#FFF3B0';
      ctx.font = '700 16px "Fredoka", "YouYuan", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('满啦!', jx, jy + h / 2 + 20);
    }
  }

  drawActivityDots(activities, completedCount) {
    const ctx = this.ctx;
    const icons = ['🍓', '⚽', '🎵', '😴'];
    activities.forEach((activity, i) => {
      const x = 46 + i * 42;
      const y = 42;
      const done = i < completedCount;
      ctx.fillStyle = done ? '#FFE28A' : 'rgba(255, 255, 255, 0.8)';
      ctx.strokeStyle = done ? '#FFB74D' : 'rgba(74, 52, 63, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(icons[i] || '•', x, y + 6);
    });
  }

  /* =========================================================================
   * 交互
   * ========================================================================= */
  onMouseDown(e) {
    e.preventDefault();
    this.handleClick(this.getEventCoords(e));
  }

  onTouchStart(e) {
    e.preventDefault();
    this.handleClick(this.getEventCoords(e));
  }

  handleClick(coords) {
    const state = this.gameCore.getState();

    if (state.gameId === 'ballBounce') {
      this.audio.playBounce();
      const before = state.stars;
      this.gameCore.dispatch({ type: 'BounceAction', x: coords.x });
      const after = this.gameCore.getState();
      if (after.stars > before) {
        this.audio.playChime(after.stars - 1);
        this.spawnStars(after.ball.x, this.config.ballBounceGame.groundY - after.ball.height, 6);
      }
      return;
    }

    if (state.gameId === 'puddleJump') {
      const puddle = this.findPuddleAt(coords);
      if (!puddle) return;
      this.gameCore.dispatch({ type: 'JumpAction', puddleId: puddle.id });
      const after = this.gameCore.getState();
      if (after.lastJumpCorrect) {
        this.audio.playChime(after.stars - 1);
        this.audio.playSplash();
        this.spawnStars(puddle.x, puddle.y - 20, 8);
      } else {
        this.audio.playPop();
        this.audio.playSplash();
      }
      return;
    }

    if (state.gameId === 'princessBall') {
      if (state.phase === 'DRESSING') {
        const outfitHit = this.findHitRect(coords, 'outfit');
        if (outfitHit) {
          this.audio.playPop();
          this.gameCore.dispatch({
            type: 'SelectOutfitAction',
            category: outfitHit.data.category,
            optionId: outfitHit.data.optionId
          });
          const after = this.gameCore.getState();
          if (after.dressedCount >= this.outfitCategoryCount()) {
            this.audio.playSparkle();
          }
          return;
        }
        const danceHit = this.findHitRect(coords, 'dance');
        if (danceHit) {
          this.audio.playSparkle();
          this.gameCore.dispatch({ type: 'StartDanceAction' });
        }
      } else {
        this.audio.playTwirl();
        this.gameCore.dispatch({ type: 'TwirlAction' });
        this.spawnStars(400, 330, 10);
      }
      return;
    }

    if (state.gameId === 'dinoDay') {
      const activity = state.activities[state.activityIndex];
      if (!activity) return;
      const hit = this.findHitRect(coords, 'activity');
      if (hit && hit.data === activity.id) {
        const progressBefore = activity.progress;
        this.gameCore.dispatch({ type: 'ActivityAction', activityType: activity.id });
        const after = this.gameCore.getState();
        const progressAfter = after.activities[after.activityIndex] ? after.activities[after.activityIndex].progress : 0;
        if (activity.id === 'feed') {
          this.audio.playPop();
          this.spawnStars(hit.x + hit.w / 2, hit.y, 5);
        } else if (activity.id === 'play') {
          this.audio.playBounce();
          this.spawnStars(hit.x + hit.w / 2, hit.y, 5);
        } else if (activity.id === 'dance') {
          this.audio.playChime(progressBefore % 6);
          this.spawnStars(hit.x + hit.w / 2, hit.y, 6);
        } else if (activity.id === 'sleep') {
          this.audio.playSnore();
          this.spawnStars(hit.x + hit.w / 2, hit.y, 8);
        }
      }
    }
  }

  findPuddleAt(coords) {
    const state = this.gameCore.getState();
    for (let i = state.puddles.length - 1; i >= 0; i--) {
      const p = state.puddles[i];
      const dx = coords.x - p.x;
      const dy = coords.y - p.y;
      const hitRadius = p.radius * 1.7;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return p;
      }
    }
    return null;
  }

  findHitRect(coords, type) {
    for (let i = this.hitRects.length - 1; i >= 0; i--) {
      const r = this.hitRects[i];
      if (r.type !== type) continue;
      if (coords.x >= r.x && coords.x <= r.x + r.w &&
          coords.y >= r.y && coords.y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  /* =========================================================================
   * 粒子特效
   * ========================================================================= */
  spawnStars(x, y, count) {
    const colors = ['#FFD54F', '#FF9EC4', '#9BD3F7', '#C9A8F2', '#A8E6B0'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        life: 1,
        decay: 0.018 + Math.random() * 0.018,
        size: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: Math.random() > 0.35 ? 'star' : 'dot'
      });
    }
  }

  spawnConfetti() {
    for (let i = 0; i < 42; i++) {
      const x = Math.random() * this.canvas.width;
      this.particles.push({
        x: x,
        y: -10 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 1 + Math.random() * 2.2,
        life: 1,
        decay: 0.006 + Math.random() * 0.006,
        size: 5 + Math.random() * 7,
        color: ['#FFD54F', '#FF9EC4', '#9BD3F7', '#A8E6B0', '#C9A8F2'][Math.floor(Math.random() * 5)],
        type: Math.random() > 0.4 ? 'star' : 'dot'
      });
    }
  }

  updateParticles() {
    this.particles = this.particles.filter(p => p.life > 0);
    if (this.particles.length > 260) {
      this.particles = this.particles.slice(this.particles.length - 260);
    }
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= p.decay;
    });
  }

  drawParticles() {
    const ctx = this.ctx;
    this.particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.type === 'star') {
        this.drawStar5(p.x, p.y, p.size * 0.55, p.size * 0.24, p.life * 6);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  /* =========================================================================
   * 引导目标（供 3 秒静默引导使用）
   * ========================================================================= */
  getGuidanceTarget() {
    const state = this.gameCore.getState();
    if (state.gameId === 'ballBounce') {
      return { x: state.ball.x, y: this.config.ballBounceGame.groundY - 60 };
    }
    if (state.gameId === 'puddleJump') {
      const nextId = state.sequence[state.currentIndex];
      const puddle = state.puddles.find(p => p.id === nextId);
      return puddle ? { x: puddle.x, y: puddle.y - 30 } : null;
    }
    if (state.gameId === 'princessBall') {
      if (state.phase === 'DRESSING') {
        const card = this.hitRects.find(r => r.type === 'outfit' && state.outfit[r.data.category] === null);
        return card ? { x: card.x + card.w / 2, y: card.y - 8 } : { x: 700, y: 80 };
      }
      return { x: 400, y: 300 };
    }
    if (state.gameId === 'dinoDay') {
      const act = this.hitRects.find(r => r.type === 'activity');
      return act ? { x: act.x + act.w / 2, y: act.y + act.h / 2 } : { x: 400, y: 300 };
    }
    return null;
  }

  /* =========================================================================
   * 几何工具
   * ========================================================================= */
  roundRect(x, y, w, h, r) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  drawStar5(cx, cy, outerR, innerR, rotation) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * (2 * Math.PI / 5) + (rotation || 0);
      const b = a + Math.PI / 5;
      ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      ctx.lineTo(cx + Math.cos(b) * innerR, cy + Math.sin(b) * innerR);
    }
    ctx.closePath();
  }

  drawHeart(cx, cy, size) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.3);
    ctx.bezierCurveTo(cx + size, cy - size * 0.7, cx + size * 0.6, cy - size * 1.2, cx, cy - size * 0.55);
    ctx.bezierCurveTo(cx - size * 0.6, cy - size * 1.2, cx - size, cy - size * 0.7, cx, cy + size * 0.3);
    ctx.closePath();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FriendsRenderer };
} else {
  window.FriendsRenderer = FriendsRenderer;
}

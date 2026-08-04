/**
 * BallBounceGame.js
 * 汪汪弹皮球游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 *
 * 小狗用爪子拍大皮球，点一下球就弹起来，越弹越高、音调越高。
 * 每弹一次收集一颗星星，装满星星罐大家一起撒花跳舞。
 * 零挫败设计：皮球永远不会掉，只会越弹越开心。
 */
(function () {
let _BallBounceParentClass;
if (typeof require !== 'undefined') {
  _BallBounceParentClass = require('./GameCore').BaseGame;
} else {
  _BallBounceParentClass = window.BaseGame;
}

class BallBounceGame extends _BallBounceParentClass {
  constructor(config) {
    super('ballBounce', config || {});

    const cfg = this.config;
    const start = cfg.ballStart || { x: 400, y: 460 };

    this.setState({
      ball: {
        x: start.x,
        y: start.y,
        height: 0,
        vy: 0
      },
      puppy: {
        x: start.x,
        bouncePulse: 0,
        cheer: false
      },
      stars: 0,
      bounceCount: 0,
      starTarget: cfg.starTarget || 8,
      hint: cfg.hint || '点一下，让皮球弹起来！'
    });
  }

  handleAction(action) {
    const state = this.getState();
    if (action.type !== 'BounceAction') return false;

    const cfg = this.config;
    const range = cfg.ballXRange || [70, 730];
    const x = Math.max(range[0], Math.min(range[1], Number(action.x) || state.ball.x));
    const velocity = (cfg.launchVelocity || 24) + state.stars * (cfg.extraVelocityPerStar || 0.8);
    const stars = Math.min(state.starTarget, state.stars + 1);

    this.setState({
      ball: Object.assign({}, state.ball, {
        x: x,
        height: Math.max(state.ball.height, 2),
        vy: velocity
      }),
      puppy: Object.assign({}, state.puppy, {
        x: x,
        bouncePulse: 1,
        cheer: stars >= state.starTarget
      }),
      stars: stars,
      bounceCount: state.bounceCount + 1
    });

    if (stars >= state.starTarget) {
      this.complete();
    }

    return true;
  }

  /**
   * 物理更新：重力积分 + 落地自动轻弹（皮球永远不停）
   */
  update() {
    const state = this.getState();
    if (state.status !== 'PLAYING') return false;

    const cfg = this.config;
    const gravity = cfg.gravity || 1.1;

    // vy 为正表示向上；重力每帧向下累减
    let height = state.ball.height + state.ball.vy;
    let vy = state.ball.vy - gravity;

    if (height <= 0) {
      height = 0;
      const damped = Math.abs(vy) * (cfg.autoBounceDamping || 0.58);
      vy = damped >= (cfg.minAutoBounceVelocity || 1.2) ? damped : 0;
    }

    // 小狗快乐地跑向皮球
    const puppyX = state.puppy.x + (state.ball.x - state.puppy.x) * 0.18;
    const bouncePulse = Math.max(0, state.puppy.bouncePulse - 0.04);

    this.setState({
      ball: Object.assign({}, state.ball, { height: height, vy: vy }),
      puppy: Object.assign({}, state.puppy, {
        x: Math.round(puppyX * 10) / 10,
        bouncePulse: bouncePulse
      })
    });

    return true;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BallBounceGame };
} else {
  window.BallBounceGame = BallBounceGame;
}
})();

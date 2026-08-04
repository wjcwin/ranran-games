/**
 * PuddleJumpGame.js
 * 跳跳猪跳泥坑游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 *
 * 粉色小猪一家，跟着发光泥坑的节拍跳进去，溅出彩色水花。
 * 跳对了会得到星星，跳错了也没关系——小猪依然开心地跳（零惩罚）。
 */
(function () {
let _PuddleJumpParentClass;
if (typeof require !== 'undefined') {
  _PuddleJumpParentClass = require('./GameCore').BaseGame;
} else {
  _PuddleJumpParentClass = window.BaseGame;
}

class PuddleJumpGame extends _PuddleJumpParentClass {
  constructor(config) {
    super('puddleJump', config || {});

    const cfg = this.config;
    const puddles = (cfg.puddles || []).map(p => Object.assign({}, p));
    const sequence = cfg.sequence || puddles.map(p => p.id);
    const pigStart = cfg.pigStart || { x: 100, y: 460 };

    this.setState({
      puddles: puddles,
      sequence: sequence,
      currentIndex: 0,
      stars: 0,
      starTarget: cfg.starTarget || sequence.length,
      lastJumpCorrect: false,
      pig: {
        x: pigStart.x,
        y: pigStart.y,
        jumping: false,
        jumpPhase: 0,
        jumpStartX: pigStart.x,
        jumpStartY: pigStart.y,
        jumpTargetX: pigStart.x,
        jumpTargetY: pigStart.y
      },
      glowPhase: 0,
      hint: cfg.hint || '跟着节拍，跳进发光的泥坑！'
    });
  }

  handleAction(action) {
    const state = this.getState();
    if (action.type !== 'JumpAction') return false;

    const puddle = state.puddles.find(p => p.id === action.puddleId);
    if (!puddle) return false;

    const isCorrect = state.currentIndex < state.sequence.length &&
      action.puddleId === state.sequence[state.currentIndex];
    const stars = isCorrect ? Math.min(state.starTarget, state.stars + 1) : state.stars;
    const currentIndex = isCorrect ? state.currentIndex + 1 : state.currentIndex;

    this.setState({
      stars: stars,
      currentIndex: currentIndex,
      lastJumpCorrect: isCorrect,
      pig: Object.assign({}, state.pig, {
        jumping: true,
        jumpPhase: 0,
        jumpStartX: state.pig.x,
        jumpStartY: state.pig.y,
        jumpTargetX: puddle.x,
        jumpTargetY: puddle.y
      })
    });

    if (currentIndex >= state.sequence.length) {
      this.complete();
    }

    return true;
  }

  /**
   * 动画更新：小猪跳跃抛物线轨迹 + 泥坑节拍脉冲
   */
  update() {
    const state = this.getState();
    if (state.status !== 'PLAYING') return false;

    const cfg = this.config;
    const pig = state.pig;
    const newPig = Object.assign({}, pig);

    if (pig.jumping) {
      newPig.jumpPhase = Math.min(1, pig.jumpPhase + (cfg.jumpSpeed || 0.12));
      const t = newPig.jumpPhase;
      const x = pig.jumpStartX + (pig.jumpTargetX - pig.jumpStartX) * t;
      const y = pig.jumpStartY + (pig.jumpTargetY - pig.jumpStartY) * t -
        Math.sin(t * Math.PI) * (cfg.jumpHeight || 90);
      newPig.x = Math.round(x * 10) / 10;
      newPig.y = Math.round(y * 10) / 10;

      if (t >= 1) {
        newPig.jumping = false;
        newPig.x = pig.jumpTargetX;
        newPig.y = pig.jumpTargetY;
      }
    }

    this.setState({
      pig: newPig,
      glowPhase: state.glowPhase + (cfg.glowSpeed || 0.045)
    });

    return true;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PuddleJumpGame };
} else {
  window.PuddleJumpGame = PuddleJumpGame;
}
})();

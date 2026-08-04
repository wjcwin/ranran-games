/**
 * PrincessBallGame.js
 * 狗狗小公主舞会游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 *
 * 阶段一「装扮」：给小狗公主选裙子、皇冠、鞋子、魔法棒。
 * 阶段二「舞会」：公主随音乐跳舞，点一下她就转圈撒星星，攒满星光完成舞会。
 */
(function () {
let _PrincessBallParentClass;
if (typeof require !== 'undefined') {
  _PrincessBallParentClass = require('./GameCore').BaseGame;
} else {
  _PrincessBallParentClass = window.BaseGame;
}

class PrincessBallGame extends _PrincessBallParentClass {
  constructor(config) {
    super('princessBall', config || {});

    const cfg = this.config;
    this.outfitOptions = cfg.outfitOptions || {};
    this.outfitCategories = Object.keys(this.outfitOptions);

    const outfit = {};
    this.outfitCategories.forEach(category => {
      outfit[category] = null;
    });

    this.setState({
      phase: 'DRESSING',
      outfit: outfit,
      dressedCount: 0,
      danceCount: 0,
      danceTarget: cfg.danceTarget || 5,
      princess: { twirling: false, twirlPhase: 0 },
      friends: (cfg.friends || ['puppy', 'pig', 'dino']).map((kind, i) => ({
        id: 'friend_' + i,
        kind: kind,
        bobPhase: i * 0.4
      })),
      hint: cfg.hintDressing || '给小公主选漂亮的衣服吧！'
    });
  }

  handleAction(action) {
    const state = this.getState();

    if (action.type === 'SelectOutfitAction') {
      const category = action.category;
      const optionId = action.optionId;
      const categoryOptions = this.outfitOptions[category];
      const valid = categoryOptions && categoryOptions.some(o => o.id === optionId);
      if (!valid) return false;

      const wasNull = state.outfit[category] === null;
      const outfit = Object.assign({}, state.outfit);
      outfit[category] = optionId;
      const dressedCount = wasNull ? state.dressedCount + 1 : state.dressedCount;

      this.setState({
        outfit: outfit,
        dressedCount: dressedCount,
        hint: this.buildHint(dressedCount, state.phase)
      });

      return true;
    }

    if (action.type === 'StartDanceAction') {
      if (state.phase === 'DRESSING' && state.dressedCount >= this.outfitCategories.length) {
        this.setState({
          phase: 'DANCE',
          hint: this.config.hintDance || '点一点，让小公主转圈跳舞！'
        });
        return true;
      }
      return false;
    }

    if (action.type === 'TwirlAction') {
      if (state.phase !== 'DANCE') return false;

      const danceCount = Math.min(state.danceTarget, state.danceCount + 1);
      this.setState({
        danceCount: danceCount,
        princess: Object.assign({}, state.princess, {
          twirling: true,
          twirlPhase: 0
        })
      });

      if (danceCount >= state.danceTarget) {
        this.complete();
      }

      return true;
    }

    return false;
  }

  buildHint(dressedCount, phase) {
    if (phase === 'DANCE') return this.config.hintDance || '点一点，让小公主转圈跳舞！';
    const remaining = this.outfitCategories.length - dressedCount;
    if (remaining > 0) {
      return '还差 ' + remaining + ' 件就装扮好啦！';
    }
    return '真漂亮！点「开始舞会」吧！';
  }

  /**
   * 动画更新：转圈状态推进 + 小伙伴跳舞摆动
   */
  update() {
    const state = this.getState();
    if (state.status !== 'PLAYING') return false;

    const princess = Object.assign({}, state.princess);
    if (princess.twirling) {
      princess.twirlPhase = Math.min(1, princess.twirlPhase + 0.06);
      if (princess.twirlPhase >= 1) {
        princess.twirling = false;
      }
    }

    const friends = state.friends.map(f => Object.assign({}, f, {
      bobPhase: f.bobPhase + 0.035
    }));

    this.setState({ princess: princess, friends: friends });
    return true;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PrincessBallGame };
} else {
  window.PrincessBallGame = PrincessBallGame;
}
})();

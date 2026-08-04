/**
 * DinoDayGame.js
 * 恐龙宝宝的一天游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 *
 * 小小的、圆滚滚的恐龙宝宝，陪它度过快乐的一天：
 * 喂草莓 → 拍皮球 → 跳舞 → 睡觉。
 * 每完成一项活动就进入下一项，全部完成即收获星星。
 */
(function () {
let _DinoDayParentClass;
if (typeof require !== 'undefined') {
  _DinoDayParentClass = require('./GameCore').BaseGame;
} else {
  _DinoDayParentClass = window.BaseGame;
}

class DinoDayGame extends _DinoDayParentClass {
  constructor(config) {
    super('dinoDay', config || {});

    const activities = (this.config.activities || []).map(a => Object.assign({}, a, { progress: 0 }));

    this.setState({
      activities: activities,
      activityIndex: 0,
      currentActivityId: activities.length ? activities[0].id : null,
      dino: { pulse: 0, mood: 'happy' },
      hint: this.config.hint || '和恐龙宝宝玩一天吧！'
    });
  }

  handleAction(action) {
    const state = this.getState();
    if (action.type !== 'ActivityAction') return false;

    const activity = state.activities[state.activityIndex];
    if (!activity || activity.id !== action.activityType) return false;

    const activities = state.activities.map((a, i) => {
      if (i !== state.activityIndex) return a;
      return Object.assign({}, a, { progress: Math.min(a.target, a.progress + 1) });
    });

    const updated = activities[state.activityIndex];
    let activityIndex = state.activityIndex;
    if (updated.progress >= updated.target) {
      activityIndex = Math.min(activities.length, activityIndex + 1);
    }

    this.setState({
      activities: activities,
      activityIndex: activityIndex,
      currentActivityId: activityIndex < activities.length ? activities[activityIndex].id : null,
      dino: Object.assign({}, state.dino, { pulse: 1 })
    });

    if (activityIndex >= activities.length) {
      this.complete();
    }

    return true;
  }

  /**
   * 动画更新：恐龙宝宝快乐脉冲 + 睡觉时切换为安静心情
   */
  update() {
    const state = this.getState();
    if (state.status !== 'PLAYING') return false;

    this.setState({
      dino: Object.assign({}, state.dino, {
        pulse: Math.max(0, state.dino.pulse - 0.03),
        mood: state.currentActivityId === 'sleep' ? 'sleepy' : 'happy'
      })
    });

    return true;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DinoDayGame };
} else {
  window.DinoDayGame = DinoDayGame;
}
})();

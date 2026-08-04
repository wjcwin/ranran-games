/**
 * DinoDayGame.test.js
 * 恐龙宝宝的一天游戏核心逻辑单元测试
 */

const { DinoDayGame } = require('../core/DinoDayGame');

describe('DinoDayGame Core Logic', () => {
  const config = {
    activities: [
      { id: 'feed', name: '喂草莓', target: 3 },
      { id: 'play', name: '拍皮球', target: 3 },
      { id: 'dance', name: '跳舞', target: 3 },
      { id: 'sleep', name: '睡觉', target: 1 }
    ]
  };

  test('initializes at the first activity with zero progress', () => {
    const game = new DinoDayGame(config);
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.activityIndex).toBe(0);
    expect(state.currentActivityId).toBe('feed');
    expect(state.activities[0].progress).toBe(0);
  });

  test('a matching activity action advances progress', () => {
    const game = new DinoDayGame(config);
    game.start();
    game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    const state = game.getState();
    expect(state.activities[0].progress).toBe(1);
    expect(state.activityIndex).toBe(0);
  });

  test('a wrong activity action is ignored', () => {
    const game = new DinoDayGame(config);
    game.start();
    game.dispatch({ type: 'ActivityAction', activityType: 'dance' });
    const state = game.getState();
    expect(state.activities[0].progress).toBe(0);
    expect(state.activityIndex).toBe(0);
  });

  test('completing an activity moves to the next one', () => {
    const game = new DinoDayGame(config);
    game.start();
    for (let i = 0; i < 3; i++) {
      game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    }
    const state = game.getState();
    expect(state.activityIndex).toBe(1);
    expect(state.currentActivityId).toBe('play');
    expect(state.activities[1].progress).toBe(0);
  });

  test('progress caps at the activity target', () => {
    const game = new DinoDayGame(config);
    game.start();
    for (let i = 0; i < 6; i++) {
      game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    }
    const state = game.getState();
    expect(state.activities[0].progress).toBe(3);
    expect(state.activityIndex).toBe(1);
  });

  test('completes after the last activity', () => {
    const game = new DinoDayGame(config);
    game.start();
    game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    game.dispatch({ type: 'ActivityAction', activityType: 'feed' });
    game.dispatch({ type: 'ActivityAction', activityType: 'play' });
    game.dispatch({ type: 'ActivityAction', activityType: 'play' });
    game.dispatch({ type: 'ActivityAction', activityType: 'play' });
    game.dispatch({ type: 'ActivityAction', activityType: 'dance' });
    game.dispatch({ type: 'ActivityAction', activityType: 'dance' });
    game.dispatch({ type: 'ActivityAction', activityType: 'dance' });
    game.dispatch({ type: 'ActivityAction', activityType: 'sleep' });
    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
  });
});

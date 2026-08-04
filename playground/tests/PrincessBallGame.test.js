/**
 * PrincessBallGame.test.js
 * 狗狗小公主舞会游戏核心逻辑单元测试
 */

const { PrincessBallGame } = require('../core/PrincessBallGame');

describe('PrincessBallGame Core Logic', () => {
  const config = {
    outfitOptions: {
      dress: [{ id: 'pink' }, { id: 'blue' }, { id: 'mint' }],
      crown: [{ id: 'tiara' }, { id: 'bow' }, { id: 'flower' }],
      shoes: [{ id: 'pink' }, { id: 'gold' }],
      wand: [{ id: 'star' }, { id: 'heart' }]
    },
    danceTarget: 5
  };

  test('initializes in DRESSING phase with an empty outfit', () => {
    const game = new PrincessBallGame(config);
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.phase).toBe('DRESSING');
    expect(state.outfit.dress).toBeNull();
    expect(state.outfit.crown).toBeNull();
    expect(state.outfit.shoes).toBeNull();
    expect(state.outfit.wand).toBeNull();
    expect(state.dressedCount).toBe(0);
  });

  test('selecting an outfit assigns the option and increments dressedCount', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'pink' });
    const state = game.getState();
    expect(state.outfit.dress).toBe('pink');
    expect(state.dressedCount).toBe(1);
  });

  test('re-selecting the same category replaces the option without extra count', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'pink' });
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'blue' });
    const state = game.getState();
    expect(state.outfit.dress).toBe('blue');
    expect(state.dressedCount).toBe(1);
  });

  test('invalid category or option is ignored', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'SelectOutfitAction', category: 'rocket', optionId: 'x' });
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'nope' });
    const state = game.getState();
    expect(state.dressedCount).toBe(0);
    expect(state.outfit.dress).toBeNull();
  });

  test('cannot start the dance before being fully dressed', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'pink' });
    game.dispatch({ type: 'StartDanceAction' });
    expect(game.getState().phase).toBe('DRESSING');
  });

  test('starts the dance when fully dressed', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'SelectOutfitAction', category: 'dress', optionId: 'pink' });
    game.dispatch({ type: 'SelectOutfitAction', category: 'crown', optionId: 'tiara' });
    game.dispatch({ type: 'SelectOutfitAction', category: 'shoes', optionId: 'gold' });
    game.dispatch({ type: 'SelectOutfitAction', category: 'wand', optionId: 'star' });
    game.dispatch({ type: 'StartDanceAction' });
    expect(game.getState().phase).toBe('DANCE');
  });

  test('twirl during dance increments danceCount and completes at target', () => {
    const game = new PrincessBallGame(config);
    game.start();
    ['dress', 'crown', 'shoes', 'wand'].forEach((category, i) => {
      const options = config.outfitOptions[category];
      game.dispatch({ type: 'SelectOutfitAction', category, optionId: options[i % options.length].id });
    });
    game.dispatch({ type: 'StartDanceAction' });
    for (let i = 0; i < config.danceTarget; i++) {
      game.dispatch({ type: 'TwirlAction' });
    }
    const state = game.getState();
    expect(state.danceCount).toBe(config.danceTarget);
    expect(state.status).toBe('COMPLETED');
  });

  test('twirl during dressing is ignored', () => {
    const game = new PrincessBallGame(config);
    game.start();
    game.dispatch({ type: 'TwirlAction' });
    expect(game.getState().danceCount).toBe(0);
  });
});

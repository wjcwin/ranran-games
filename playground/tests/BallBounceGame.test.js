/**
 * BallBounceGame.test.js
 * 汪汪弹皮球游戏核心逻辑单元测试
 */

const { BallBounceGame } = require('../core/BallBounceGame');

describe('BallBounceGame Core Logic', () => {
  const config = {
    starTarget: 8,
    gravity: 1.1,
    launchVelocity: 24,
    extraVelocityPerStar: 0.8,
    autoBounceDamping: 0.58,
    minAutoBounceVelocity: 1.2,
    groundY: 460,
    ballXRange: [70, 730],
    ballStart: { x: 400, y: 460 }
  };

  test('initializes with READY status, zero stars and resting ball', () => {
    const game = new BallBounceGame(config);
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.stars).toBe(0);
    expect(state.ball.height).toBe(0);
    expect(state.ball.x).toBe(400);
    expect(state.ball.vy).toBe(0);
    expect(state.bounceCount).toBe(0);
  });

  test('starts the game', () => {
    const game = new BallBounceGame(config);
    game.start();
    expect(game.getState().status).toBe('PLAYING');
  });

  test('BounceAction launches ball at clicked x and earns a star', () => {
    const game = new BallBounceGame(config);
    game.start();
    game.dispatch({ type: 'BounceAction', x: 500 });
    const state = game.getState();
    expect(state.stars).toBe(1);
    expect(state.bounceCount).toBe(1);
    expect(state.ball.x).toBe(500);
    expect(state.ball.vy).toBeGreaterThan(0);
  });

  test('BounceAction clamps x into the ball movement range', () => {
    const game = new BallBounceGame(config);
    game.start();
    game.dispatch({ type: 'BounceAction', x: -999 });
    expect(game.getState().ball.x).toBe(70);
    game.dispatch({ type: 'BounceAction', x: 9999 });
    expect(game.getState().ball.x).toBe(730);
  });

  test('update() integrates physics and the ball never falls below ground', () => {
    const game = new BallBounceGame(config);
    game.start();
    game.dispatch({ type: 'BounceAction', x: 400 });
    for (let i = 0; i < 500; i++) {
      game.update();
      expect(game.getState().ball.height).toBeGreaterThanOrEqual(0);
    }
  });

  test('auto-bounce keeps the ball airborne after a launch', () => {
    const game = new BallBounceGame(config);
    game.start();
    game.dispatch({ type: 'BounceAction', x: 400 });
    let sawAirborne = false;
    for (let i = 0; i < 120; i++) {
      game.update();
      if (game.getState().ball.height > 5) sawAirborne = true;
    }
    expect(sawAirborne).toBe(true);
  });

  test('completes after starTarget stars are earned', () => {
    const game = new BallBounceGame(config);
    game.start();
    for (let i = 0; i < config.starTarget; i++) {
      game.dispatch({ type: 'BounceAction', x: 400 + i * 30 });
    }
    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
    expect(state.stars).toBe(config.starTarget);
  });

  test('update() is a no-op when the game is not PLAYING', () => {
    const game = new BallBounceGame(config);
    const before = JSON.stringify(game.getState());
    game.update();
    expect(JSON.stringify(game.getState())).toBe(before);
  });
});

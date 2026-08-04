/**
 * PuddleJumpGame.test.js
 * 跳跳猪跳泥坑游戏核心逻辑单元测试
 */

const { PuddleJumpGame } = require('../core/PuddleJumpGame');

describe('PuddleJumpGame Core Logic', () => {
  const config = {
    starTarget: 5,
    puddles: [
      { id: 'p1', x: 130, y: 400, radius: 52, color: '#8ED1F7' },
      { id: 'p2', x: 270, y: 415, radius: 46, color: '#F7C0D6' },
      { id: 'p3', x: 420, y: 395, radius: 55, color: '#C9A8F2' },
      { id: 'p4', x: 570, y: 415, radius: 46, color: '#F9D98C' },
      { id: 'p5', x: 700, y: 400, radius: 52, color: '#A8E6B0' }
    ],
    sequence: ['p1', 'p3', 'p5', 'p2', 'p4'],
    jumpHeight: 90,
    jumpSpeed: 0.12,
    pigStart: { x: 100, y: 460 }
  };

  test('initializes with puddles, sequence and pig at start', () => {
    const game = new PuddleJumpGame(config);
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.puddles.length).toBe(5);
    expect(state.sequence).toEqual(['p1', 'p3', 'p5', 'p2', 'p4']);
    expect(state.currentIndex).toBe(0);
    expect(state.stars).toBe(0);
    expect(state.pig.x).toBe(100);
    expect(state.pig.y).toBe(460);
  });

  test('jumping to the correct next puddle earns a star and advances', () => {
    const game = new PuddleJumpGame(config);
    game.start();
    game.dispatch({ type: 'JumpAction', puddleId: 'p1' });
    const state = game.getState();
    expect(state.stars).toBe(1);
    expect(state.currentIndex).toBe(1);
  });

  test('jumping to a wrong puddle is still fun: pig jumps but no star', () => {
    const game = new PuddleJumpGame(config);
    game.start();
    game.dispatch({ type: 'JumpAction', puddleId: 'p3' });
    const state = game.getState();
    expect(state.stars).toBe(0);
    expect(state.currentIndex).toBe(0);
    expect(state.pig.jumping).toBe(true);
  });

  test('pig jumps toward the tapped puddle', () => {
    const game = new PuddleJumpGame(config);
    game.start();
    game.dispatch({ type: 'JumpAction', puddleId: 'p1' });
    const state = game.getState();
    expect(state.pig.jumpTargetX).toBe(130);
    expect(state.pig.jumpTargetY).toBe(400);
  });

  test('update() animates the hop and lands the pig in the puddle', () => {
    const game = new PuddleJumpGame(config);
    game.start();
    game.dispatch({ type: 'JumpAction', puddleId: 'p1' });
    for (let i = 0; i < 20; i++) {
      game.update();
    }
    const state = game.getState();
    expect(state.pig.jumping).toBe(false);
    expect(Math.abs(state.pig.x - 130)).toBeLessThan(2);
    expect(Math.abs(state.pig.y - 400)).toBeLessThan(2);
  });

  test('completes when the whole sequence is followed', () => {
    const game = new PuddleJumpGame(config);
    game.start();
    config.sequence.forEach(id => {
      game.dispatch({ type: 'JumpAction', puddleId: id });
    });
    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
    expect(state.stars).toBe(5);
  });
});

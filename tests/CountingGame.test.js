/**
 * CountingGame.test.js
 * 数数亮闪闪气泡游戏核心逻辑单元测试
 */

const { CountingGame } = require('../core/CountingGame');

describe('CountingGame Core Logic', () => {
  let game;
  const bubbleColors = ["#FFADAD", "#FFD6A5", "#FDFFB6", "#CAFFBF", "#9BF6FF"];

  beforeEach(() => {
    // 5 bubbles
    game = new CountingGame(5, [0.8, 1.8], bubbleColors);
  });

  test('T024: should initialize with 5 bubbles and status READY', () => {
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.bubbles.length).toBe(5);
    expect(state.nextExpectedNumber).toBe(1);
    
    // Check all sequence numbers are distinct from 1 to 5
    const seqs = state.bubbles.map(b => b.sequenceNumber).sort();
    expect(seqs).toEqual([1, 2, 3, 4, 5]);
  });

  test('T024: should start the game and set status to PLAYING', () => {
    game.start();
    expect(game.getState().status).toBe('PLAYING');
  });

  test('T024: should update bubble positions on update()', () => {
    game.start();
    const initialYList = game.getState().bubbles.map(b => b.y);
    
    game.update();
    
    const updatedBubbles = game.getState().bubbles;
    updatedBubbles.forEach((b, index) => {
      // Y should decrease (float UP)
      expect(b.y).toBeLessThan(initialYList[index]);
    });
  });

  test('T024: should wrap bubble around to bottom when floating off screen top', () => {
    game.start();
    
    // Mock a bubble close to top
    const state = game.getState();
    state.bubbles[0].y = -79;
    state.bubbles[0].speedY = 2;
    game.setState({ bubbles: state.bubbles });
    
    game.update();
    
    // Bubble should wrap around to >= 1000
    const bubble = game.getState().bubbles[0];
    expect(bubble.y).toBeGreaterThanOrEqual(1000);
  });

  test('T024: should update nextExpectedNumber when clicked in order', () => {
    game.start();
    
    const bubble1 = game.getState().bubbles.find(b => b.sequenceNumber === 1);
    game.dispatch({
      type: 'PopBubbleAction',
      bubbleId: bubble1.id
    });
    
    expect(game.getState().nextExpectedNumber).toBe(2);
    expect(game.getState().bubbles.find(b => b.sequenceNumber === 1).isPopped).toBe(true);
  });

  test('T024: should pop bubble but keep nextExpectedNumber same when clicked out of order', () => {
    game.start();
    
    // Next expected is 1, but we click 3
    const bubble3 = game.getState().bubbles.find(b => b.sequenceNumber === 3);
    game.dispatch({
      type: 'PopBubbleAction',
      bubbleId: bubble3.id
    });
    
    expect(game.getState().nextExpectedNumber).toBe(1); // Unchanged!
    expect(game.getState().bubbles.find(b => b.sequenceNumber === 3).isPopped).toBe(true);
  });

  test('T024: should complete game when all bubbles are popped', () => {
    game.start();
    
    // Pop all bubbles 1 to 5
    for (let i = 1; i <= 5; i++) {
      const bubble = game.getState().bubbles.find(b => b.sequenceNumber === i);
      game.dispatch({
        type: 'PopBubbleAction',
        bubbleId: bubble.id
      });
    }
    
    expect(game.getState().status).toBe('COMPLETED');
  });
});

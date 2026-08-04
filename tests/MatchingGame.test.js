/**
 * MatchingGame.test.js
 * 萌宠形状配对游戏核心逻辑单元测试
 */

const { MatchingGame } = require('../core/MatchingGame');

describe('MatchingGame Core Logic', () => {
  let game;
  const mockConfig = [
    {
      id: 'matching_item_circle',
      shape: 'circle',
      initialX: 150,
      initialY: 650
    },
    {
      id: 'matching_item_star',
      shape: 'star',
      initialX: 450,
      initialY: 650
    }
  ];
  const mockSlots = [
    {
      id: 'matching_slot_circle',
      shape: 'circle',
      targetX: 150,
      targetY: 250
    },
    {
      id: 'matching_slot_star',
      shape: 'star',
      targetX: 450,
      targetY: 250
    }
  ];
  const snapRadius = 80;

  beforeEach(() => {
    game = new MatchingGame(snapRadius, { items: mockConfig, slots: mockSlots });
  });

  test('T012: should initialize with correct items, slots and status READY', () => {
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.items.length).toBe(2);
    expect(state.slots.length).toBe(2);
    expect(state.items[0].isMatched).toBe(false);
  });

  test('T012: should start the game and set status to PLAYING', () => {
    game.start();
    expect(game.getState().status).toBe('PLAYING');
  });

  test('T012: should update item coordinates on DragMoveAction', () => {
    game.start();
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_circle',
      x: 200,
      y: 300
    });
    
    const item = game.getState().items.find(i => i.id === 'matching_item_circle');
    expect(item.currentX).toBe(200);
    expect(item.currentY).toBe(300);
  });

  test('T012: should snap and match item when released within snapRadius of a matching slot', () => {
    game.start();
    // Move very close to the matching slot (target is 150, 250)
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_circle',
      x: 160,
      y: 260
    });
    
    // Release
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'matching_item_circle'
    });

    const state = game.getState();
    const item = state.items.find(i => i.id === 'matching_item_circle');
    
    expect(item.isMatched).toBe(true);
    expect(item.currentX).toBe(150); // Snapped to slot target!
    expect(item.currentY).toBe(250);
  });

  test('T012: should reset item position when released outside snapRadius', () => {
    game.start();
    // Move far away
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_circle',
      x: 500,
      y: 500
    });
    
    // Release
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'matching_item_circle'
    });

    const state = game.getState();
    const item = state.items.find(i => i.id === 'matching_item_circle');
    
    expect(item.isMatched).toBe(false);
    expect(item.currentX).toBe(150); // Reset to initial position!
    expect(item.currentY).toBe(650);
  });

  test('T012: should reset item position when released near a slot of non-matching shape', () => {
    game.start();
    // Move circle item close to the star slot (target is 450, 250)
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_circle',
      x: 440,
      y: 240
    });
    
    // Release
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'matching_item_circle'
    });

    const state = game.getState();
    const item = state.items.find(i => i.id === 'matching_item_circle');
    
    expect(item.isMatched).toBe(false);
    expect(item.currentX).toBe(150); // Reset to initial!
  });

  test('T012: should complete the game when all items are matched', () => {
    game.start();
    
    // Match item 1
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_circle',
      x: 150,
      y: 250
    });
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'matching_item_circle'
    });

    // Match item 2
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'matching_item_star',
      x: 450,
      y: 250
    });
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'matching_item_star'
    });

    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
  });
});

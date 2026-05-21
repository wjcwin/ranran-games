/**
 * JigsawGame.test.js
 * 童话森林大拼图游戏核心逻辑单元测试
 */

const { JigsawGame } = require('../core/JigsawGame');

describe('JigsawGame Core Logic', () => {
  let game;
  const mockPieces = [
    {
      id: 'jigsaw_piece_1',
      clipPath: 'M 0 0 L 100 0 L 100 100 L 0 100 Z',
      initialX: 150,
      initialY: 650,
      correctX: 150,
      correctY: 200
    },
    {
      id: 'jigsaw_piece_2',
      clipPath: 'M 100 0 L 200 0 L 200 100 L 100 100 Z',
      initialX: 450,
      initialY: 650,
      correctX: 250,
      correctY: 200
    }
  ];
  const snapTolerance = 30;

  beforeEach(() => {
    game = new JigsawGame(snapTolerance, { pieces: mockPieces });
  });

  test('T020: should initialize with correct pieces and status READY', () => {
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.pieces.length).toBe(2);
    expect(state.pieces[0].isSnapped).toBe(false);
    expect(state.snapTolerance).toBe(30);
  });

  test('T020: should start the game and set status to PLAYING', () => {
    game.start();
    expect(game.getState().status).toBe('PLAYING');
  });

  test('T020: should update piece coordinates on DragMoveAction', () => {
    game.start();
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'jigsaw_piece_1',
      x: 180,
      y: 220
    });
    
    const piece = game.getState().pieces.find(p => p.id === 'jigsaw_piece_1');
    expect(piece.currentX).toBe(180);
    expect(piece.currentY).toBe(220);
  });

  test('T020: should snap and match piece when released within snapTolerance of its correct position', () => {
    game.start();
    // Move very close to correct position (150, 200)
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'jigsaw_piece_1',
      x: 160,
      y: 210
    });
    
    // Release
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'jigsaw_piece_1'
    });

    const state = game.getState();
    const piece = state.pieces.find(p => p.id === 'jigsaw_piece_1');
    
    expect(piece.isSnapped).toBe(true);
    expect(piece.currentX).toBe(150); // Snapped to correctX!
    expect(piece.currentY).toBe(200); // Snapped to correctY!
  });

  test('T020: should reset piece position when released outside snapTolerance', () => {
    game.start();
    // Move far away from (150, 200)
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'jigsaw_piece_1',
      x: 300,
      y: 400
    });
    
    // Release
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'jigsaw_piece_1'
    });

    const state = game.getState();
    const piece = state.pieces.find(p => p.id === 'jigsaw_piece_1');
    
    expect(piece.isSnapped).toBe(false);
    expect(piece.currentX).toBe(150); // Reset to initialX!
    expect(piece.currentY).toBe(650); // Reset to initialY!
  });

  test('T020: should complete the game when all pieces are snapped', () => {
    game.start();
    
    // Snap piece 1
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'jigsaw_piece_1',
      x: 155,
      y: 205
    });
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'jigsaw_piece_1'
    });

    // Snap piece 2
    game.dispatch({
      type: 'DragMoveAction',
      itemId: 'jigsaw_piece_2',
      x: 255,
      y: 205
    });
    game.dispatch({
      type: 'DragEndAction',
      itemId: 'jigsaw_piece_2'
    });

    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
  });
});

/**
 * PaintingGame.test.js
 * 小独角兽涂色游戏核心数据模型单元测试
 */

const { PaintingGame } = require('../core/PaintingGame');

describe('PaintingGame Core Logic', () => {
  let game;
  const mockPalette = ['#FFADAD', '#FFD6A5', '#CAFFBF'];
  const mockIllustration = {
    id: 'unicorn',
    title: '小独角兽',
    svgPath: 'assets/images/unicorn.svg',
    regions: [
      { id: 'horn', name: '独角' },
      { id: 'body', name: '身体' },
      { id: 'wing', name: '翅膀' }
    ]
  };

  beforeEach(() => {
    game = new PaintingGame(mockPalette, mockIllustration);
  });

  test('T016: should initialize with correct palette, default activeColor and status READY', () => {
    const state = game.getState();
    expect(state.status).toBe('READY');
    expect(state.palette.length).toBe(3);
    expect(state.activeColor).toBe('#FFADAD'); // Default to first color
    
    // Check initial regions are empty (empty string or undefined)
    expect(state.paintingRegions.get('horn')).toBe('#FFFFFF');
    expect(state.paintingRegions.get('body')).toBe('#FFFFFF');
    expect(state.paintingRegions.get('wing')).toBe('#FFFFFF');
  });

  test('T016: should start the game and set status to PLAYING', () => {
    game.start();
    expect(game.getState().status).toBe('PLAYING');
  });

  test('T016: should switch activeColor on TapColorPaletteAction', () => {
    game.start();
    game.dispatch({
      type: 'TapColorPaletteAction',
      color: '#CAFFBF'
    });
    
    expect(game.getState().activeColor).toBe('#CAFFBF');
  });

  test('T016: should color region on TapPaintAreaAction', () => {
    game.start();
    
    // Select second color
    game.dispatch({
      type: 'TapColorPaletteAction',
      color: '#FFD6A5'
    });
    
    // Tap body region
    game.dispatch({
      type: 'TapPaintAreaAction',
      regionId: 'body'
    });
    
    expect(game.getState().paintingRegions.get('body')).toBe('#FFD6A5');
    // Horn should remain white
    expect(game.getState().paintingRegions.get('horn')).toBe('#FFFFFF');
  });

  test('T016: should complete the game when all regions are colored (non-white)', () => {
    game.start();
    
    // Paint body
    game.dispatch({
      type: 'TapPaintAreaAction',
      regionId: 'body'
    });
    
    // Paint horn
    game.dispatch({
      type: 'TapPaintAreaAction',
      regionId: 'horn'
    });
    
    // Paint wing
    game.dispatch({
      type: 'TapPaintAreaAction',
      regionId: 'wing'
    });

    const state = game.getState();
    expect(state.status).toBe('COMPLETED');
  });
});

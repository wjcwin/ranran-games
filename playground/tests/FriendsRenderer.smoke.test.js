/**
 * FriendsRenderer.smoke.test.js
 * 渲染层冒烟测试：使用 Canvas 上下文桩真实执行 4 款游戏的
 * 绘制路径与点击交互，确保无运行时异常、命中区域正常生成。
 */

const { BallBounceGame } = require('../core/BallBounceGame');
const { PuddleJumpGame } = require('../core/PuddleJumpGame');
const { PrincessBallGame } = require('../core/PrincessBallGame');
const { DinoDayGame } = require('../core/DinoDayGame');
const { AudioSynthesizer } = require('../ui/AudioSynthesizer');
const { FriendsRenderer } = require('../ui/FriendsRenderer');
const config = require('../assets/config.json');

function makeCtxStub() {
  const gradientStub = { addColorStop: () => {} };
  const target = {};
  return new Proxy(target, {
    get(obj, prop) {
      if (prop === 'measureText') return () => ({ width: 120 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => gradientStub;
      }
      if (typeof obj[prop] === 'function') return obj[prop];
      return () => {};
    },
    set(obj, prop, value) {
      obj[prop] = value;
      return true;
    }
  });
}

function createContainer() {
  return {
    innerHTML: '',
    appendChild() {},
    querySelector() {
      return null;
    }
  };
}

function setupBrowserGlobals() {
  const ctxStub = makeCtxStub();
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  global.document = {
    createElement: () => {
      const el = {
        width: 0,
        height: 0,
        className: '',
        style: {},
        children: [],
        addEventListener() {},
        removeEventListener() {},
        getContext: () => ctxStub,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 520 }),
        appendChild(child) {
          this.children.push(child);
          return child;
        },
        querySelector() {
          return null;
        }
      };
      return el;
    }
  };
}

function createRenderer(GameClass) {
  const game = new GameClass(config[getConfigKey(GameClass)]);
  const audio = new AudioSynthesizer();
  const renderer = new FriendsRenderer(createContainer(), game, audio, config);
  renderer.initialize();
  game.start();
  return { game, renderer };
}

function getConfigKey(GameClass) {
  if (GameClass === BallBounceGame) return 'ballBounceGame';
  if (GameClass === PuddleJumpGame) return 'puddleJumpGame';
  if (GameClass === PrincessBallGame) return 'princessBallGame';
  return 'dinoDayGame';
}

describe('FriendsRenderer Smoke Tests', () => {
  beforeAll(() => {
    setupBrowserGlobals();
  });

  test('ballBounce draws and click interaction works without errors', () => {
    const { game, renderer } = createRenderer(BallBounceGame);
    expect(() => renderer.draw()).not.toThrow();
    expect(() => renderer.handleClick({ x: 400, y: 300 })).not.toThrow();
    expect(game.getState().stars).toBe(1);
    expect(renderer.getGuidanceTarget()).toEqual({ x: 400, y: 400 });
    renderer.destroy();
  });

  test('puddleJump draws and correct puddle click earns a star', () => {
    const { game, renderer } = createRenderer(PuddleJumpGame);
    expect(() => renderer.draw()).not.toThrow();
    const first = game.getState().sequence[0];
    const puddle = game.getState().puddles.find(p => p.id === first);
    expect(() => renderer.handleClick({ x: puddle.x, y: puddle.y })).not.toThrow();
    expect(game.getState().stars).toBe(1);
    expect(renderer.getGuidanceTarget()).not.toBeNull();
    renderer.destroy();
  });

  test('princessBall dressing and dance phases draw without errors', () => {
    const { game, renderer } = createRenderer(PrincessBallGame);
    expect(() => renderer.draw()).not.toThrow();
    expect(renderer.hitRects.filter(r => r.type === 'outfit').length).toBeGreaterThan(0);

    // 选完 4 类装扮 → 开始舞会 → 转圈
    ['dress', 'crown', 'shoes', 'wand'].forEach(category => {
      const option = config.princessBallGame.outfitOptions[category][0];
      const hit = renderer.hitRects.find(r => r.type === 'outfit' && r.data.category === category);
      expect(hit).toBeTruthy();
      renderer.handleClick({ x: hit.x + 5, y: hit.y + 5 });
      renderer.handleClick({ x: hit.x + 5, y: hit.y + 5 }); // 重复点击同类
    });
    expect(game.getState().dressedCount).toBe(4);
    expect(() => renderer.draw()).not.toThrow();

    const danceHit = renderer.hitRects.find(r => r.type === 'dance');
    expect(danceHit).toBeTruthy();
    renderer.handleClick({ x: danceHit.x + 10, y: danceHit.y + 10 });
    expect(game.getState().phase).toBe('DANCE');
    expect(() => renderer.draw()).not.toThrow();
    renderer.handleClick({ x: 400, y: 300 });
    expect(game.getState().danceCount).toBe(1);
    renderer.destroy();
  });

  test('dinoDay draws and each activity interaction works', () => {
    const { game, renderer } = createRenderer(DinoDayGame);
    const expectedActivities = ['feed', 'play', 'dance', 'sleep'];

    expectedActivities.forEach(activityId => {
      expect(() => renderer.draw()).not.toThrow();
      const target = game.getState().activities[game.getState().activityIndex].target;
      for (let i = 0; i < target; i++) {
        const hit = renderer.hitRects.find(r => r.type === 'activity');
        expect(hit).toBeTruthy();
        renderer.handleClick({ x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 });
        expect(() => renderer.draw()).not.toThrow();
      }
      expect(game.getState().currentActivityId).not.toBe(activityId);
    });

    expect(game.getState().status).toBe('COMPLETED');
    renderer.destroy();
  });
});

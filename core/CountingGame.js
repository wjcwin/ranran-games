/**
 * CountingGame.js
 * 数数亮闪闪气泡游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 */

let ParentClass;
if (typeof require !== 'undefined') {
  ParentClass = require('./GameCore').BaseGame;
} else {
  ParentClass = window.BaseGame;
}

class CountingGame extends ParentClass {
  constructor(bubbleCount, floatSpeedRange, bubbleColors) {
    super('counting', { bubbleCount, floatSpeedRange, bubbleColors });

    const count = bubbleCount || 5;
    const speedRange = floatSpeedRange || [0.8, 1.8];
    const colors = bubbleColors || ["#FFADAD", "#FFD6A5", "#FDFFB6", "#CAFFBF", "#9BF6FF", "#BDB2FF", "#FFC6FF"];

    // 初始化 5 个气泡，在 x-axis 均匀分布，在 y-axis 错落分布
    const bubbles = [];
    const stepX = 1000 / (count + 1);

    for (let i = 0; i < count; i++) {
      const sequenceNumber = i + 1;
      const x = Math.round(stepX * (i + 1));
      // 纵向错落分布在 400 到 900 像素之间以防堆叠在一起
      const y = 400 + Math.round((500 / count) * i);
      const speedY = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      const color = colors[i % colors.length];

      bubbles.push({
        id: `bubble_${sequenceNumber}`,
        x: x,
        y: y,
        initialX: x,
        speedY: speedY,
        sequenceNumber: sequenceNumber,
        color: color,
        isPopped: false,
        oscillationSpeed: 0.02 + Math.random() * 0.02,
        oscillationAmp: 20 + Math.random() * 20,
        time: Math.random() * 100
      });
    }

    this.setState({
      bubbles: bubbles,
      nextExpectedNumber: 1
    });
  }

  // 物理更新，负责气泡向上漂浮以及左右温柔振荡
  update() {
    const state = this.getState();
    if (state.status !== 'PLAYING') return;

    const bubbles = state.bubbles.map(bubble => {
      if (bubble.isPopped) return bubble;

      // 1. 向上漂移
      let newY = bubble.y - bubble.speedY;

      // 2. 左右振荡，使漂浮更加梦幻灵动
      const newTime = bubble.time + bubble.oscillationSpeed;
      let newX = bubble.initialX + Math.sin(newTime) * bubble.oscillationAmp;
      
      // 边缘约束限制
      newX = Math.max(50, Math.min(950, newX));

      // 3. 越出屏幕顶部时，从底部重新循环漂起
      if (newY < -80) {
        newY = 1050;
      }

      return Object.assign({}, bubble, {
        x: Math.round(newX),
        y: Math.round(newY),
        time: newTime
      });
    });

    this.setState({ bubbles: bubbles });
  }

  handleAction(action) {
    const state = this.getState();
    let changed = false;

    if (action.type === 'PopBubbleAction') {
      const bubbles = state.bubbles.map(bubble => {
        if (bubble.id === action.bubbleId && !bubble.isPopped) {
          changed = true;
          return Object.assign({}, bubble, { isPopped: true });
        }
        return bubble;
      });

      if (changed) {
        const poppedBubble = state.bubbles.find(b => b.id === action.bubbleId);
        let nextExpectedNumber = state.nextExpectedNumber;

        // 如果是按期望顺序点击，则数值递增
        if (poppedBubble && poppedBubble.sequenceNumber === nextExpectedNumber) {
          nextExpectedNumber += 1;
        }

        this.setState({
          bubbles: bubbles,
          nextExpectedNumber: nextExpectedNumber
        });

        // 检查所有气泡是否均被点破以完成游戏
        const allPopped = bubbles.every(b => b.isPopped);
        if (allPopped) {
          this.complete();
        }
      }
    }

    return changed;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CountingGame };
} else {
  window.CountingGame = CountingGame;
}

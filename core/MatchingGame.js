/**
 * MatchingGame.js
 * 萌宠形状配对游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 */

let ParentClass;
if (typeof require !== 'undefined') {
  ParentClass = require('./GameCore').BaseGame;
} else {
  ParentClass = window.BaseGame;
}

class MatchingGame extends ParentClass {
  constructor(snapRadius, levelConfig) {
    super('matching', levelConfig);

    // 初始化脱水状态
    const items = levelConfig.items.map(item => ({
      id: item.id,
      shape: item.shape,
      imageUrl: item.imageUrl,
      initialX: item.initialX,
      initialY: item.initialY,
      currentX: item.initialX,
      currentY: item.initialY,
      isMatched: false
    }));

    const slots = levelConfig.slots.map(slot => ({
      id: slot.id,
      shape: slot.shape,
      targetX: slot.targetX,
      targetY: slot.targetY
    }));

    this.setState({
      items: items,
      slots: slots,
      snapRadius: snapRadius || 80
    });
  }

  handleAction(action) {
    const state = this.getState();
    let changed = false;

    if (action.type === 'DragMoveAction') {
      const items = state.items.map(item => {
        if (item.id === action.itemId && !item.isMatched) {
          changed = true;
          return Object.assign({}, item, {
            currentX: action.x,
            currentY: action.y
          });
        }
        return item;
      });

      if (changed) {
        this.setState({ items: items });
      }
    } else if (action.type === 'DragEndAction') {
      const items = state.items.map(item => {
        if (item.id === action.itemId && !item.isMatched) {
          // 查找匹配的卡槽
          let matchedSlot = null;
          for (let i = 0; i < state.slots.length; i++) {
            const slot = state.slots[i];
            if (slot.shape === item.shape) {
              const dx = slot.targetX - item.currentX;
              const dy = slot.targetY - item.currentY;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist <= state.snapRadius) {
                matchedSlot = slot;
                break;
              }
            }
          }

          changed = true;
          if (matchedSlot) {
            // 配对成功：吸附磁吸对齐
            return Object.assign({}, item, {
              isMatched: true,
              currentX: matchedSlot.targetX,
              currentY: matchedSlot.targetY
            });
          } else {
            // 配对失败：回弹归位 (零惩罚，安全复位)
            return Object.assign({}, item, {
              currentX: item.initialX,
              currentY: item.initialY
            });
          }
        }
        return item;
      });

      if (changed) {
        this.setState({ items: items });

        // 校验游戏是否全部完成
        const allCompleted = items.every(item => item.isMatched);
        if (allCompleted) {
          this.complete();
        }
      }
    }

    return changed;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MatchingGame };
} else {
  window.MatchingGame = MatchingGame;
}

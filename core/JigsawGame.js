/**
 * JigsawGame.js
 * 童话森林大拼图游戏核心逻辑 (100% 解耦，Node/Jest 安全)
 */

let ParentClass;
if (typeof require !== 'undefined') {
  ParentClass = require('./GameCore').BaseGame;
} else {
  ParentClass = window.BaseGame;
}

class JigsawGame extends ParentClass {
  constructor(snapTolerance, levelConfig) {
    super('jigsaw', levelConfig);

    const pieces = levelConfig.pieces.map(piece => ({
      id: piece.id,
      clipPath: piece.clipPath,
      initialX: piece.initialX,
      initialY: piece.initialY,
      currentX: piece.initialX,
      currentY: piece.initialY,
      correctX: piece.correctX,
      correctY: piece.correctY,
      isSnapped: false
    }));

    this.setState({
      pieces: pieces,
      snapTolerance: snapTolerance || 30
    });
  }

  handleAction(action) {
    const state = this.getState();
    let changed = false;

    if (action.type === 'DragMoveAction') {
      const pieces = state.pieces.map(piece => {
        if (piece.id === action.itemId && !piece.isSnapped) {
          changed = true;
          return Object.assign({}, piece, {
            currentX: action.x,
            currentY: action.y
          });
        }
        return piece;
      });

      if (changed) {
        this.setState({ pieces: pieces });
      }
    } else if (action.type === 'DragEndAction') {
      const pieces = state.pieces.map(piece => {
        if (piece.id === action.itemId && !piece.isSnapped) {
          const dx = piece.correctX - piece.currentX;
          const dy = piece.correctY - piece.currentY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          changed = true;
          if (dist <= state.snapTolerance) {
            // 磁吸成功：贴合对齐到正确位置
            return Object.assign({}, piece, {
              isSnapped: true,
              currentX: piece.correctX,
              currentY: piece.correctY
            });
          } else {
            // 磁吸失败：回弹归位 (零惩罚，安全复位)
            return Object.assign({}, piece, {
              currentX: piece.initialX,
              currentY: piece.initialY
            });
          }
        }
        return piece;
      });

      if (changed) {
        this.setState({ pieces: pieces });

        // 校验游戏是否全部拼片完成
        const allCompleted = pieces.every(piece => piece.isSnapped);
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
  module.exports = { JigsawGame };
} else {
  window.JigsawGame = JigsawGame;
}

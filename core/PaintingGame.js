/**
 * PaintingGame.js
 * 小独角兽涂色游戏核心数据模型 (100% 解耦，Node/Jest 安全)
 */

let ParentClass;
if (typeof require !== 'undefined') {
  ParentClass = require('./GameCore').BaseGame;
} else {
  ParentClass = window.BaseGame;
}

class PaintingGame extends ParentClass {
  constructor(palette, illustrationConfig) {
    super('painting', illustrationConfig);

    const regions = new Map();
    illustrationConfig.regions.forEach(region => {
      regions.set(region.id, '#FFFFFF'); // 初始填色均为白色
    });

    this.setState({
      palette: palette || [],
      paintingRegions: regions,
      activeColor: (palette && palette.length > 0) ? palette[0] : '#FFFFFF'
    });
    
    this.regionIds = illustrationConfig.regions.map(r => r.id);
  }

  handleAction(action) {
    const state = this.getState();
    let changed = false;

    if (action.type === 'TapColorPaletteAction') {
      if (state.palette.includes(action.color)) {
        this.setState({ activeColor: action.color });
        changed = true;
      }
    } else if (action.type === 'TapPaintAreaAction') {
      if (this.regionIds.includes(action.regionId)) {
        // 更新涂色 Map
        const regions = state.paintingRegions;
        regions.set(action.regionId, state.activeColor);
        
        this.setState({ paintingRegions: regions });
        changed = true;

        // 校验是否所有区域均已上色 (非初始白色 #FFFFFF)
        let allColored = true;
        this.regionIds.forEach(id => {
          if (regions.get(id) === '#FFFFFF') {
            allColored = false;
          }
        });

        if (allColored) {
          this.complete();
        }
      }
    }

    return changed;
  }
}

// UMD 规范导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PaintingGame };
} else {
  window.PaintingGame = PaintingGame;
}

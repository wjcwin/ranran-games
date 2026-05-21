/**
 * Renderer.js
 * 界面渲染调度器基类
 */

class Renderer {
  constructor(container, gameCore) {
    this.container = container;
    this.gameCore = gameCore;
    this.boundRender = this.render.bind(this);
  }

  initialize() {
    if (this.gameCore) {
      this.gameCore.addEventListener('statechanged', this.boundRender);
      this.render(this.gameCore.getState());
    }
  }

  destroy() {
    if (this.gameCore) {
      this.gameCore.removeEventListener('statechanged', this.boundRender);
    }
    this.container.innerHTML = '';
  }

  render(state) {
    // 子类实现具体的绘制逻辑
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Renderer };
} else {
  window.Renderer = Renderer;
}

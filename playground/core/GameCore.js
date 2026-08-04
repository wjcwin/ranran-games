/**
 * GameCore.js
 * 核心游戏状态机与单源数据流基类
 */

class GameCore {
  constructor(initialState) {
    this.state = initialState;
    this.listeners = [];
  }

  getState() {
    return this.state;
  }

  setState(newState) {
    this.state = Object.assign({}, this.state, newState);
    this.notify('statechanged', this.state);
  }

  addEventListener(type, callback) {
    this.listeners.push({ type, callback });
  }

  removeEventListener(type, callback) {
    this.listeners = this.listeners.filter(l => !(l.type === type && l.callback === callback));
  }

  notify(type, data) {
    this.listeners.forEach(l => {
      if (l.type === type) {
        l.callback(data);
      }
    });
  }

  dispatch(action) {
    if (this.handleAction) {
      const changed = this.handleAction(action);
      if (changed) {
        if (!this.state.actionHistory) {
          this.state.actionHistory = [];
        }
        // Save action snapshot to command list
        this.state.actionHistory.push(action);
        this.notify('statechanged', this.state);
      }
    }
  }
}

class BaseGame extends GameCore {
  constructor(gameId, config) {
    super({
      gameId: gameId,
      status: 'READY',
      levelIndex: 0,
      score: 0,
      actionHistory: []
    });
    this.config = config;
  }

  start() {
    this.setState({ status: 'PLAYING' });
  }

  complete() {
    this.setState({ status: 'COMPLETED', score: this.state.score + 10 });
  }
}

// UMD-style export for seamless browser and Jest/Node integration
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameCore, BaseGame };
} else {
  window.GameCore = GameCore;
  window.BaseGame = BaseGame;
}

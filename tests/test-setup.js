// Jest mock configuration for Node.js / Headless environment
class AudioContextMock {
  constructor() {
    this.state = 'suspended';
    this.destination = {};
  }
  createOscillator() {
    return {
      type: 'sine',
      frequency: {
        value: 440,
        setValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn()
      },
      connect: jest.fn(),
      start: jest.fn(),
      stop: jest.fn()
    };
  }
  createGain() {
    return {
      gain: {
        value: 1.0,
        setValueAtTime: jest.fn(),
        linearRampToValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn()
      },
      connect: jest.fn()
    };
  }
  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: {
        value: 350,
        setValueAtTime: jest.fn()
      },
      connect: jest.fn()
    };
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
}

global.AudioContext = global.AudioContext || AudioContextMock;
global.window = global.window || {};
global.localStorage = global.localStorage || {
  store: {},
  getItem(key) {
    return this.store[key] || null;
  },
  setItem(key, value) {
    this.store[key] = value.toString();
  },
  clear() {
    this.store = {};
  }
};

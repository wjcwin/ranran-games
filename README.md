# 梦幻童话仙境 - 3.5-4岁女童益智启蒙小游戏合集 💖🦄✨

这是一个专为 **3岁半到4岁小女孩** 设计的原生 HTML5 + Vanilla JS/CSS 轻量级、零压力、梦幻奶油马卡龙色系的网页端益智启蒙小游戏合集。

## 🌟 项目亮点

1. **零挫败、纯鼓励机制**：
   - 🚫 零时间限制、零关卡扣分、零生命惩罚、绝对不会有 "Game Over"。
   - 🌟 全向正向反馈：每一次成功配对、涂色或拼合，都会触发美妙的音效、金粉闪烁动画以及新增闪亮星星奖励。
2. **极简大互动交互**：
   - 🖱️ 100% 仅需鼠标拖拽、点击，移动端自动完美映射单指轻触与滑动，无需任何键盘操作。
   - 👉 自动幼童静默行为引导：在任意游戏内闲置 **3秒** 以上，均会有可爱的手指 `👉✨` 闪烁引导提示。
3. **原生无依赖技术栈**：
   - 🎨 纯粹基于 Native Web APIs (Canvas 2D, EventTarget, LocalStorage)。
   - 🔊 原生 Web Audio API 高清芯片级低延迟合成音效：动态算力合成泡泡爆破声、温暖水滴落水声、闪烁仙乐爬音以及八音盒终结乐曲，**0 字节静态音频网络加载延迟**。
4. **PWA 离线运行能力**：
   - 📲 内置 Service Worker 拦截机制与 Stale-While-Revalidate、Cache-First 混合离线缓存，**支持 100% 断网离线游玩**，可将其作为独立 App 添加至手机/平板主屏幕。
5. **逻辑与渲染 100% 解耦**：
   - 🧪 所有游戏核心玩法（如位置吸附容差、填色矩阵、数数逻辑）全部纯 JS 封装于 `core/`，可在纯 Node.js CLI 环境下使用 Jest 运行 100% 的单元测试！

---

## 🎮 包含的 4 款梦幻小游戏

- 🐰 **萌宠形状配对**：将几何萌宠（圆滚滚小兔、星星小猫、心形小熊）拖拽放入相同形状的糖果卡槽，体验磁吸吸附。
- 🦄 **小独角兽涂色**：选择下方 7 种精选马卡龙奶油色，点击独角兽不同身体部位染色，为熟睡中的小独角兽穿上梦幻新衣！
- 🌲 **童话森林拼图**：在柔和的底图参考线下，将 3 块精美的森林拼图拖放磁吸至指定位置，听着舒缓木琴乐声。
- 🫧 **亮闪闪数气泡**：戳破天空中缓缓漂浮的彩色星星气泡，听着清脆琴音从低到高（哆来咪发嗦），感受数数的快乐！

---

## 🚀 启动与测试指南

### 1. 本地启动游戏

由于本项目为 **纯前端零编译** 架构，可通过任何静态文件服务器启动：

```bash
# 方法 A: 使用 Node.js 的 npx 极速启动 (推荐)
npx serve ./

# 方法 B: 使用 Python 启动
python -m http.server 8000

# 方法 C: 直接双击打开 index.html 游玩 (但由于浏览器的 ES Modules 安全跨域策略限制，双击直接打开可能导致 sw.js 离线模块被拦截，推荐使用服务启动)
```

启动后在浏览器打开输出的本地链接（例如 `http://localhost:3000` 或 `http://localhost:8000`）即可畅爽体验！

### 2. 运行单元测试 (Jest)

核心业务逻辑覆盖 100% 解耦单元测试，运行测试步骤如下：

```bash
# 1. 安装开发期测试依赖
npm install

# 2. 运行自动化单元测试套件
npm run test

# 3. 运行特定游戏的测试 (如拼图游戏)
npx jest tests/JigsawGame.test.js
```

---

## 📁 目录结构

```text
ranran-games/
├── index.html           # 页面主入口 (大厅及游戏容器骨架)
├── index.css            # 基于 vanilla CSS 的马卡龙色系设计系统
├── main.js              # 全局核心控制器 (大厅路由、PWA 注册、公共状态与静默引导)
├── sw.js                # PWA Service Worker (离线缓存拦截预加载)
├── assets/              # 游戏静态资产与全局配置
│   ├── config.json      # 独立关卡、色盘、坐标契约配置文件 (解耦单源)
│   ├── manifest.json    # PWA App 说明清单
│   └── images/          # 原生超轻量 SVG 矢量图与背景图
├── core/                # 100% 解耦的核心游戏逻辑模块 (支持 Node.js 脱水测试)
│   ├── GameCore.js      # 状态机基类
│   ├── MatchingGame.js  # 配对游戏逻辑
│   ├── PaintingGame.js  # 涂色游戏逻辑
│   ├── JigsawGame.js    # 拼图游戏逻辑
│   └── CountingGame.js  # 数数游戏逻辑
├── ui/                  # 渲染逻辑与用户交互驱动
│   ├── Renderer.js      # 渲染基类
│   ├── CanvasRenderer.js# Canvas 绘制 (涂色 & 拼图)
│   ├── DOMRenderer.js   # DOM 控制与微过渡 (大厅、形状配对 & 数数气泡)
│   └── AudioSynthesizer.js # Web Audio API 高清芯片级 SFX 音频合成引擎
└── tests/               # Jest 自动化单元测试套件
    ├── test-setup.js    # Node 环境无 DOM mock
    ├── MatchingGame.test.js
    ├── PaintingGame.test.js
    ├── JigsawGame.test.js
    └── CountingGame.test.js
```

愿每一位小女孩都能在这片梦幻童话仙境里，快乐探索，收获闪亮的小星星！⭐💖🎈

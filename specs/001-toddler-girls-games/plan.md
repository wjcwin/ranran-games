# 实现计划：专为 3.5 - 4 岁女童设计的梦幻益智小游戏合集

**分支**：`001-toddler-girls-games` | **日期**：2026-05-21 | **规格**：[spec.md](file:///D:/0work/git_learn/ranran-games/specs/001-toddler-girls-games/spec.md)
**输入**：来自 `/specs/001-toddler-girls-games/spec.md` 的功能规格

## 概要

本项目是一个专为 3.5 - 4 岁女童设计的纯网页端梦幻益智小游戏合集，包含 4 款无压力的启蒙类小游戏（萌宠形状配对、小独角兽涂色、童话森林大拼图、数数亮闪闪星星）。
技术方案秉承极致轻量化与高性能原则，完全基于原生 Web APIs（Canvas 2D、Web Audio API、RequestAnimationFrame）与 Vanilla JS/CSS 构建，不包含任何外部大型游戏引擎。系统引入 PWA 技术保障 100% 离线秒开，并且核心游戏逻辑与底层渲染层完全解耦，以实现纯 CLI 环境下的 Jest 单元测试。

## 技术背景

**语言/版本**：HTML5, CSS3, JavaScript (ECMAScript 6+)  
**主要依赖项**：无生产依赖（开发期仅依赖 Jest 进行自动化单元测试）  
**存储**：无后端服务。玩家星星收集与交互状态完全缓存在本地单源内存中，退出或切页时可通过 `LocalStorage` 进行无压力本地静默保存  
**测试**：Jest (用于在纯 Node.js CLI 环境下运行脱水核心游戏逻辑的单元测试)  
**目标平台**：现代主流移动端与PC浏览器 (Safari, Mobile Chrome, iOS/Android WebView)  
**项目类型**：单一项目 (HTML5 单页面网页应用程序)  
**性能目标**：渲染帧率稳定在 58 - 60 FPS，丢帧时支持 Fixed Timestep（固定物理步长）时序控制，首屏包加载体积控制在 1.5MB 以内，在模拟 3G 网络下核心资源加载低于 2.5 秒  
**约束条件**：100% 仅限鼠标/单指轻触交互（无任何键盘依赖），无计时无惩罚机制，采用马卡龙奶油柔和色系，支持完全离线运行。  
**规模/范围**：包含 1 个导航大厅及 4 款小游戏，单页面应用 (SPA) 架构。

## 宪章检查

*关卡：必须在第 0 阶段研究前通过。在第 1 阶段设计后重新检查。*

- [x] **纯鼠标与无压力交互门禁**：所有交互均采用鼠标点击、拖放实现，并在移动端完美映射为 Tap 和 Drag。无任何键盘快捷键。严禁设置倒计时、限时和扣分惩罚，配以舒缓悠扬的音效与星星金粉特效反馈。
- [x] **视觉精美与年龄分层门禁**：配色完全采用奶油粉、薄荷绿和薰衣草紫等梦幻马卡龙色调。面向 3.5 - 4 岁设计了中等尺寸的拖拽交互、极简字母数数以及色彩填涂，完全避免高饱和度与暗黑画风。
- [x] **渲染完全解耦门禁**：核心玩法逻辑（如拼图碰撞匹配、填色矩阵、坐标范围计算）均作为独立 JavaScript 模块，完全脱离 Canvas 或 DOM 上下文，可在纯 Node.js CLI 环境下通过 Jest 运行 100% 的独立测试。
- [x] **状态确定与数据解耦门禁**：游戏数据流完全遵循单一状态源（Single Source of Truth），通过明确 Action 触发状态的确定性变迁。所有关卡配置文件（包含拼图卡槽绝对坐标、色盘选项等）及资产路径均彻底与逻辑代码解耦，全部存放于 `assets/config.json` 中。
- [x] **极简依赖与极速加载门禁**：采用原生 Canvas 和 Web Audio API，无任何庞大第三方引擎依赖。包体资源通过高效现代格式（WebP, Ogg/MP3）精简，保证在 3G 慢速网络下 2.5 秒内首屏秒开。

## 项目结构

### 文档（此功能）

```text
specs/001-toddler-girls-games/
├── plan.md              # 本文件（实现计划）
├── research.md          # 第 0 阶段输出（音频合成与 PWA 策略研究）
├── data-model.md        # 第 1 阶段输出（实体与解耦状态模型设计）
├── quickstart.md        # 第 1 阶段输出（核心技术架构与运行指南）
├── contracts/           # 第 1 阶段输出（前端配置与 PWA 离线通信规范）
│   └── config-schema.json # assets/config.json 的契约规格
└── tasks.md             # 第 2 阶段输出（可操作 TODO 任务分解）
```

### 源代码（仓库根目录）

```text
ranran-games/
├── index.html           # 页面主入口 (包括大厅及游戏容器占位，以及 PWA 加载器)
├── index.css            # 基于 vanilla CSS 的马卡龙/奶油色系全局设计系统及骨架屏
├── main.js              # 全局核心控制器 (处理大厅路由、PWA 注册、公共状态生命周期)
├── sw.js                # 轻量级 PWA Service Worker (离线资源拦截与预缓存管理)
├── assets/              # 离线数据及静态资源目录
│   ├── config.json      # 独立关卡、配色盘、拼图位置及资产清单配置文件 (单源解耦)
│   ├── manifest.json    # PWA App 清单
│   └── images/          # 极轻量 SVG/WebP 精美视觉切图
├── core/                # 100% 解耦的核心游戏逻辑层 (纯 JS，支持 Node.js 脱水测试)
│   ├── GameCore.js      # 小游戏状态基类与单源状态机
│   ├── MatchingGame.js  # 萌宠形状配对逻辑 (坐标校验、判定区域计算)
│   ├── PaintingGame.js  # 独角兽填色逻辑 (涂色矩阵、色块状态管理)
│   ├── JigsawGame.js    # 简易拼图逻辑 (位置对齐、拼片吸附容差)
│   └── CountingGame.js  # 泡泡数数逻辑 (气泡生成逻辑、数字升序计数)
├── ui/                  # 渲染与呈现层 (依赖 DOM / Web API 渲染核心状态)
│   ├── Renderer.js      # 界面渲染调度器基类
│   ├── CanvasRenderer.js# 高性能 2D Canvas 绘制器 (用于填色与拼图渲染)
│   ├── DOMRenderer.js   # 梦幻 DOM 元素与微动效控制 (用于导航、形状与数数 bubble)
│   └── AudioSynthesizer.js # 原生 Web Audio API 高清音频合成引擎 (用于 SFX 的无感延迟合成)
└── tests/               # 自动化单元测试目录
    ├── MatchingGame.test.js
    ├── PaintingGame.test.js
    ├── JigsawGame.test.js
    └── CountingGame.test.js
```

**结构决策**：选择**网页单一项目结构**。由于无后端服务且核心要求为极致的高性能加载，最精细的原生文件组织结构可将性能发挥到极致，并极易在 `tests/` 下直接引入 Jest 针对 `core/` 下的逻辑文件进行零 DOM 依赖的极速单元测试。

## 复杂度跟踪

> **仅当宪章检查存在必须证明合理性的违规情况时才填写**

*(无违规情况，完美符合 Ranran Games 章程的所有五大核心门禁。)*
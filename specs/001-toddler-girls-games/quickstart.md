# 快速上手指南与架构说明 (Quickstart)

## 1. 核心架构拓扑图

本项目采用严格的**单向数据流与逻辑/渲染双层完全解耦架构**：

```mermaid
graph TD
    subgraph UI 渲染与呈现层 (Browser Only)
        R[Renderer 基类]
        CR[CanvasRenderer - 拼图/填色]
        DR[DOMRenderer - 大厅/导航/配对/气泡]
        AS[AudioSynthesizer - Web Audio 声音合成]
    end

    subgraph Core 游戏状态逻辑层 (Pure Node.js/CLI Safe)
        GC[GameCore 状态机基类]
        MG[MatchingGame - 形状匹配逻辑]
        PG[PaintingGame - 填色矩阵逻辑]
        JG[JigsawGame - 拼贴吸附逻辑]
        CG[CountingGame - 气泡计数逻辑]
    end

    subgraph Data & Assets 静态契约
        AC[(assets/config.json)]
    end

    User([玩家点击/拖拽]) -->|鼠标/触控事件| DR
    User -->|鼠标/触控事件| CR
    DR -->|发出 Dehydrated Action| GC
    CR -->|发出 Dehydrated Action| GC
    AC -->|读取静态配置| GC
    GC -->|触发确定的状态转换| MG & PG & JG & CG
    MG & PG & JG & CG -->|派发 statechanged 事件| R
    R -->|重绘驱动| CR
    R -->|重绘驱动| DR
    R -->|触发合成反馈| AS
    AS -->|物理声波输出| AudioOut([扬声器])
```

---

## 2. 核心技术栈
* **核心渲染**：原生 HTML5 Canvas 2D + SVG Path 剪裁 + DOM 弹性动画。
* **低能耗音效**：Web Audio API (OscillatorNode + GainNode)。
* **离线秒开**：PWA Service Worker Cache Storage API。
* **逻辑测试**：Jest (脱离 DOM 依赖)。

---

## 3. 开发测试运行指南

### 3.1 本地安装与开发启动
由于本项目保持 100% 极简依赖与 Native-first 原则，您甚至不需要复杂的编译打包流程。

1. **安装开发测试依赖** (用于运行 Jest 单元测试)：
   ```bash
   npm install --save-dev jest
   ```

2. **启动本地开发服务器** (强烈推荐使用 `http-server` 或 `live-server` 预览，以使 Service Worker 离线拦截在 localhost 正常生效)：
   ```bash
   # 极简 0 依赖启动命令
   npx -y http-server -p 8080 ./
   ```
   随后在浏览器中打开：`http://localhost:8080` 即可秒开预览。

### 3.2 运行自动化单元测试
核心逻辑文件（`core/`）是 100% 脱水纯 JavaScript，因此可利用 Jest 进行毫秒级的 CLI 测试：
```bash
# 运行全部游戏匹配与算法验证测试
npx jest
```

---

## 4. PWA 注册与离线模式调试
当您通过本地 `http-server` 访问页面后：
1. **PWA 桌面安装**：在 Chrome/Safari 浏览器地址栏右侧，点击“安装 梦幻童话仙境”按钮，即可将其作为独立的“原生感”应用固定于您的电脑或手机桌面。
2. **测试离线模式**：
   * 打开浏览器开发者工具 (F12) -> 进入 **Application (应用)** 面板。
   * 选择 **Service Workers** -> 勾选 **Offline (离线)**。
   * 刷新页面，您将发现游戏依然能够在 0ms 网络请求下瞬间秒开，且所有游戏与合成音效运行完全正常！

<!--
同步影响报告：
- 版本变更：无 (初始版本) → v1.0.0
- 修改的原则列表：
  * [原则_1_名称] → I. 逻辑与渲染层完全解耦 (Decouple Logic from Rendering)
  * [原则_2_名称] → II. 状态确定性与单源管理 (Deterministic State & Single Source of Truth)
  * [原则_3_名称] → III. 测试驱动开发与高覆盖率 (Test-Driven Development & High Coverage)
  * [原则_4_名称] → IV. 原生优先与极致性能 (Native First & High Performance)
  * [原则_5_名称] → V. 资产配置与核心逻辑完全解耦 (Decoupling Assets and Configurations)
- 新增章节：
  * 性能与跨平台兼容标准
  * 开发及版本控制规范
- 删除章节：
  * 无
- 需要更新的模板（✅ 已更新 / ⚠ 待处理）：
  * ✅ plan-template.md (.specify/templates/plan-template.md)
  * ✅ tasks-template.md (.specify/templates/tasks-template.md)
- 延期项目：
  * 无
-->

# Ranran Games 章程

## 核心原则

### I. 逻辑与渲染层完全解耦 (Decouple Logic from Rendering)
所有核心游戏逻辑（例如物理碰撞、移动规则、关卡状态、得分判定）必须与 Canvas/WebGL/DOM 等具体渲染层完全分离。核心逻辑必须作为纯粹的模块运行，以确保其能够在没有浏览器环境（如 Node.js CLI 或测试框架）的纯 JS/TS 环境下进行 100% 独立且可自动化的单元测试。

### II. 状态确定性与单源管理 (Deterministic State & Single Source of Truth)
整个游戏的数据模型 and 状态必须遵循单一状态源（Single Source of Truth）原则。所有的状态更新都必须是确定性的，且只能通过可追溯的事件/动作（Event/Action）来触发。绝对禁止隐式或多点状态修改，以确保支持游戏帧同步、快照存盘以及动作回放调试。

### III. 测试驱动开发与高覆盖率 (Test-Driven Development & High Coverage)
所有核心的游戏机制和算法必须通过测试来驱动设计与编写。测试必须先于具体实现被编写（红-绿-重构循环）。对于新设计的游戏机制、状态机转换和边界条件，核心模块单元测试覆盖率必须达到 90% 以上，不得将未经过自动测试验证的机制合入主分支。

### IV. 原生优先与极致性能 (Native First & High Performance)
我们追求极佳的性能与在各种设备上的顺畅帧率。在做任何技术选型时，必须优先采用原生 Web API（如 Canvas 2D, Web Audio API, RequestAnimationFrame），避免引入庞大且非必要的第三方游戏引擎。如果确需使用，必须在 plan.md 中提出详尽的复杂度论证。游戏运行时必须稳定保持在 60 FPS，丢帧时须支持物理时间步长（Fixed Timestep）以防止逻辑崩塌。

### V. 资产配置与核心逻辑完全解耦 (Decoupling Assets and Configurations)
游戏所有的数值配置（如角色属性、碰撞范围参数、关卡路线）和资产（图像、音效）必须与逻辑代码完全解耦。它们应存储在独立的 JSON 或 YAML 配置文件中。逻辑代码必须仅负责解释和驱动配置，这能实现无需重新编译代码就能完成关卡热重载、内容更新和数值微调。

## 性能与跨平台兼容标准
- **帧率与时序同步**：所有动作物理更新必须使用固定步长（Fixed Timestep），确保在丢帧时游戏时间流逝仍然一致。
- **加载时间**：首屏加载包体积必须小于 2MB，在 3G 等低带宽下核心资源在 3 秒内完成可玩加载。
- **输入支持**：所有交互界面必须同时支持键盘（WASD/方向键）、鼠标、以及触摸手势（Swipe/Tap）输入，保证 PC 及移动端的完美兼容。

## 开发及版本控制规范
- **分支工作流**：每个新增机制均需先生成规范文档 `spec.md`，并在独立的功能分支（`###-feature-name`）上通过 CI 自动化验证通过后，方可合并。
- **内存与资源生命周期**：在销毁游戏场景或页面时，必须确保所有定时器（setTimeout/setInterval）、事件监听器（addEventListener）以及动画循环（cancelAnimationFrame）被完全清除，从根本上杜绝内存泄漏。
- **语义化版本**：修改核心逻辑或引入破坏性变动更新 Major，新增关卡或无损功能更新 Minor，修复缺陷或更新配置资产更新 Patch。

## 治理
- 本章程是 Ranran Games 项目的最高规范，所有设计方案及代码合并必须无条件遵守其核心原则。
- 当在开发过程中因不可抗力必须违背原则（例如：出于极高性能要求引入复杂的第三方物理碰撞引擎）时，必须在实现计划 `plan.md` 的“复杂度跟踪”中填写违规原因及被拒绝的更简单替代方案的论证，并获得团队明确审批。
- 每次修订章程时，必须严格递增语义版本，并自动重新触发对 `plan-template.md` 和 `tasks-template.md` 等底层模板的审查与同步工作。

**版本**：v1.0.0 | **批准**：2026-05-21 | **最后修订**：2026-05-21
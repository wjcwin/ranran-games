# 核心数据模型与解耦状态规格 (Data Model)

为了完全满足《Ranran Games 章程》的核心原则 III（逻辑与渲染层完全解耦）以及原则 IV（状态确定性与单源管理），本项目将所有玩法状态设计为脱水（Dehydrated）的纯 JS 状态模型，不持有任何 UI / 浏览器 DOM 状态。

---

## 1. 核心实体与领域模型

### 1.1 全局游戏大厅状态 (LobbyState)
管理游戏集合的导航、关卡路由及全局音响偏好：
* `activeGameId`: `string` ("matching" | "painting" | "jigsaw" | "counting" | null) - 当前运行中的小游戏 ID。`null` 代表处于大厅主页。
* `starsCollected`: `number` - 全局收集并展示的魔法星星总数，存储于 LocalStorage。
* `audioConfig`: `AudioConfiguration` - 音频全局实体。
  * `isMuted`: `boolean` - 是否静音。
  * `bgmVolume`: `number` (0.0 到 1.0) - 背景音乐音量（默认 0.2，柔和声压）。
  * `sfxVolume`: `number` (0.0 到 1.0) - 合成音效音量（默认 0.8）。

### 1.2 小游戏通用状态基类 (BaseGameState)
每一款独立小游戏在 Core 逻辑层必须继承或实现的状态生命周期接口：
* `gameId`: `string` - 小游戏唯一标识。
* `status`: `string` ("READY" | "PLAYING" | "COMPLETED") - 核心生命周期状态。
* `levelIndex`: `number` - 当前运行的关卡索引（0-indexed）。
* `score`: `number` - 当前小游戏获得的分数（主要用于完成度反馈，无倒扣分惩罚）。
* `actionHistory`: `Array<GameAction>` - 动作重放栈，记录每一步确定的玩家动作（如 `DragAction`），以支持状态快照与重放调试。

---

## 2. 独立小游戏玩法状态模型

### 2.1 萌宠形状配对 (MatchingGameState)
* **核心状态实体**：
  * `items`: `Array<MatchingItem>` - 待匹配的拖拽物件列表。
    * `id`: `string` - 物件唯一 ID。
    * `shape`: `string` ("circle" | "star" | "heart") - 形状类型。
    * `currentX`: `number`, `currentY`: `number` - 当前拖动时的相对坐标（标准化范围 `0.0 - 1000.0`，实现分辨率自适应解耦）。
    * `isMatched`: `boolean` - 是否已完成匹配吸附。
  * `slots`: `Array<MatchingSlot>` - 配对目标卡槽列表。
    * `id`: `string` - 卡槽唯一 ID。
    * `shape`: `string` - 卡槽期望的匹配形状。
    * `targetX`: `number`, `targetY`: `number` - 卡槽的绝对目标相对坐标。
    * `snapRadius`: `number` (默认 80) - 磁吸判定半径（像素级，折算为相对比例）。

### 2.2 小独角兽涂色 (PaintingGameState)
* **核心状态实体**：
  * `activeColor`: `string` (马卡龙 hex 代码，如 `#FFB7B2`) - 当前画笔/涂色刷激活的填充色。
  * `paintingRegions`: `Map<string, string>` - 独角兽可着色区域填充矩阵。
    * 键 `regionId` (如 "horn", "body", "wing_left", "wing_right") -> 值 `colorHex` (当前填充的色彩，若为空则显示初始白色 `#FFFFFF`)。
  * `palette`: `Array<string>` - 可供选择的 6 种马卡龙奶油经典色盘配置。

### 2.3 童话森林大拼图 (JigsawGameState)
* **核心状态实体**：
  * `pieces`: `Array<JigsawPiece>` - 3 块拼图碎片状态实体。
    * `id`: `string` - 拼片唯一 ID。
    * `currentX`: `number`, `currentY`: `number` - 拼片当前的实时逻辑坐标。
    * `correctX`: `number`, `correctY`: `number` - 拼片完美的对齐位置。
    * `isSnapped`: `boolean` - 是否已和网格“磁吸磁贴对齐”。
  * `snapTolerance`: `number` (通常为 30) - 拼片自动贴合的阈值。

### 2.4 数数亮闪闪星星 (CountingGameState)
* **核心状态实体**：
  * `bubbles`: `Array<StarBubble>` - 画面中当前漂浮的星星气泡。
    * `id`: `string` - 气泡 ID。
    * `x`: `number`, `y`: `number` - 逻辑浮动坐标。
    * `speedY`: `number` - 垂直浮动速度向量。
    * `sequenceNumber`: `number` - 属于 1 到 5 中第几个音阶序号。
    * `isPopped`: `boolean` - 是否已被点击破裂。
  * `nextExpectedNumber`: `number` (1 到 5) - 当前序列中期待点击破裂的下一个数字。若玩家不按顺序点击标有 `nextExpectedNumber` 的气泡，气泡同样破裂但不更新 `nextExpectedNumber` 计数（确保零挫败惩罚，自由探索）。

---

## 3. 确定性状态转换与 Action 契约

所有状态必须由统一的输入 Action 驱动以生成全新状态，严禁在 Core 中直接修改字段。动作类型包含：
1. `SelectGameAction(gameId)`：切换当前小游戏或返回大厅。
2. `DragStartAction(itemId)`：玩家抓起拼图块或配对形状。
3. `DragMoveAction(itemId, deltaX, deltaY)`：玩家拖拽互动项，更新逻辑坐标位置。
4. `DragEndAction(itemId)`：玩家释放抓持，由 Core 进行磁吸吸附检验并可能触发 `COMPLETED` 状态切换。
5. `TapColorPaletteAction(colorHex)`：独角兽涂色色盘颜色切换。
6. `TapPaintAreaAction(regionId)`：进行独角兽部位染色。
7. `PopBubbleAction(bubbleId)`：气泡点击破裂，判断音调和数数逻辑。

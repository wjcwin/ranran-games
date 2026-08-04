/**
 * DOMRenderer.js
 * 负责大厅及基于 DOM 渲染的小游戏界面（形状配对、气泡数数）
 * 包含完整的鼠标拖拽、多点轻触映射以及顺滑过渡
 */

class DOMRenderer extends Renderer {
  constructor(container, gameCore, audio) {
    super(container, gameCore);
    this.audio = audio;
    this.activeDragItemId = null;
    this.dragStartOffset = { x: 0, y: 0 };
    
    // 绑定事件处理器
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    
    this.animationFrameId = null;
  }

  initialize() {
    super.initialize();
    
    // 全局事件绑定以支持容器外的平滑拖放
    window.addEventListener('mousemove', this.boundPointerMove);
    window.addEventListener('mouseup', this.boundPointerUp);
    window.addEventListener('touchmove', this.boundPointerMove, { passive: false });
    window.addEventListener('touchend', this.boundPointerUp);

    // 如果是数数气泡游戏，开启 requestAnimationFrame 高帧率循环
    if (this.gameCore.state.gameId === 'counting') {
      this.startLoop();
    }
  }

  destroy() {
    super.destroy();
    window.removeEventListener('mousemove', this.boundPointerMove);
    window.removeEventListener('mouseup', this.boundPointerUp);
    window.removeEventListener('touchmove', this.boundPointerMove);
    window.removeEventListener('touchend', this.boundPointerUp);
    
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  render(state) {
    if (state.gameId === 'matching') {
      this.renderMatching(state);
    } else if (state.gameId === 'counting') {
      this.renderCounting(state);
    }
  }

  /* =========================================================================
   * 1. 萌宠形状配对游戏渲染与交互
   * ========================================================================= */
  renderMatching(state) {
    let board = this.container.querySelector('.matching-board');
    if (!board) {
      this.container.innerHTML = '';
      board = document.createElement('div');
      board.className = 'matching-board';
      this.container.appendChild(board);

      // 绘制静态卡槽
      state.slots.forEach(slot => {
        const slotEl = document.createElement('div');
        slotEl.id = `matching_slot_${slot.shape}`;
        slotEl.className = 'matching-slot';
        slotEl.style.left = `${slot.targetX / 10}%`;
        slotEl.style.top = `${slot.targetY / 10}%`;
        slotEl.innerHTML = this.getShapeSymbol(slot.shape);
        board.appendChild(slotEl);
      });
    }

    // 绘制并更新待配对拖动元素
    state.items.forEach(item => {
      let itemEl = board.querySelector(`#${item.id}`);
      if (!itemEl) {
        itemEl = document.createElement('div');
        itemEl.id = item.id;
        itemEl.className = 'matching-item';
        
        const img = document.createElement('img');
        img.src = item.imageUrl;
        itemEl.appendChild(img);
        
        // 绑定鼠标与轻触按压动作
        const onDown = (e) => this.onPointerDown(e, item.id);
        itemEl.addEventListener('mousedown', onDown);
        itemEl.addEventListener('touchstart', onDown, { passive: false });
        
        board.appendChild(itemEl);
      }

      // 更新坐标和吸附特效
      itemEl.style.left = `${item.currentX / 10}%`;
      itemEl.style.top = `${item.currentY / 10}%`;
      
      const slotEl = board.querySelector(`#matching_slot_${item.shape}`);
      if (item.isMatched) {
        itemEl.classList.add('snapped');
        if (slotEl) slotEl.classList.add('matched');
      } else {
        itemEl.classList.remove('snapped');
        if (slotEl) slotEl.classList.remove('matched');
      }
    });
  }

  getShapeSymbol(shape) {
    switch (shape) {
      case 'circle': return '<span style="font-size: 36px; color: var(--pastel-pink);">⚪</span>';
      case 'star': return '<span style="font-size: 36px; color: var(--pastel-yellow);">⭐</span>';
      case 'heart': return '<span style="font-size: 36px; color: var(--pastel-lavender);">💖</span>';
      default: return '';
    }
  }

  onPointerDown(e, itemId) {
    const item = this.gameCore.getState().items.find(i => i.id === itemId);
    if (!item || item.isMatched) return;

    e.preventDefault();
    this.audio.playPop();

    this.activeDragItemId = itemId;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const rect = this.container.getBoundingClientRect();
    const currentPixelX = (item.currentX / 1000) * rect.width;
    const currentPixelY = (item.currentY / 1000) * rect.height;
    
    // 计算手指或光标按下时相对于物件中心位置的偏移量
    this.dragStartOffset.x = clientX - rect.left - currentPixelX;
    this.dragStartOffset.y = clientY - rect.top - currentPixelY;
  }

  onPointerMove(e) {
    if (!this.activeDragItemId) return;
    e.preventDefault();

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const rect = this.container.getBoundingClientRect();
    
    // 计算边界约束内的实时物理像素坐标
    let px = clientX - rect.left - this.dragStartOffset.x;
    let py = clientY - rect.top - this.dragStartOffset.y;
    
    px = Math.max(0, Math.min(rect.width, px));
    py = Math.max(0, Math.min(rect.height, py));

    // 缩放回 0 - 1000 标准解耦比值坐标
    const x = Math.round((px / rect.width) * 1000);
    const y = Math.round((py / rect.height) * 1000);

    this.gameCore.dispatch({
      type: 'DragMoveAction',
      itemId: this.activeDragItemId,
      x: x,
      y: y
    });
  }

  onPointerUp(e) {
    if (!this.activeDragItemId) return;
    const itemId = this.activeDragItemId;
    this.activeDragItemId = null;

    const preState = this.gameCore.getState();
    const preItem = preState.items.find(i => i.id === itemId);
    const preMatched = preItem ? preItem.isMatched : false;

    // 触发逻辑核心释放碰撞检验
    this.gameCore.dispatch({
      type: 'DragEndAction',
      itemId: itemId
    });

    const postItem = this.gameCore.getState().items.find(i => i.id === itemId);
    const postMatched = postItem ? postItem.isMatched : false;

    if (!preMatched && postMatched) {
      // 成功配对磁吸
      this.audio.playSparkle();
    } else if (!postMatched) {
      // 失败弹回归位声效 (零压力)
      this.audio.playPop();
    }
  }

  /* =========================================================================
   * 2. 数数亮闪闪气泡游戏渲染与交互
   * ========================================================================= */
  renderCounting(state) {
    let board = this.container.querySelector('.counting-board');
    if (!board) {
      this.container.innerHTML = '';
      board = document.createElement('div');
      board.className = 'counting-board';
      this.container.appendChild(board);
    }

    // 处理并清空已破裂气泡 DOM
    const currentBubbleIds = state.bubbles.map(b => b.id);
    const renderedEls = board.querySelectorAll('.counting-bubble');
    renderedEls.forEach(el => {
      if (!currentBubbleIds.includes(el.id)) {
        el.remove();
      }
    });

    // 渲染或更新气泡位置
    state.bubbles.forEach(bubble => {
      if (bubble.isPopped) return;

      let bubbleEl = board.querySelector(`#${bubble.id}`);
      if (!bubbleEl) {
        bubbleEl = document.createElement('div');
        bubbleEl.id = bubble.id;
        bubbleEl.className = 'counting-bubble';
        
        // 赋予气泡随机马卡龙背景色 (微量透明)
        bubbleEl.style.backgroundColor = bubble.color + '33';
        bubbleEl.style.borderColor = bubble.color;
        bubbleEl.style.color = bubble.color;
        bubbleEl.textContent = bubble.sequenceNumber;

        // 点击爆裂数数音阶触发
        const handlePop = (e) => {
          e.preventDefault();
          this.popBubble(bubble);
        };
        bubbleEl.addEventListener('mousedown', handlePop);
        bubbleEl.addEventListener('touchstart', handlePop, { passive: false });

        board.appendChild(bubbleEl);
      }

      // 平滑映射 0-1000 标准坐标至 DOM %
      bubbleEl.style.left = `${bubble.x / 10}%`;
      bubbleEl.style.top = `${bubble.y / 10}%`;
    });
  }

  popBubble(bubble) {
    const state = this.gameCore.getState();
    const isNextExpected = bubble.sequenceNumber === state.nextExpectedNumber;
    
    if (isNextExpected) {
      // 顺序点击：播放大调升序木琴音 (0 - 4 阶)
      this.audio.playChime(bubble.sequenceNumber - 1);
    } else {
      // 乱序点击：泡泡依然破裂，播放轻快温暖的水滴音 (零压力，自由探索)
      this.audio.playPop();
    }

    // 调度核心破裂 Action
    this.gameCore.dispatch({
      type: 'PopBubbleAction',
      bubbleId: bubble.id
    });
  }

  // 动画步长更新时序控制 (60 FPS 稳定绘制)
  startLoop() {
    const loop = () => {
      if (this.gameCore && this.gameCore.state.gameId === 'counting' && this.gameCore.state.status === 'PLAYING') {
        if (this.gameCore.update) {
          this.gameCore.update();
        }
        this.render(this.gameCore.getState());
        this.animationFrameId = requestAnimationFrame(loop);
      }
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DOMRenderer };
} else {
  window.DOMRenderer = DOMRenderer;
}

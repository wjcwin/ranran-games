/**
 * CanvasRenderer.js
 * 负责高性能 2D Canvas 绘制
 * 集成小独角兽填色与童话森林大拼图的矢量碰撞、动态重绘与缓动特效
 */

class CanvasRenderer extends Renderer {
  constructor(container, gameCore, audio) {
    super(container, gameCore);
    this.audio = audio;
    
    this.canvas = null;
    this.ctx = null;
    
    // 图像与 SVG 缓存
    this.svgPaths = new Map(); // regionId -> Path2D
    this.bgImage = null;
    
    // 拖拽跟踪
    this.activePieceId = null;
    this.dragOffset = { x: 0, y: 0 };
    
    this.boundMouseDown = this.onMouseDown.bind(this);
    this.boundMouseMove = this.onMouseMove.bind(this);
    this.boundMouseUp = this.onMouseUp.bind(this);
    this.boundTouchStart = this.onTouchStart.bind(this);
    this.boundTouchMove = this.onTouchMove.bind(this);
    this.boundTouchEnd = this.onTouchEnd.bind(this);
  }

  async initialize() {
    this.container.innerHTML = '';
    
    // 1. 创建 Canvas 容器和画布
    const wrapper = document.createElement('div');
    wrapper.className = 'game-canvas-wrapper';
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 520;
    this.canvas.className = 'game-canvas';
    this.ctx = this.canvas.getContext('2d');
    
    wrapper.appendChild(this.canvas);
    this.container.appendChild(wrapper);

    // 2. 根据游戏类型加载资源
    const state = this.gameCore.getState();
    if (state.gameId === 'painting') {
      await this.loadPaintingAssets(state, wrapper);
    } else if (state.gameId === 'jigsaw') {
      await this.loadJigsawAssets(state);
    }

    // 3. 绑定 Canvas 事件监听
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
    
    this.canvas.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    window.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    window.addEventListener('touchend', this.boundTouchEnd);

    // 4. 初次重绘
    super.initialize();
  }

  destroy() {
    super.destroy();
    if (this.canvas) {
      this.canvas.removeEventListener('mousedown', this.boundMouseDown);
      this.canvas.removeEventListener('touchstart', this.boundTouchStart);
    }
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);
  }

  /* =========================================================================
   * A. 独角兽涂色游戏资产加载与重绘
   * ========================================================================= */
  async loadPaintingAssets(state, wrapper) {
    // 加载并解析线稿 SVG 的 vector 闭合路径
    try {
      const response = await fetch(state.svgPath);
      const svgText = await response.text();
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgText, 'image/svg+xml');
      
      const paths = svgDoc.querySelectorAll('path');
      paths.forEach(p => {
        const id = p.getAttribute('id');
        const d = p.getAttribute('d');
        if (id && d) {
          this.svgPaths.set(id, new Path2D(d));
        }
      });
    } catch (e) {
      console.error('Failed to parse vector SVG lineart. Rendering simple shapes instead.', e);
    }

    // 创建马卡龙色盘界面
    const paletteEl = document.createElement('div');
    paletteEl.className = 'paint-palette';
    
    state.palette.forEach(color => {
      const colorBtn = document.createElement('button');
      colorBtn.className = 'palette-color';
      colorBtn.style.backgroundColor = color;
      if (color === state.activeColor) colorBtn.classList.add('active');
      
      colorBtn.addEventListener('click', () => {
        this.audio.playPop();
        this.gameCore.dispatch({
          type: 'TapColorPaletteAction',
          color: color
        });
        
        // 更新激活高亮
        paletteEl.querySelectorAll('.palette-color').forEach(btn => btn.classList.remove('active'));
        colorBtn.classList.add('active');
      });
      
      paletteEl.appendChild(colorBtn);
    });
    
    wrapper.appendChild(paletteEl);
  }

  /* =========================================================================
   * B. 森林大拼图游戏资产加载
   * ========================================================================= */
  async loadJigsawAssets(state) {
    return new Promise((resolve) => {
      this.bgImage = new Image();
      this.bgImage.src = state.bgImageUrl;
      this.bgImage.onload = () => resolve();
    });
  }

  /* =========================================================================
   * C. 游戏重载绘制调度中心
   * ========================================================================= */
  render(state) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    if (state.gameId === 'painting') {
      this.drawPainting(state);
    } else if (state.gameId === 'jigsaw') {
      this.drawJigsaw(state);
    }
  }

  // 1. 绘制填色独角兽
  drawPainting(state) {
    // 渲染各个着色面块
    this.svgPaths.forEach((path2D, id) => {
      const color = state.paintingRegions.get(id) || '#FFFFFF';
      this.ctx.fillStyle = color;
      this.ctx.fill(path2D);
      
      // 绘制可爱厚重的外边框
      this.ctx.strokeStyle = '#4A343F';
      this.ctx.lineWidth = 4;
      this.ctx.stroke(path2D);
    });

    // 绘制非交互的面部装饰细节 (大眼睛、红晕)
    this.ctx.save();
    
    this.ctx.fillStyle = '#4A343F';
    this.ctx.beginPath();
    this.ctx.arc(235, 140, 3.5, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.beginPath();
    this.ctx.arc(233, 138, 1, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#FF9EE2';
    this.ctx.globalAlpha = 0.6;
    this.ctx.beginPath();
    this.ctx.ellipse(245, 148, 5, 3, 0, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.restore();
  }

  // 2. 绘制森林大拼图
  drawJigsaw(state) {
    // A. 绘制卡槽参考图轮廓 (半透明)
    this.ctx.save();
    this.ctx.globalAlpha = 0.25;
    if (this.bgImage) {
      this.ctx.drawImage(this.bgImage, 0, 0, this.canvas.width, this.canvas.height);
    }
    this.ctx.restore();

    // 绘制灰色参考网格虚线以提示幼童
    state.pieces.forEach(piece => {
      const path = new Path2D(piece.clipPath);
      this.ctx.save();
      this.ctx.translate(piece.correctX - 150, piece.correctY - 200); // 锚定参考位置
      this.ctx.strokeStyle = '#D2C4D1';
      this.ctx.lineWidth = 2.5;
      this.ctx.setLineDash([6, 6]);
      this.ctx.stroke(path);
      this.ctx.restore();
    });

    // B. 分层绘制拼片：先绘制已磁吸拼片，再绘制正在拖拽拼片 (保证层级正确)
    const sortedPieces = [...state.pieces].sort((a, b) => {
      if (a.id === this.activePieceId) return 1;
      if (b.id === this.activePieceId) return -1;
      return a.isSnapped ? -1 : 1;
    });

    sortedPieces.forEach(piece => {
      this.ctx.save();
      const path = new Path2D(piece.clipPath);
      
      // 核心矩阵平移变换：只裁剪 correct 处的背景，但渲染在 current 坐标处
      const shiftX = piece.currentX - piece.correctX;
      const shiftY = piece.currentY - piece.correctY;
      
      // 拖动中物件微量缩放与阴影加成
      if (piece.id === this.activePieceId) {
        this.ctx.shadowColor = 'rgba(74, 52, 63, 0.25)';
        this.ctx.shadowBlur = 16;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 8;
      }

      this.ctx.translate(shiftX, shiftY);
      this.ctx.clip(path);
      this.ctx.translate(-shiftX, -shiftY);
      
      // 渲染完整的拼图画面 (由 clip 剪切为碎片图)
      if (this.bgImage) {
        this.ctx.drawImage(this.bgImage, 0, 0, this.canvas.width, this.canvas.height);
      }
      
      this.ctx.restore();

      // 绘制碎片边框
      this.ctx.save();
      this.ctx.translate(shiftX, shiftY);
      this.ctx.strokeStyle = '#4A343F';
      this.ctx.lineWidth = piece.isSnapped ? 3 : 4;
      this.ctx.stroke(path);
      this.ctx.restore();
    });
  }

  /* =========================================================================
   * D. 点击与接触交互事件绑定
   * ========================================================================= */
  
  // 统一鼠标与多点触控的物理像素计算
  getEventCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    // 映射回 canvas 800x520 逻辑分辨率
    const x = ((clientX - rect.left) / rect.width) * this.canvas.width;
    const y = ((clientY - rect.top) / rect.height) * this.canvas.height;
    return { x: Math.round(x), y: Math.round(y) };
  }

  onMouseDown(e) {
    const coords = this.getEventCoords(e);
    const state = this.gameCore.getState();

    if (state.gameId === 'painting') {
      // 检测哪个矢量闭合区域被点击 (高精度 Path2D 判定)
      this.svgPaths.forEach((path2D, id) => {
        if (this.ctx.isPointInPath(path2D, coords.x, coords.y)) {
          this.audio.playPop();
          this.gameCore.dispatch({
            type: 'TapPaintAreaAction',
            regionId: id
          });
        }
      });
    } else if (state.gameId === 'jigsaw') {
      // 检测是否按压在未吸附的拼图块上
      for (let i = state.pieces.length - 1; i >= 0; i--) {
        const piece = state.pieces[i];
        if (piece.isSnapped) continue;

        const path = new Path2D(piece.clipPath);
        this.ctx.save();
        this.ctx.translate(piece.currentX - piece.correctX, piece.currentY - piece.correctY);
        const inPath = this.ctx.isPointInPath(path, coords.x, coords.y);
        this.ctx.restore();

        if (inPath) {
          this.audio.playPop();
          this.activePieceId = piece.id;
          this.dragOffset.x = coords.x - piece.currentX;
          this.dragOffset.y = coords.y - piece.currentY;
          break;
        }
      }
    }
  }

  onMouseMove(e) {
    if (this.activePieceId === null) return;
    e.preventDefault();

    const coords = this.getEventCoords(e);
    const px = Math.max(0, Math.min(this.canvas.width, coords.x - this.dragOffset.x));
    const py = Math.max(0, Math.min(this.canvas.height, coords.y - this.dragOffset.y));

    // 计算标准化的 0-1000 比值坐标发送给 Core
    const x = Math.round((px / this.canvas.width) * 1000);
    const y = Math.round((py / this.canvas.height) * 1000);

    this.gameCore.dispatch({
      type: 'DragMoveAction',
      itemId: this.activePieceId,
      x: Math.round(px), // 拼图在 canvas 中使用逻辑像素以防精度偏移
      y: Math.round(py)
    });
  }

  onMouseUp(e) {
    if (this.activePieceId === null) return;
    const pieceId = this.activePieceId;
    this.activePieceId = null;

    const preState = this.gameCore.getState();
    const prePiece = preState.pieces.find(p => p.id === pieceId);
    const preSnapped = prePiece ? prePiece.isSnapped : false;

    this.gameCore.dispatch({
      type: 'DragEndAction',
      itemId: pieceId
    });

    const postPiece = this.gameCore.getState().pieces.find(p => p.id === pieceId);
    const postSnapped = postPiece ? postPiece.isSnapped : false;

    if (!preSnapped && postSnapped) {
      this.audio.playSparkle(); // 拼图贴合磁吸
    } else if (!postSnapped) {
      this.audio.playPop(); // 复位归位
    }
  }

  onTouchStart(e) {
    e.preventDefault();
    this.onMouseDown(e);
  }

  onTouchMove(e) {
    e.preventDefault();
    this.onMouseMove(e);
  }

  onTouchEnd(e) {
    this.onMouseUp(e);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CanvasRenderer };
} else {
  window.CanvasRenderer = CanvasRenderer;
}

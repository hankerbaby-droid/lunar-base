const IMG_URL = "https://hankerbaby-droid.github.io/moon-base/assets/images"

Page({
  data: {
    autoRotate: true,
    showInfo: false
  },

  onReady() {
    const query = wx.createSelectorQuery()
    query.select("#moonCanvas").fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0]) return
      const canvas = res[0].node
      const ctx = canvas.getContext("2d")
      const dpr = wx.getWindowInfo().pixelRatio
      const w = res[0].width * dpr
      const h = res[0].height * dpr
      canvas.width = w
      canvas.height = h

      this.canvas = canvas
      this.ctx = ctx
      this.dpr = dpr
      this.cw = w
      this.ch = h
      this.angle = 0
      this.touchX = 0
      this.targetAngle = 0
      this.lastTouch = null

      // 加载纹理图片
      this.textureImg = canvas.createImage()
      this.textureImg.src = IMG_URL + "/概念图.png"

      this.textureImg.onload = () => {
        this.startRender()
      }
    })
  },

  startRender() {
    const render = () => {
      if (this.autoRotate) {
        this.angle += 0.008
      }

      this.drawScene()
      this.canvas.requestAnimationFrame(render)
    }
    render()
  },

  drawScene() {
    const ctx = this.ctx
    const w = this.cw
    const h = this.ch
    const dpr = this.dpr

    // 清空画布
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)

    // === 星空 ===
    if (!this.stars) {
      this.stars = []
      for (let i = 0; i < 150; i++) {
        this.stars.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.8,
          r: 0.5 + Math.random() * 2,
          a: 0.3 + Math.random() * 0.7
        })
      }
    }

    this.stars.forEach(s => {
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r * dpr, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,255,255,${s.a})`
      ctx.fill()
    })

    // === 月球 ===
    const cx = w / 2
    const cy = h / 2
    const radius = Math.min(w, h) * 0.28

    // 保存状态
    ctx.save()

    // 创建圆形裁剪区域
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.clip()

    // 绘制纹理 - 用偏移模拟旋转
    const texW = this.textureImg.width
    const texH = this.textureImg.height
    const scale = (radius * 2) / Math.max(texW, texH)
    const sw = texW * scale * 1.5
    const sh = texH * scale * 1.5
    const offsetX = Math.sin(this.angle) * radius * 0.15
    const offsetY = Math.cos(this.angle * 0.7) * radius * 0.08

    ctx.save()
    ctx.drawImage(this.textureImg,
      cx - sw / 2 + offsetX,
      cy - sh / 2 + offsetY,
      sw, sh
    )
    ctx.restore()

    // 叠加光照渐变 - 3D 球体效果
    const grad = ctx.createRadialGradient(
      cx - radius * 0.4, cy - radius * 0.4, radius * 0.1,
      cx, cy, radius
    )
    grad.addColorStop(0, "rgba(200,220,255,0.15)")
    grad.addColorStop(0.4, "rgba(255,255,255,0)")
    grad.addColorStop(0.7, "rgba(0,0,0,0)")
    grad.addColorStop(1, "rgba(0,0,0,0.7)")
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()

    // 球体边缘发光
    const glowGrad = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius * 1.15)
    glowGrad.addColorStop(0, "rgba(108,140,255,0)")
    glowGrad.addColorStop(0.8, "rgba(108,140,255,0)")
    glowGrad.addColorStop(1, "rgba(108,140,255,0.15)")
    ctx.fillStyle = glowGrad
    ctx.beginPath()
    ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()

    // === 月面建筑 ===
    const baseX = cx + Math.sin(this.angle + 0.5) * radius * 0.35
    const baseY = cy - radius * 0.2
    const baseSize = 12 * dpr
    const perspective = 1 - Math.abs(Math.sin(this.angle + 0.5)) * 0.3

    // 主建筑
    this.drawBuilding(ctx, baseX, baseY, baseSize * 3 * perspective, baseSize * 1.5, "#6c8cff")
    // 圆顶
    this.drawDome(ctx, baseX, baseY - baseSize * 0.8 * perspective, baseSize * 1.5 * perspective, "#7d99ff")
    // 左建筑
    this.drawBuilding(ctx, baseX - baseSize * 3.5, baseY + baseSize * 0.3, baseSize * 2 * perspective, baseSize * 1.2, "#8b5cf6")
    // 右建筑
    this.drawBuilding(ctx, baseX + baseSize * 3.5, baseY + baseSize * 0.5, baseSize * 2 * perspective, baseSize * 1, "#f59e0b")
    // 太阳能板
    this.drawPanel(ctx, baseX + baseSize * 5, baseY - baseSize * 0.5, baseSize * 2.5 * perspective, baseSize * 0.3, "#3b82f6")
    this.drawPanel(ctx, baseX - baseSize * 5, baseY - baseSize * 0.3, baseSize * 2 * perspective, baseSize * 0.3, "#3b82f6")

    // 连接线
    ctx.strokeStyle = "rgba(108,140,255,0.15)"
    ctx.lineWidth = 1.5 * dpr
    ctx.setLineDash([4 * dpr, 4 * dpr])
    ctx.beginPath()
    ctx.moveTo(baseX, baseY + baseSize * 0.8)
    ctx.lineTo(baseX, cy + radius * 0.1)
    ctx.stroke()
    ctx.setLineDash([])

    // === 轨道环 ===
    ctx.strokeStyle = "rgba(108,140,255,0.05)"
    ctx.lineWidth = 1 * dpr
    ctx.beginPath()
    ctx.ellipse(cx, cy, radius * 1.35, radius * 0.25, this.angle * 0.3, 0, Math.PI * 2)
    ctx.stroke()

    // 轨道上的小点
    const dotAngle = this.angle * 2
    ctx.beginPath()
    ctx.arc(
      cx + Math.cos(dotAngle) * radius * 1.35,
      cy + Math.sin(dotAngle) * radius * 0.25,
      2 * dpr, 0, Math.PI * 2
    )
    ctx.fillStyle = "rgba(108,140,255,0.3)"
    ctx.fill()
  },

  drawBuilding(ctx, x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x - w / 2, y - h, w, h, 3 * this.dpr)
    ctx.fill()

    // 窗户
    const winSize = Math.min(w * 0.15, 8 * this.dpr)
    ctx.fillStyle = "rgba(255,255,255,0.15)"
    for (let i = 0; i < 3; i++) {
      const wx = x - w / 4 + i * w * 0.25
      const wy = y - h * 0.6
      ctx.fillRect(wx - winSize / 2, wy, winSize, winSize * 1.5)
    }
  },

  drawDome(ctx, x, y, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r / 2, 0, Math.PI, false)
    ctx.fill()
  },

  drawPanel(ctx, x, y, w, h, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.2)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, 2 * this.dpr)
    ctx.fill()

    // 面板分割线
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.lineWidth = 1 * this.dpr
    ctx.beginPath()
    ctx.moveTo(0, -h / 2)
    ctx.lineTo(0, h / 2)
    ctx.stroke()
    ctx.restore()
  },

  // === 触摸交互 ===
  onTouchStart(e) {
    this.lastTouch = { x: e.touches[0].x, y: e.touches[0].y }
  },

  onTouchMove(e) {
    if (!this.lastTouch) return
    const dx = e.touches[0].x - this.lastTouch.x
    this.angle += dx * 0.01
    this.lastTouch = { x: e.touches[0].x, y: e.touches[0].y }
  },

  onTouchEnd() {
    this.lastTouch = null
  },

  toggleRotate() {
    this.setData({ autoRotate: !this.data.autoRotate })
  },

  toggleInfo() {
    this.setData({ showInfo: !this.data.showInfo })
  },

  resetView() {
    this.angle = 0
  },

  goBack() {
    wx.navigateBack({ delta: 1 })
  }
})
Page({
  data: {
    placedCount: 0,
    selectedModule: 'living',
    modules: [
      { id: 'living', name: '居住舱', icon: '🏠', color: '#4a7a9a' },
      { id: 'power', name: '能源站', icon: '⚡', color: '#f59e0b' },
      { id: 'bio', name: '生物舱', icon: '🌱', color: '#10b981' },
      { id: 'comm', name: '通讯塔', icon: '📡', color: '#8b5cf6' },
      { id: 'connector', name: '连接通道', icon: '🔗', color: '#64748b' }
    ],
    gamePhase: 'build',
    wave: 1,
    score: 0,
    survivedCount: 0,
    totalCount: 0
  },

  onReady() {
    var self = this
    var query = wx.createSelectorQuery()
    query.select('#gameCanvas').fields({ node: true, size: true }).exec(function(res) {
      if (!res || !res[0]) return
      var canvas = res[0].node
      var ctx = canvas.getContext('2d')
      var dpr = wx.getWindowInfo().pixelRatio
      var w = res[0].width
      var h = res[0].height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.scale(dpr, dpr)

      self.canvas = canvas
      self.ctx = ctx
      self.cw = w
      self.ch = h
      self.modules = []
      self.gridSize = 70
      self.groundY = h * 0.55
      self.tick = 0
      self.asteroids = []
      self.explosions = []
      self.shieldX = w / 2
      self.shieldY = self.groundY - 20
      self.shieldW = 130
      self.waveTimer = 0
      self.spawnTimer = 0
      self.maxAsteroids = 3
      self.waveSpeed = 1
      self.moduleDead = []
      self.dragIdx = -1
      self.dragShield = false
      self.flashTimer = 0

      self.drawBg()
      self.gameLoop()
    })
  },

  startDefense: function() {
    if (this.modules.length === 0) return
    this.asteroids = []
    this.explosions = []
    this.moduleDead = new Array(this.modules.length).fill(false)
    this.shieldX = this.cw / 2
    this.waveTimer = 0
    this.spawnTimer = 0
    this.maxAsteroids = 3
    this.waveSpeed = 1
    this.wave = 1
    this.score = 0
    this.dragShield = false
    this.setData({ gamePhase: 'defend', wave: 1, score: 0, survivedCount: this.modules.length, totalCount: this.modules.length })
  },

  drawBg: function() {
    var ctx = this.ctx
    var w = this.cw
    var h = this.ch
    var gy = this.groundY
    if (!ctx) return

    var grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#020308')
    grad.addColorStop(0.4, '#050815')
    grad.addColorStop(0.7, '#0d1525')
    grad.addColorStop(1, '#101020')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Stars
    for (var i = 0; i < 150; i++) {
      var sx = (i * 7919 * 7) % w
      var sy = (i * 7919 * 13) % (gy - 20)
      var sr = (i % 3 === 0) ? 2 : 1
      ctx.beginPath()
      ctx.arc(sx, sy, sr, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.6)'
      ctx.fill()
    }

    // Mountains
    ctx.fillStyle = '#0a0a18'
    ctx.beginPath()
    ctx.moveTo(0, gy)
    for (var x = 0; x <= w; x += 8) {
      ctx.lineTo(x, gy - 15 - Math.sin(x * 0.003) * 25 - Math.sin(x * 0.007) * 12)
    }
    ctx.lineTo(w, gy)
    ctx.closePath()
    ctx.fill()

    // Ground
    var gg = ctx.createLinearGradient(0, gy, 0, h)
    gg.addColorStop(0, '#1a1a30')
    gg.addColorStop(0.5, '#1e1e38')
    gg.addColorStop(1, '#101025')
    ctx.fillStyle = gg
    ctx.beginPath()
    ctx.moveTo(0, gy)
    for (var x = 0; x <= w; x += 6) {
      var ry = Math.sin(x * 0.006) * 14 + Math.sin(x * 0.015) * 6 + Math.sin(x * 0.003) * 20
      ctx.lineTo(x, gy + ry)
    }
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()

    // Craters
    var crs = [[0.12, 18, 22], [0.42, 25, 28], [0.68, 20, 18], [0.92, 15, 16]]
    for (var i = 0; i < crs.length; i++) {
      var cx = w * crs[i][0]
      var cy = gy + crs[i][1]
      var cr = crs[i][2]
      ctx.beginPath()
      ctx.ellipse(cx, cy, cr, cr * 0.3, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(12,12,25,0.4)'
      ctx.fill()
    }

    // Grid
    if (this.data.gamePhase === 'build') {
      ctx.strokeStyle = 'rgba(108,140,255,0.08)'
      ctx.lineWidth = 0.5
      var gs = this.gridSize
      for (var x = 0; x < w + gs; x += gs) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, h); ctx.stroke()
      }
      for (var y = gy; y < h + gs; y += gs) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
      }
    }
  },

  drawBox: function(x, y, w, h, r) {
    var ctx = this.ctx
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x + r, y + h)
    ctx.arcTo(x, y + h, x, y + h - r, r)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
    ctx.closePath()
  },

  drawModule: function(m, preview) {
    var ctx = this.ctx
    var gs = this.gridSize
    var cx = m.x
    var cy = m.y
    ctx.save()
    ctx.globalAlpha = preview ? 0.5 : 1

    // Shadow
    if (!preview) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      this.drawBox(cx - gs * 0.4, cy - gs * 0.3, gs * 0.8, gs * 0.6, gs * 0.08)
      ctx.fill()
    }

    // Body color based on type
    var colors = {
      living: { a: '#4a7a9a', b: '#2a4a6a' },
      power: { a: '#f59e0b', b: '#92400e' },
      bio: { a: '#10b981', b: '#065f46' },
      comm: { a: '#6c8cff', b: '#3730a3' },
      connector: { a: '#6a8aaa', b: '#3a5a6a' }
    }
    var c = colors[m.type] || colors.living

    // Draw body
    var bg = ctx.createLinearGradient(cx, cy - gs * 0.25, cx, cy + gs * 0.25)
    bg.addColorStop(0, c.a)
    bg.addColorStop(1, c.b)
    ctx.fillStyle = bg
    this.drawBox(cx - gs * 0.35, cy - gs * 0.25, gs * 0.7, gs * 0.5, gs * 0.06)
    ctx.fill()

    // Type-specific drawing
    if (m.type === 'living') {
      // Windows
      for (var i = -1; i <= 1; i++) {
        ctx.fillStyle = 'rgba(136,204,255,0.5)'
        ctx.beginPath()
        ctx.arc(cx + i * gs * 0.15, cy, gs * 0.06, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#5a7a9a'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    } else if (m.type === 'power') {
      // Solar panels
      ctx.fillStyle = '#1a3050'
      ctx.fillRect(cx - gs * 0.5, cy - gs * 0.08, gs * 0.22, gs * 0.16)
      ctx.fillRect(cx + gs * 0.28, cy - gs * 0.08, gs * 0.22, gs * 0.16)
    } else if (m.type === 'bio') {
      // Dome
      ctx.fillStyle = 'rgba(100,220,180,0.2)'
      ctx.beginPath()
      ctx.arc(cx, cy + gs * 0.02, gs * 0.25, Math.PI, 0)
      ctx.lineTo(cx + gs * 0.25, cy + gs * 0.25)
      ctx.lineTo(cx - gs * 0.25, cy + gs * 0.25)
      ctx.closePath()
      ctx.fill()
    } else if (m.type === 'comm') {
      // Antenna
      ctx.strokeStyle = '#888'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx, cy - gs * 0.2)
      ctx.lineTo(cx, cy - gs * 0.4)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy - gs * 0.4, gs * 0.03, 0, Math.PI * 2)
      ctx.fillStyle = '#ff4444'
      ctx.fill()
    }

    ctx.restore()
  },

  drawAsteroid: function(a) {
    var ctx = this.ctx
    ctx.save()
    ctx.translate(a.x, a.y)
    ctx.rotate(a.rot)

    ctx.beginPath()
    for (var i = 0; i <= 8; i++) {
      var ang = (i / 8) * Math.PI * 2 - Math.PI / 2
      var v = 0.7 + Math.sin(i * 3.7 + a.seed) * 0.3
      var px = Math.cos(ang) * a.size * v
      var py = Math.sin(ang) * a.size * v * 0.85
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = '#6a5a4a'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,200,100,0.2)'
    ctx.lineWidth = 1
    ctx.stroke()

    // Fire tail
    var fl = a.size * 0.6
    ctx.fillStyle = 'rgba(255,150,50,0.4)'
    ctx.beginPath()
    ctx.moveTo(-a.size * 0.2, a.size * 0.8)
    ctx.lineTo(0, a.size * 0.8 + fl)
    ctx.lineTo(a.size * 0.2, a.size * 0.8)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  },

  drawShield: function() {
    var ctx = this.ctx
    var sx = this.shieldX
    var sy = this.shieldY
    var sw = this.shieldW

    // Glow
    var gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sw * 0.6)
    gg.addColorStop(0, 'rgba(108,140,255,0.15)')
    gg.addColorStop(1, 'rgba(108,140,255,0)')
    ctx.fillStyle = gg
    ctx.beginPath()
    ctx.arc(sx, sy, sw * 0.6, 0, Math.PI * 2)
    ctx.fill()

    // Bar
    var sg = ctx.createLinearGradient(sx - sw / 2, sy, sx + sw / 2, sy)
    sg.addColorStop(0, 'rgba(108,140,255,0.3)')
    sg.addColorStop(0.5, 'rgba(180,200,255,0.8)')
    sg.addColorStop(1, 'rgba(108,140,255,0.3)')
    ctx.fillStyle = sg
    this.drawBox(sx - sw / 2, sy - 8, sw, 16, 8)
    ctx.fill()
  },

  drawExplosion: function(e) {
    var ctx = this.ctx
    var p = e.tick / e.dur
    if (p > 1) return
    var r = e.size * (1 + p * 2)
    var al = 1 - p

    ctx.beginPath()
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,200,50,' + (al * 0.3) + ')'
    ctx.fill()

    ctx.beginPath()
    ctx.arc(e.x, e.y, r * 0.6, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,150,50,' + (al * 0.5) + ')'
    ctx.fill()

    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2 + p * 2
      var d = r * 0.8 * p
      ctx.fillStyle = 'rgba(255,200,100,' + (al * 0.6) + ')'
      ctx.fillRect(e.x + Math.cos(ang) * d - 2, e.y + Math.sin(ang) * d - 2, 4, 4)
    }
  },

  gameLoop: function() {
    this.tick++
    this.update()
    var self = this
    this.canvas.requestAnimationFrame(function() { self.gameLoop() })
  },

  update: function() {
    var ctx = this.ctx
    if (!ctx) return
    var phase = this.data.gamePhase

    this.drawBg()

    if (phase === 'build') {
      // Draw placed modules
      for (var i = 0; i < this.modules.length; i++) {
        this.drawModule(this.modules[i], false)
        if (i === this.dragIdx) {
          ctx.strokeStyle = 'rgba(108,140,255,0.6)'
          ctx.lineWidth = 2
          ctx.setLineDash([4, 3])
          var gs = this.gridSize
          var m = this.modules[i]
          this.drawBox(m.x - gs * 0.4, m.y - gs * 0.28, gs * 0.8, gs * 0.56, gs * 0.06)
          ctx.stroke()
          ctx.setLineDash([])
        }
      }
    }

    if (phase === 'defend') {
      // Wave timer
      this.waveTimer++
      if (this.waveTimer > 600) {
        this.waveTimer = 0
        this.wave++
        this.maxAsteroids = 3 + this.wave * 2
        this.waveSpeed = 1 + this.wave * 0.15
        this.setData({ wave: this.wave })
      }

      // Spawn
      this.spawnTimer++
      var interval = Math.max(20, 60 - this.wave * 3)
      if (this.spawnTimer > interval && this.asteroids.length < this.maxAsteroids) {
        this.spawnTimer = 0
        var sz = 10 + Math.random() * 12
        this.asteroids.push({
          x: sz + Math.random() * (this.cw - sz * 2),
          y: -sz,
          size: sz,
          speed: (1 + Math.random()) * this.waveSpeed,
          rot: Math.random() * 0.1,
          seed: Math.random() * 1000
        })
      }

      // Move asteroids
      var alive = []
      for (var i = 0; i < this.asteroids.length; i++) {
        var a = this.asteroids[i]
        a.y += a.speed * 2
        a.rot += 0.02

        // Shield check
        var hitShield = (
          a.y + a.size > this.shieldY - 10 &&
          a.y - a.size < this.shieldY + 10 &&
          a.x > this.shieldX - this.shieldW / 2 &&
          a.x < this.shieldX + this.shieldW / 2
        )

        if (hitShield) {
          this.explosions.push({ x: a.x, y: a.y, size: a.size, tick: 0, dur: 20 })
          this.score += 10 * this.wave
          this.setData({ score: this.score })
          this.flashTimer = 5
          continue
        }

        // Ground check
        if (a.y + a.size > this.groundY) {
          // Find nearest module
          var hitMod = -1
          var minD = this.gridSize * 0.4
          for (var j = 0; j < this.modules.length; j++) {
            if (this.moduleDead[j]) continue
            var d = Math.abs(this.modules[j].x - a.x)
            if (d < minD && Math.abs(this.modules[j].y - a.y) < this.gridSize * 0.3) {
              minD = d
              hitMod = j
            }
          }
          if (hitMod >= 0) {
            this.moduleDead[hitMod] = true
            this.explosions.push({ x: this.modules[hitMod].x, y: this.modules[hitMod].y, size: 35, tick: 0, dur: 30 })
            var aliveCount = 0
            for (var j = 0; j < this.moduleDead.length; j++) {
              if (!this.moduleDead[j]) aliveCount++
            }
            this.score += 50
            this.setData({ score: this.score, survivedCount: aliveCount })
            if (aliveCount === 0) {
              this.setData({ gamePhase: 'gameover', survivedCount: 0 })
              return
            }
            continue
          }
        }

        // Remove if off screen
        if (a.y < this.ch + 50) {
          alive.push(a)
        }
      }
      this.asteroids = alive

      // Update explosions
      var aliveExp = []
      for (var i = 0; i < this.explosions.length; i++) {
        this.explosions[i].tick++
        if (this.explosions[i].tick < this.explosions[i].dur) {
          aliveExp.push(this.explosions[i])
        }
      }
      this.explosions = aliveExp

      // Draw modules
      for (var i = 0; i < this.modules.length; i++) {
        if (this.moduleDead[i]) {
          ctx.fillStyle = 'rgba(30,20,10,0.4)'
          var gs = this.gridSize
          var m = this.modules[i]
          this.drawBox(m.x - gs * 0.38, m.y - gs * 0.28, gs * 0.76, gs * 0.56, gs * 0.06)
          ctx.fill()
        } else {
          this.drawModule(this.modules[i], false)
        }
      }

      // Draw asteroids
      for (var i = 0; i < this.asteroids.length; i++) {
        this.drawAsteroid(this.asteroids[i])
      }

      // Draw shield
      this.drawShield()

      // Draw explosions
      for (var i = 0; i < this.explosions.length; i++) {
        this.drawExplosion(this.explosions[i])
      }

      // Flash
      if (this.flashTimer > 0) {
        this.flashTimer--
      }
    }
  },

  onTouchStart: function(e) {
    var t = e.changedTouches[0]
    if (!t) return

    if (this.data.gamePhase === 'build') {
      var gs = this.gridSize
      for (var i = 0; i < this.modules.length; i++) {
        var m = this.modules[i]
        if (Math.abs(m.x - t.x) < gs * 0.4 && Math.abs(m.y - t.y) < gs * 0.35) {
          this.dragIdx = i
          return
        }
      }
      this.dragIdx = -1
    }

    if (this.data.gamePhase === 'defend') {
      if (Math.abs(t.y - this.shieldY) < 30) {
        this.dragShield = true
      }
    }
  },

  onTouchMove: function(e) {
    var t = e.changedTouches[0]
    if (!t) return

    if (this.data.gamePhase === 'build' && this.dragIdx >= 0) {
      var gs = this.gridSize
      this.modules[this.dragIdx].x = Math.round(t.x / (gs * 0.5)) * (gs * 0.5)
      this.modules[this.dragIdx].y = Math.round(t.y / (gs * 0.5)) * (gs * 0.5)
    }

    if (this.data.gamePhase === 'defend' && this.dragShield) {
      this.shieldX = Math.max(this.shieldW / 2, Math.min(this.cw - this.shieldW / 2, t.x))
    }
  },

  onTouchEnd: function(e) {
    if (this.data.gamePhase === 'defend') {
      this.dragShield = false
      return
    }

    if (this.dragIdx >= 0) {
      this.dragIdx = -1
      return
    }

    var t = e.changedTouches[0]
    if (!t || t.y < this.groundY) return

    // Place new module
    var gs = this.gridSize
    var gx = Math.round(t.x / (gs * 0.5)) * (gs * 0.5)
    var gy = Math.round(t.y / (gs * 0.5)) * (gs * 0.5)

    // Check collision
    for (var i = 0; i < this.modules.length; i++) {
      if (Math.abs(this.modules[i].x - gx) < gs * 0.3 && Math.abs(this.modules[i].y - gy) < gs * 0.3) {
        return
      }
    }

    var sel = null
    // Find selected module data
    for (var i = 0; i < this.data.modules.length; i++) {
      if (this.data.modules[i].id === this.data.selectedModule) {
        sel = this.data.modules[i]
        break
      }
    }
    if (!sel) return

    this.modules.push({ type: sel.id, x: gx, y: gy })
    this.setData({ placedCount: this.modules.length })
  },

  selectModule: function(e) {
    this.setData({ selectedModule: e.currentTarget.dataset.id })
  },

  undoLast: function() {
    if (this.modules.length > 0) {
      this.modules.pop()
      this.setData({ placedCount: this.modules.length })
    }
  },

  restartGame: function() {
    this.modules = []
    this.asteroids = []
    this.explosions = []
    this.moduleDead = []
    this.setData({ gamePhase: 'build', placedCount: 0, wave: 1, score: 0 })
  },

  goBack: function() {
    wx.navigateBack({ delta: 1 })
  }
})
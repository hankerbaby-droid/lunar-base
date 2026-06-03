/* ============================
   月球基地 - 交互脚本
   ============================ */

document.addEventListener('DOMContentLoaded', () => {

  // -------- 导航栏滚动效果 --------
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // -------- 移动端菜单切换 --------
  navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('active');
    navLinks.classList.toggle('open');
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navToggle.classList.remove('active');
      navLinks.classList.remove('open');
    });
  });

  // -------- 数字动画计数器 --------
  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target, 10);
    const duration = 2000;
    const startTime = performance.now();

    const update = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = target;
      }
    };
    requestAnimationFrame(update);
  };

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const numberEl = entry.target.querySelector('.stat-number');
        if (numberEl && !numberEl.dataset.animated) {
          numberEl.dataset.animated = 'true';
          animateCounter(numberEl);
        }
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.stat-item').forEach(item => counterObserver.observe(item));

  // -------- 卡片滚动动画 --------
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = parseInt(entry.target.dataset.delay, 10) || 0;
        entry.target.style.animationDelay = delay + 'ms';
        entry.target.style.opacity = '1';
        cardObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.facility-card').forEach(card => {
    card.style.opacity = '0';
    cardObserver.observe(card);
  });

  // -------- 时间线滚动动画 --------
  const timelineObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        timelineObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.timeline-item').forEach(item => {
    item.style.opacity = '0';
    timelineObserver.observe(item);
  });

  // -------- 订阅表单提交 --------
  document.querySelector('.subscribe-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input');
    if (input.value) {
      alert('\u611f\u8c22\u8ba2\u9605\uff01\u60a8\u5c06\u6536\u5230\u6708\u7403\u57fa\u5730\u7684\u6700\u65b0\u52a8\u6001\u3002');
      input.value = '';
    }
  });

  // -------- 平滑滚动 --------
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // -------- 视频自适应加载 (懒加载) --------
  document.querySelectorAll('video').forEach(video => {
    // 当视频进入视口才开始加载
    const vidObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (video.dataset.src) {
            video.src = video.dataset.src;
          }
          video.preload = 'metadata';
          vidObserver.unobserve(video);
        }
      });
    }, { threshold: 0.1 });
    vidObserver.observe(video);
  });

  console.log('[月球基地] \u9875\u9762\u521d\u59cb\u5316\u5b8c\u6210');
});

  // -------- 月面扫雷游戏 --------
  (function() {
    var LEVELS = {
      easy:   { rows: 9,  cols: 9,  mines: 10 },
      medium: { rows: 16, cols: 16, mines: 40 },
      hard:   { rows: 16, cols: 30, mines: 99 }
    };

    var game = {
      level: 'easy',
      rows: 9, cols: 9, totalMines: 10,
      grid: [],
      revealed: 0,
      flagCount: 0,
      minesRemaining: 10,
      gameOver: false,
      firstClick: true,
      timer: 0,
      timerInterval: null,
      faceEl: null,
      counterEl: null,
      timerEl: null,
      gridEl: null,
      resetBtn: null
    };

    function initGame() {
      game.gridEl = document.getElementById('mineGrid');
      if (!game.gridEl) return;
      game.faceEl = document.getElementById('mineFace');
      game.counterEl = document.getElementById('mineCounter');
      game.timerEl = document.getElementById('mineTimer');
      game.resetBtn = document.getElementById('mineReset');

      newGame();

      game.faceEl.addEventListener('click', newGame);
      game.resetBtn.addEventListener('click', newGame);

      document.querySelectorAll('.mine-lvl-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
          document.querySelectorAll('.mine-lvl-btn').forEach(function(b) { b.classList.remove('active'); });
          btn.classList.add('active');
          game.level = btn.dataset.level;
          newGame();
        });
      });
    }

    function newGame() {
      var lv = LEVELS[game.level];
      game.rows = lv.rows;
      game.cols = lv.cols;
      game.totalMines = lv.mines;
      game.minesRemaining = lv.mines;
      game.revealed = 0;
      game.flagCount = 0;
      game.gameOver = false;
      game.firstClick = true;

      if (game.timerInterval) {
        clearInterval(game.timerInterval);
        game.timerInterval = null;
      }
      game.timer = 0;
      updateTimer();
      updateCounter();

      game.faceEl.textContent = '🙂';

      // 初始化网格
      game.grid = [];
      for (var r = 0; r < game.rows; r++) {
        game.grid[r] = [];
        for (var c = 0; c < game.cols; c++) {
          game.grid[r][c] = { mine: false, revealed: false, flagged: false, adjacent: 0 };
        }
      }

      renderGrid();
    }

    function placeMines(safeR, safeC) {
      var placed = 0;
      while (placed < game.totalMines) {
        var r = Math.floor(Math.random() * game.rows);
        var c = Math.floor(Math.random() * game.cols);
        if (game.grid[r][c].mine) continue;
        // 第一次点击周围安全
        if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
        game.grid[r][c].mine = true;
        placed++;
      }

      // 计算相邻雷数
      for (var r = 0; r < game.rows; r++) {
        for (var c = 0; c < game.cols; c++) {
          if (game.grid[r][c].mine) continue;
          var count = 0;
          forEachNeighbor(r, c, function(nr, nc) {
            if (game.grid[nr][nc].mine) count++;
          });
          game.grid[r][c].adjacent = count;
        }
      }
    }

    function forEachNeighbor(r, c, fn) {
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          var nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < game.rows && nc >= 0 && nc < game.cols) {
            fn(nr, nc);
          }
        }
      }
    }

    function renderGrid() {
      game.gridEl.innerHTML = '';
      game.gridEl.style.gridTemplateColumns = 'repeat(' + game.cols + ', 36px)';

      for (var r = 0; r < game.rows; r++) {
        for (var c = 0; c < game.cols; c++) {
          var cell = document.createElement('button');
          cell.className = 'mine-cell mine-cell-hidden';
          cell.dataset.r = r;
          cell.dataset.c = c;

          cell.addEventListener('mousedown', function(e) {
            if (e.button === 0) game._leftDown = true;
            if (e.button === 2) game._rightDown = true;
            if (game._leftDown && game._rightDown) {
              game._chording = true;
              var r = parseInt(this.dataset.r), c = parseInt(this.dataset.c);
              chord(r, c);
            }
          });
          cell.addEventListener('mouseup', function(e) {
            if (e.button === 0) game._leftDown = false;
            if (e.button === 2) game._rightDown = false;
            if (game._chording) {
              game._chording = false;
              return;
            }
          });
          cell.addEventListener('mouseleave', function() {
            if (game._leftDown && game._rightDown) {
              game._chording = false;
            }
          });
          cell.addEventListener('click', function(e) {
            if (game._chording) { e.stopImmediatePropagation(); return; }
            handleClick(this);
          });
          cell.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            if (game._chording) return;
            handleRightClick(this);
          });

          var longPressTimer = null;
          cell.addEventListener('touchstart', function(e) {
            var self = this;
            longPressTimer = setTimeout(function() {
              handleRightClick(self);
            }, 500);
          }, { passive: true });
          cell.addEventListener('touchend', function() {
            clearTimeout(longPressTimer);
          });
          cell.addEventListener('touchmove', function() {
            clearTimeout(longPressTimer);
          });

          game.gridEl.appendChild(cell);
        }
      }

      // 响应式调整单元格大小
      updateCellSize();
    }

    function updateCellSize() {
      var isMobile = window.innerWidth < 600;
      var size = isMobile ? 30 : 36;
      if (game.cols > 20) size = isMobile ? 24 : 30;
      if (game.cols > 25) size = isMobile ? 20 : 26;
      game.gridEl.style.gridTemplateColumns = 'repeat(' + game.cols + ', ' + size + 'px)';
      var cells = game.gridEl.querySelectorAll('.mine-cell');
      cells.forEach(function(c) {
        c.style.width = size + 'px';
        c.style.height = size + 'px';
        c.style.fontSize = (size * 0.42) + 'px';
      });
    }

    function getCellEl(r, c) {
      return game.gridEl.querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
    }

    function handleClick(el) {
      if (game.gameOver) return;
      var r = parseInt(el.dataset.r), c = parseInt(el.dataset.c);
      var data = game.grid[r][c];
      if (data.flagged || data.revealed) return;

      if (game.firstClick) {
        placeMines(r, c);
        game.firstClick = false;
        startTimer();
      }

      if (data.mine) {
        gameOver(false);
        return;
      }

      reveal(r, c);
      checkWin();
    }

    function handleRightClick(el) {
      if (game.gameOver) return;
      var r = parseInt(el.dataset.r), c = parseInt(el.dataset.c);
      var data = game.grid[r][c];
      if (data.revealed) return;

      if (!data.flagged) {
        data.flagged = true;
        game.flagCount++;
        game.minesRemaining = game.totalMines - game.flagCount;
        updateCounter();
        el.className = 'mine-cell mine-cell-flagged';
        el.textContent = '🚩';
      } else {
        data.flagged = false;
        game.flagCount--;
        game.minesRemaining = game.totalMines - game.flagCount;
        updateCounter();
        el.className = 'mine-cell mine-cell-hidden';
        el.textContent = '';
      }
    }

    function reveal(r, c) {
      var data = game.grid[r][c];
      if (data.revealed || data.flagged || data.mine) return;
      data.revealed = true;
      game.revealed++;

      var el = getCellEl(r, c);
      if (!el) return;

      if (data.adjacent === 0) {
        el.className = 'mine-cell mine-cell-revealed mine-cell-empty';
        el.textContent = '';
        // 泛洪
        forEachNeighbor(r, c, function(nr, nc) {
          reveal(nr, nc);
        });
      } else {
        el.className = 'mine-cell mine-cell-revealed mine-cell-n' + data.adjacent;
        el.textContent = data.adjacent;
      }
    }

    function gameOver(won) {
      game.gameOver = true;
      if (game.timerInterval) {
        clearInterval(game.timerInterval);
        game.timerInterval = null;
      }

      // 显示所有地雷
      for (var r = 0; r < game.rows; r++) {
        for (var c = 0; c < game.cols; c++) {
          var data = game.grid[r][c];
          var el = getCellEl(r, c);
          if (!el) continue;
          if (data.mine && !data.flagged) {
            el.className = 'mine-cell mine-cell-mine';
            el.textContent = '💥';
          }
          if (data.flagged && !data.mine) {
            el.className = 'mine-cell mine-cell-mine';
            el.textContent = '❌';
          }
        }
      }

      if (won) {
        game.faceEl.textContent = '😎';
        // 标记所有地雷为旗子
        for (var r = 0; r < game.rows; r++) {
          for (var c = 0; c < game.cols; c++) {
            if (game.grid[r][c].mine) {
              var el = getCellEl(r, c);
              if (el) {
                el.className = 'mine-cell mine-cell-flagged';
                el.textContent = '🚩';
              }
            }
          }
        }
      } else {
        game.faceEl.textContent = '😵';
        // 标记点中的雷
        game.minesRemaining = 0;
        updateCounter();
      }
    }


    function chord(r, c) {
      if (game.gameOver) return;
      var data = game.grid[r][c];
      if (!data.revealed || data.adjacent === 0) return;

      var flagCount = 0;
      forEachNeighbor(r, c, function(nr, nc) {
        if (game.grid[nr][nc].flagged) flagCount++;
      });

      if (flagCount === data.adjacent) {
        forEachNeighbor(r, c, function(nr, nc) {
          var nd = game.grid[nr][nc];
          if (!nd.revealed && !nd.flagged) {
            if (nd.mine) {
              gameOver(false);
              return;
            }
            reveal(nr, nc);
          }
        });
        checkWin();
      }
    }
    function checkWin() {
      var totalSafe = game.rows * game.cols - game.totalMines;
      if (game.revealed >= totalSafe) {
        gameOver(true);
      }
    }

    function startTimer() {
      if (game.timerInterval) return;
      game.timerInterval = setInterval(function() {
        game.timer++;
        if (game.timer > 999) game.timer = 999;
        updateTimer();
      }, 1000);
    }

    function updateTimer() {
      if (!game.timerEl) return;
      game.timerEl.textContent = String(game.timer).padStart(3, '0');
    }

    function updateCounter() {
      if (!game.counterEl) return;
      var val = Math.max(0, game.minesRemaining);
      game.counterEl.textContent = String(val).padStart(3, '0');
    }

    // 等待 DOM 加载
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initGame);
    } else {
      initGame();
    }

    // 窗口大小变化时调整
    window.addEventListener('resize', function() {
      if (game.gridEl) updateCellSize();
    });
  })();




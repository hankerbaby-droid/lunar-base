const BASE_URL = 'https://hankerbaby-droid.github.io/moon-base'

Page({
  data: {
    navbarScrolled: false,
    menuOpen: false,
    stats: [
      { target: 8, display: '0' },
      { target: 1200, display: '0' },
      { target: 15, display: '0' },
      { target: 380, display: '0' }
    ],
    facilities: [
      {
        img: BASE_URL + '/assets/images/%E7%94%9F%E7%89%A9%E8%88%B1.png',
        badge: '生态', badgeClass: 'badge-bio',
        name: '生态循环种植舱',
        desc: '全自动垂直农场与藻类反应器，提供新鲜蔬果、蛋白质并同步完成空气净化与水循环再生。'
      },
      {
        img: BASE_URL + '/assets/images/jimeng-2025-12-27-1494-%E5%AE%87%E5%AE%99%E9%A3%9E%E8%88%B9%E7%9D%A1%E7%9C%A0%E8%88%B1.png',
        badge: '居住', badgeClass: 'badge-life',
        name: '乘员居住模块',
        desc: '模块化私人睡眠舱配备人工重力模拟、智能环境调节与心理舒缓系统。'
      },
      {
        img: BASE_URL + '/assets/images/%E5%86%85%E9%83%A8%E5%B7%A5%E5%85%B7%E5%92%8C%E5%AE%87%E8%88%AA%E6%9C%8D%E8%88%B1%E5%AE%A4.png',
        badge: '装备', badgeClass: 'badge-trans',
        name: '工具与宇航服舱室',
        desc: '集中存放与维护宇航服、月面作业工具，配备快速除尘、检测与充能系统。'
      },
      {
        img: BASE_URL + '/assets/images/%E5%A4%96%E6%99%AF%E5%B1%80%E9%83%A8.png',
        badge: '能源', badgeClass: 'badge-energy',
        name: '能源与通讯阵列',
        desc: '月面太阳能电池阵列与深空通讯天线群，为基地提供清洁能源与高速数据链路。'
      }
    ],
    timeline: [
      { year: '2034', title: '先遣任务 · 选址勘测', desc: '无人探测器在月球南极完成 12 处候选站点地质勘测，确认最佳建址。' },
      { year: '2036', title: '首批组件着陆', desc: '三舰重型货运飞船先后着陆，运抵能源模块与生态循环系统核心组件。' },
      { year: '2038', title: '首批驻留人员抵达', desc: '12 名先遣队员入驻临时居住舱，启动生态循环系统并开展 3D 打印建筑作业。' },
      { year: '2040', title: '核聚变反应堆并网', desc: '两座水 3 核聚变反应堆成功实现临界，供电能力提升至 85 MW。' },
      { year: '2042', title: '全面运营 · 正式启用', desc: '15 个模块全部就位，常驻人员达 1200 人，正式转入全面科学运营阶段。' },
      { year: '2045+', title: '远景规划 · 月球城市', desc: '计划扩建至 50 个模块，容纳 5000 人，建设月面工厂与深空探测中转站。' }
    ],
    // Media slideshow data
    mediaImages: [
      BASE_URL + '/assets/images/%E6%A6%82%E5%BF%B5%E5%9B%BE.png',
      BASE_URL + '/assets/images/%E5%85%A8%E6%99%AF%E5%9B%BE.png',
      BASE_URL + '/assets/images/%E5%A4%96%E6%99%AF%E5%B1%80%E9%83%A8.png'
    ],
    mediaIndex: 0,
    mediaImages2: [
      BASE_URL + '/assets/images/%E7%94%9F%E7%89%A9%E8%88%B1.png',
      BASE_URL + '/assets/images/%E6%A6%82%E5%BF%B5%E5%9B%BE.png',
      BASE_URL + '/assets/images/jimeng-2025-12-27-1494-%E5%AE%87%E5%AE%99%E9%A3%9E%E8%88%B9%E7%9D%A1%E7%9C%A0%E8%88%B1.png'
    ],
    mediaIndex2: 0,
    mediaCurrentSrc: '',
    mediaCurrentSrc2: ''
  },

  onLoad() {
    var self = this
    // Initialize media slideshow sources
    self.setData({
      mediaCurrentSrc: self.data.mediaImages[0],
      mediaCurrentSrc2: self.data.mediaImages2[0]
    })
    // Start cycling
    setInterval(function() {
      var idx1 = (self.data.mediaIndex + 1) % self.data.mediaImages.length
      var idx2 = (self.data.mediaIndex2 + 1) % self.data.mediaImages2.length
      self.setData({
        mediaIndex: idx1,
        mediaIndex2: idx2,
        mediaCurrentSrc: self.data.mediaImages[idx1],
        mediaCurrentSrc2: self.data.mediaImages2[idx2]
      })
    }, 3500)
    // Start counter animation
    self.startCounter()
  },

  onPageScroll(e) {
    this.setData({ navbarScrolled: e.scrollTop > 60 })
  },

  onHeroError() {
    console.log('Hero image failed to load, using fallback')
  },

  startCounter() {
    var s = JSON.parse(JSON.stringify(this.data.stats))
    var duration = 2000
    var startTime = Date.now()
    var self = this

    function tick() {
      var elapsed = Date.now() - startTime
      var progress = Math.min(elapsed / duration, 1)
      var eased = 1 - Math.pow(1 - progress, 3)

      for (var i = 0; i < s.length; i++) {
        var val = Math.floor(eased * s[i].target)
        s[i].display = String(val)
      }

      self.setData({ stats: s })

      if (progress < 1) {
        setTimeout(tick, 30)
      }
    }
    tick()
  },

  goAR() {
    wx.navigateTo({ url: '/pages/arview/arview' })
  },

  toggleMenu() {
    this.setData({ menuOpen: !this.data.menuOpen })
  },

  scrollTo(e) {
    var target = e.currentTarget.dataset.target
    this.setData({ menuOpen: false })
    var query = wx.createSelectorQuery()
    query.select('#' + target).boundingClientRect(function(rect) {
      if (rect) {
        wx.pageScrollTo({ scrollTop: rect.top + 100, duration: 300 })
      }
    }).exec()
  }
})

// app.js
App({
  onLaunch: function () {
    // 云开发初始化（可选，暂时跳过）
    if (wx.cloud) {
      wx.cloud.init({
        env: 'your-env-id', // 替换为你的云开发环境ID
        traceUser: true,
      });
    }

    // 从本地存储获取用户信息（模拟模式）
    this.checkUserInfo();
  },

  globalData: {
    userInfo: null,
    isRegistered: false,
    isDriver: false, // 是否是车主
    locations: [
      { id: 1, name: '第一食堂', latitude: 39.9645, longitude: 116.3590 },
      { id: 2, name: '生活区2区', latitude: 39.9638, longitude: 116.3575 },
      { id: 3, name: '公共实验楼前门', latitude: 39.9660, longitude: 116.3610 },
      { id: 4, name: '公共实验楼后门', latitude: 39.9665, longitude: 116.3610 },
      { id: 5, name: '图书馆正门', latitude: 39.9655, longitude: 116.3595 },
      { id: 6, name: '图书馆门口', latitude: 39.9653, longitude: 116.3598 },
      { id: 7, name: '图书馆报告厅', latitude: 39.9652, longitude: 116.3592 },
      { id: 8, name: '体育场', latitude: 39.9640, longitude: 116.3615 },
      { id: 9, name: '专享楼A栋门口', latitude: 39.9648, longitude: 116.3605 },
      { id: 10, name: '公共教学楼', latitude: 39.9658, longitude: 116.3600 },
      { id: 11, name: '教师公寓一区', latitude: 39.9635, longitude: 116.3565 },
      { id: 12, name: '教师公寓二区', latitude: 39.9630, longitude: 116.3560 }
    ]
  },

  checkUserInfo: function() {
    // 使用本地存储模拟（跳过云开发）
    const userInfo = wx.getStorageSync('userInfo');
    const isRegistered = wx.getStorageSync('isRegistered');

    if (isRegistered && userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isRegistered = true;
      this.globalData.isDriver = userInfo.role === 'driver';
      // 延迟更新角标，等 tabBar 渲染完成
      setTimeout(function () {
        var messageUtil = require('./utils/message.js');
        messageUtil.updateTabBarBadge();
      }, 1500);
    }
  }
});

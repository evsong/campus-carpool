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
      { id: 1, name: '第一食堂', latitude: 0, longitude: 0 },
      { id: 2, name: '生活区2区', latitude: 0, longitude: 0 },
      { id: 3, name: '公共实验楼前门', latitude: 0, longitude: 0 },
      { id: 4, name: '公共实验楼后门', latitude: 0, longitude: 0 },
      { id: 5, name: '图书馆正门', latitude: 0, longitude: 0 },
      { id: 6, name: '图书馆门口', latitude: 0, longitude: 0 },
      { id: 7, name: '图书馆报告厅', latitude: 0, longitude: 0 },
      { id: 8, name: '体育场', latitude: 0, longitude: 0 },
      { id: 9, name: '专享楼A栋门口', latitude: 0, longitude: 0 },
      { id: 10, name: '公共教学楼', latitude: 0, longitude: 0 },
      { id: 11, name: '教师公寓一区', latitude: 0, longitude: 0 },
      { id: 12, name: '教师公寓二区', latitude: 0, longitude: 0 }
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
    }
  }
});

// app.js
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'your-env-id', // 替换为你的云开发环境ID
        traceUser: true,
      });
    }

    // 获取用户信息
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
    const db = wx.cloud.database();
    wx.cloud.callFunction({
      name: 'login',
      success: res => {
        const openid = res.result.openid;
        db.collection('users').where({
          _openid: openid
        }).get().then(res => {
          if (res.data.length > 0) {
            this.globalData.userInfo = res.data[0];
            this.globalData.isRegistered = true;
            this.globalData.isDriver = res.data[0].role === 'driver';
          }
        });
      }
    });
  }
});

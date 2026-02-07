// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: {},
    isDriver: false,
    tripCount: 0,
    totalPoints: 0,
    monthPoints: 0,
    totalTrips: 0
  },

  onLoad: function () {
    this.loadUserInfo();
  },

  onShow: function () {
    this.loadUserInfo();
  },

  loadUserInfo: function () {
    const userInfo = app.globalData.userInfo || {};
    const isDriver = app.globalData.isDriver;

    this.setData({
      userInfo,
      isDriver
    });

    this.loadTripCount();
    this.loadStats();
  },

  loadTripCount: function () {
    const userInfo = app.globalData.userInfo;
    const isDriver = app.globalData.isDriver;
    if (!userInfo || !userInfo._id) return;

    const orders = wx.getStorageSync('orders') || [];
    let count;
    if (isDriver) {
      count = orders.filter(o => o.driverId === userInfo._id && o.status === 'completed').length;
    } else {
      count = orders.filter(o => (o.passengerId === userInfo._id || o.userId === userInfo._id) && o.status === 'completed').length;
    }
    this.setData({ tripCount: count });
  },

  loadStats: function () {
    var userInfo = app.globalData.userInfo;
    if (!userInfo || !userInfo._id) return;

    var orders = wx.getStorageSync('orders') || [];
    var now = new Date();
    var currentMonth = now.getMonth();
    var currentYear = now.getFullYear();

    var totalPoints = 0;
    var monthPoints = 0;
    var totalTrips = 0;

    orders.forEach(function (o) {
      if (o.status !== 'completed') return;
      var isMyOrder = o.driverId === userInfo._id || o.passengerId === userInfo._id;
      if (!isMyOrder) return;

      var points = o.pointsEarned || 0;
      totalPoints += points;
      totalTrips += 1;

      var createDate = new Date(o.createTime);
      if (createDate.getMonth() === currentMonth && createDate.getFullYear() === currentYear) {
        monthPoints += points;
      }
    });

    this.setData({
      totalPoints: totalPoints,
      monthPoints: monthPoints,
      totalTrips: totalTrips
    });
  },

  switchRole: function () {
    const userInfo = app.globalData.userInfo;
    const newRole = this.data.isDriver ? 'passenger' : 'driver';

    wx.showModal({
      title: '切换角色',
      content: `确定要切换为${newRole === 'driver' ? '车主' : '乘客'}模式吗？`,
      success: res => {
        if (res.confirm) {
          userInfo.role = newRole;
          userInfo.updateTime = new Date();
          wx.setStorageSync('userInfo', userInfo);
          app.globalData.isDriver = newRole === 'driver';
          app.globalData.userInfo = userInfo;

          this.setData({ isDriver: newRole === 'driver' });

          wx.showToast({
            title: `已切换为${newRole === 'driver' ? '车主' : '乘客'}`,
            icon: 'success'
          });
        }
      }
    });
  },

  goToHistory: function () {
    wx.navigateTo({
      url: '/pages/history/history'
    });
  },

  editProfile: function () {
    wx.navigateTo({
      url: '/pages/edit-profile/edit-profile'
    });
  },

  showAbout: function () {
    wx.showModal({
      title: '关于邮伴出行',
      content: '邮伴出行是一款便捷的校园内部拼车工具，旨在帮助教职工互助出行。\n\n版本：1.0.0',
      showCancel: false
    });
  },

  contactAdmin: function () {
    wx.navigateTo({
      url: '/pages/feedback/feedback'
    });
  }
});

// pages/profile/profile.js
const app = getApp();

Page({
  data: {
    userInfo: {},
    isDriver: false,
    tripCount: 0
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
  },

  loadTripCount: function () {
    const db = wx.cloud.database();
    const userInfo = app.globalData.userInfo;
    const isDriver = app.globalData.isDriver;

    if (!userInfo || !userInfo._id) return;

    let query;
    if (isDriver) {
      query = db.collection('orders').where({
        driverId: userInfo._id,
        status: 'completed'
      });
    } else {
      query = db.collection('orders').where({
        status: 'completed'
      });
    }

    query.count().then(res => {
      this.setData({ tripCount: res.total });
    });
  },

  switchRole: function () {
    const db = wx.cloud.database();
    const userInfo = app.globalData.userInfo;
    const newRole = this.data.isDriver ? 'passenger' : 'driver';

    wx.showModal({
      title: '切换角色',
      content: `确定要切换为${newRole === 'driver' ? '车主' : '乘客'}模式吗？`,
      success: res => {
        if (res.confirm) {
          db.collection('users').doc(userInfo._id).update({
            data: {
              role: newRole,
              updateTime: db.serverDate()
            }
          }).then(() => {
            app.globalData.isDriver = newRole === 'driver';
            app.globalData.userInfo.role = newRole;

            this.setData({
              isDriver: newRole === 'driver'
            });

            wx.showToast({
              title: `已切换为${newRole === 'driver' ? '车主' : '乘客'}`,
              icon: 'success'
            });
          });
        }
      }
    });
  },

  goToHistory: function () {
    // 可以扩展一个历史记录页面
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  editProfile: function () {
    // 可以扩展编辑资料页面
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  showAbout: function () {
    wx.showModal({
      title: '关于校园拼车助手',
      content: '校园拼车助手是一款便捷的校园内部拼车工具，旨在帮助教职工互助出行。\n\n版本：1.0.0',
      showCancel: false
    });
  },

  contactAdmin: function () {
    wx.showActionSheet({
      itemList: ['复制管理员电话', '发送反馈'],
      success: res => {
        if (res.tapIndex === 0) {
          wx.setClipboardData({
            data: '请联系管理员',
            success: () => {
              wx.showToast({ title: '已复制', icon: 'success' });
            }
          });
        } else {
          wx.showToast({ title: '功能开发中', icon: 'none' });
        }
      }
    });
  }
});

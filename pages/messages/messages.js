// pages/messages/messages.js
const app = getApp();
const util = require('../../utils/util.js');
const messageUtil = require('../../utils/message.js');

Page({
  data: {
    messages: [],
    hasUnread: false
  },

  onLoad: function () {
    this.loadMessages();
  },

  onShow: function () {
    this.loadMessages();
  },

  onPullDownRefresh: function () {
    this.loadMessages().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  loadMessages: function () {
    return new Promise((resolve) => {
      const allMessages = wx.getStorageSync('messages') || [];
      const userInfo = app.globalData.userInfo;
      const userId = userInfo ? userInfo._id : '';
      const messages = allMessages
        .filter(msg => !msg.userId || msg.userId === userId)
        .sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
        .slice(0, 50)
        .map(msg => ({
          ...msg,
          icon: this.getMessageIcon(msg.type),
          timeText: this.formatMessageTime(msg.createTime)
        }));
      var hasUnread = messages.some(m => !m.isRead);
      this.setData({ messages, hasUnread });
      messageUtil.updateTabBarBadge();
      resolve();
    });
  },

  getMessageIcon: function (type) {
    const iconMap = {
      'new_order': '🚗',
      'order_accepted': '✅',
      'driver_arrived': '📍',
      'order_completed': '🎉',
      'order_cancelled': '❌',
      'weather_alert': '⛈️'
    };
    return iconMap[type] || '📢';
  },

  formatMessageTime: function (timestamp) {
    if (!timestamp) return '';

    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) {
      return '刚刚';
    } else if (minutes < 60) {
      return `${minutes}分钟前`;
    } else if (hours < 24) {
      return `${hours}小时前`;
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return util.formatDate(date);
    }
  },

  goToOrder: function (e) {
    const orderId = e.currentTarget.dataset.id;
    const messageId = e.currentTarget.dataset.messageId;

    // 标记为已读
    if (messageId) {
      const allMessages = wx.getStorageSync('messages') || [];
      const idx = allMessages.findIndex(m => m._id === messageId);
      if (idx >= 0) {
        allMessages[idx].isRead = true;
        wx.setStorageSync('messages', allMessages);
        messageUtil.updateTabBarBadge();
      }
    }

    // 跳转到订单详情
    if (orderId) {
      wx.navigateTo({
        url: `/pages/order/order?id=${orderId}`
      });
    }
  },

  markAllRead: function () {
    const userInfo = app.globalData.userInfo;
    const userId = userInfo ? userInfo._id : '';
    messageUtil.markAllRead(userId);
    this.loadMessages();
    wx.showToast({ title: '已全部标为已读', icon: 'success' });
  }
});

// pages/messages/messages.js
const app = getApp();
const util = require('../../utils/util.js');

Page({
  data: {
    messages: []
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
      const db = wx.cloud.database();

      db.collection('messages')
        .orderBy('createTime', 'desc')
        .limit(50)
        .get()
        .then(res => {
          const messages = res.data.map(msg => {
            return {
              ...msg,
              icon: this.getMessageIcon(msg.type),
              timeText: this.formatMessageTime(msg.createTime)
            };
          });
          this.setData({ messages });
          resolve();
        })
        .catch(() => {
          resolve();
        });
    });
  },

  getMessageIcon: function (type) {
    const iconMap = {
      'new_order': '🚗',
      'order_accepted': '✅',
      'driver_arrived': '📍',
      'order_completed': '🎉',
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
      const db = wx.cloud.database();
      db.collection('messages').doc(messageId).update({
        data: { isRead: true }
      });
    }

    // 跳转到订单详情
    if (orderId) {
      wx.navigateTo({
        url: `/pages/order/order?id=${orderId}`
      });
    }
  }
});

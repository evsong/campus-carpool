// utils/message.js
// 消息通知工具模块

function addMessage(type, title, content, orderId, userId) {
  var messages = wx.getStorageSync('messages') || [];
  var msg = {
    _id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    type: type,
    title: title,
    content: content,
    orderId: orderId || '',
    userId: userId || '',
    isRead: false,
    createTime: new Date().toISOString()
  };
  messages.unshift(msg);
  wx.setStorageSync('messages', messages);
  updateTabBarBadge();
  return msg;
}

function getUnreadCount(userId) {
  var messages = wx.getStorageSync('messages') || [];
  return messages.filter(function (m) {
    return !m.isRead && (!m.userId || m.userId === userId);
  }).length;
}

function markAllRead(userId) {
  var messages = wx.getStorageSync('messages') || [];
  var changed = false;
  messages.forEach(function (m) {
    if (!m.isRead && (!m.userId || m.userId === userId)) {
      m.isRead = true;
      changed = true;
    }
  });
  if (changed) {
    wx.setStorageSync('messages', messages);
    updateTabBarBadge();
  }
}

function updateTabBarBadge() {
  var app = getApp();
  var userInfo = app && app.globalData && app.globalData.userInfo;
  var userId = userInfo ? userInfo._id : '';
  var count = getUnreadCount(userId);
  if (count > 0) {
    wx.setTabBarBadge({ index: 1, text: count > 99 ? '99+' : String(count) });
  } else {
    wx.removeTabBarBadge({ index: 1 });
  }
}

function requestSubscribe(tmplIds) {
  if (!tmplIds || !tmplIds.length) return;
  wx.requestSubscribeMessage({
    tmplIds: tmplIds,
    success: function (res) {
      console.log('订阅消息结果:', res);
    },
    fail: function (err) {
      console.log('订阅消息失败:', err);
    }
  });
}

module.exports = {
  addMessage: addMessage,
  getUnreadCount: getUnreadCount,
  markAllRead: markAllRead,
  updateTabBarBadge: updateTabBarBadge,
  requestSubscribe: requestSubscribe
};

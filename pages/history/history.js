// pages/history/history.js
const app = getApp();
const util = require('../../utils/util.js');

Page({
  data: {
    activeTab: 'all',
    orders: [],
    loading: true
  },

  onLoad: function () {
    this.loadOrders();
  },

  onShow: function () {
    this.loadOrders();
  },

  switchTab: function (e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
    this.loadOrders();
  },

  loadOrders: function () {
    this.setData({ loading: true });

    const userInfo = app.globalData.userInfo;
    const isDriver = app.globalData.isDriver;
    if (!userInfo || !userInfo._id) {
      this.setData({ orders: [], loading: false });
      return;
    }

    // 从本地存储读取订单
    const allOrders = wx.getStorageSync('orders') || [];
    const tab = this.data.activeTab;

    let filtered = allOrders.filter(o => {
      if (isDriver) {
        return o.driverId === userInfo._id;
      }
      return o.passengerId === userInfo._id || o.userId === userInfo._id;
    });

    if (tab === 'completed') {
      filtered = filtered.filter(o => o.status === 'completed');
    } else if (tab === 'cancelled') {
      filtered = filtered.filter(o => o.status === 'cancelled' || o.status === 'expired');
    }

    // 按时间倒序
    filtered.sort((a, b) => {
      const ta = new Date(a.createTime || 0).getTime();
      const tb = new Date(b.createTime || 0).getTime();
      return tb - ta;
    });

    // 格式化状态文本
    filtered = filtered.map(o => ({
      ...o,
      statusText: util.getOrderStatusText(o.status),
      statusClass: util.getOrderStatusClass(o.status),
      dateText: o.createTime ? util.formatDateTime(new Date(o.createTime)) : ''
    }));

    this.setData({ orders: filtered, loading: false });
  },

  goToOrder: function (e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/order/order?id=' + id
    });
  }
});

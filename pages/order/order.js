// pages/order/order.js
const app = getApp();
const util = require('../../utils/util.js');

Page({
  data: {
    orderId: '',
    order: {},
    isDriver: false,
    isMyOrder: false,
    statusText: '',
    statusIcon: '',
    statusClass: '',
    departureTimeText: '',
    driverCount: 0,
    hasThanked: false,
    mapCenter: { latitude: 23.0, longitude: 113.0 },
    markers: [],
    polyline: [],
    eta: ''
  },

  onLoad: function (options) {
    const orderId = options.id;
    this.setData({
      orderId,
      isDriver: app.globalData.isDriver
    });
    this.loadOrder();
    this.getDriverCount();
  },

  onShow: function () {
    if (this.data.orderId) {
      this.loadOrder();
    }
  },

  loadOrder: function () {
    const db = wx.cloud.database();
    db.collection('orders').doc(this.data.orderId).get().then(res => {
      const order = res.data;
      const userInfo = app.globalData.userInfo;

      // 判断是否是自己的订单
      const isMyOrder = order._openid === userInfo._openid ||
        order.driverId === userInfo._id;

      // 格式化出发时间
      let departureTimeText = '';
      if (order.departureTime) {
        departureTimeText = util.formatDateTime(new Date(order.departureTime));
      }

      // 状态显示
      const statusInfo = this.getStatusInfo(order.status);

      this.setData({
        order,
        isMyOrder,
        departureTimeText,
        ...statusInfo
      });

      // 如果是进行中，更新地图
      if (order.status === 'accepted' || order.status === 'ongoing') {
        this.updateMap();
        this.startLocationWatch();
      }
    }).catch(err => {
      console.error('获取订单失败', err);
      wx.showToast({ title: '订单不存在', icon: 'none' });
    });
  },

  getStatusInfo: function (status) {
    const statusMap = {
      'pending': { text: '等待接单', icon: '⏳', class: 'pending' },
      'accepted': { text: '车主已接单', icon: '🚗', class: 'accepted' },
      'ongoing': { text: '行程进行中', icon: '🚙', class: 'ongoing' },
      'completed': { text: '行程已完成', icon: '✅', class: 'completed' },
      'cancelled': { text: '已取消', icon: '❌', class: 'cancelled' },
      'expired': { text: '已过期', icon: '⌛', class: 'expired' }
    };
    const info = statusMap[status] || statusMap['pending'];
    return {
      statusText: info.text,
      statusIcon: info.icon,
      statusClass: info.class
    };
  },

  getDriverCount: function () {
    const db = wx.cloud.database();
    db.collection('users').where({
      role: 'driver'
    }).count().then(res => {
      this.setData({ driverCount: res.total });
    });
  },

  updateMap: function () {
    const order = this.data.order;
    const markers = [];

    // 起点标记
    if (order.startLocation && order.startLocation.latitude) {
      markers.push({
        id: 1,
        latitude: order.startLocation.latitude,
        longitude: order.startLocation.longitude,
        iconPath: '/images/marker-start.png',
        width: 30,
        height: 30
      });
    }

    // 终点标记
    if (order.endLocation && order.endLocation.latitude) {
      markers.push({
        id: 2,
        latitude: order.endLocation.latitude,
        longitude: order.endLocation.longitude,
        iconPath: '/images/marker-end.png',
        width: 30,
        height: 30
      });
    }

    // 车主位置
    if (order.driverLocation) {
      markers.push({
        id: 3,
        latitude: order.driverLocation.latitude,
        longitude: order.driverLocation.longitude,
        iconPath: '/images/marker-car.png',
        width: 40,
        height: 40
      });
    }

    // 乘客位置
    if (order.passengerLocation) {
      markers.push({
        id: 4,
        latitude: order.passengerLocation.latitude,
        longitude: order.passengerLocation.longitude,
        iconPath: '/images/marker-person.png',
        width: 30,
        height: 30
      });
    }

    this.setData({ markers });
  },

  startLocationWatch: function () {
    // 实时更新自己的位置
    this.locationWatcher = wx.onLocationChange(res => {
      this.updateMyLocation(res.latitude, res.longitude);
    });

    wx.startLocationUpdate({
      success: () => {
        console.log('开始位置监听');
      }
    });
  },

  updateMyLocation: function (latitude, longitude) {
    const db = wx.cloud.database();
    const order = this.data.order;
    const isDriver = this.data.isDriver;

    const updateData = {};
    if (isDriver) {
      updateData.driverLocation = { latitude, longitude };
    } else {
      updateData.passengerLocation = { latitude, longitude };
    }

    db.collection('orders').doc(this.data.orderId).update({
      data: updateData
    });
  },

  acceptOrder: function () {
    wx.showModal({
      title: '确认接单',
      content: '确定要接这个订单吗？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '接单中...' });

          wx.cloud.callFunction({
            name: 'acceptOrder',
            data: { orderId: this.data.orderId },
            success: res => {
              wx.hideLoading();
              if (res.result.success) {
                wx.showToast({ title: '接单成功', icon: 'success' });
                this.loadOrder();
              } else {
                wx.showToast({
                  title: res.result.message || '接单失败',
                  icon: 'none'
                });
              }
            },
            fail: () => {
              wx.hideLoading();
              wx.showToast({ title: '接单失败', icon: 'none' });
            }
          });
        }
      }
    });
  },

  markArrived: function () {
    const db = wx.cloud.database();
    db.collection('orders').doc(this.data.orderId).update({
      data: {
        status: 'ongoing'
      }
    }).then(() => {
      wx.showToast({ title: '已通知乘客', icon: 'success' });
      this.loadOrder();
    });
  },

  completeOrder: function () {
    wx.showModal({
      title: '确认完成',
      content: '确认已将乘客送达目的地？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });

          wx.cloud.callFunction({
            name: 'completeOrder',
            data: { orderId: this.data.orderId },
            success: res => {
              wx.hideLoading();
              if (res.result.success) {
                wx.showToast({ title: '行程完成', icon: 'success' });
                this.loadOrder();
              } else {
                wx.showToast({ title: '操作失败', icon: 'none' });
              }
            },
            fail: () => {
              wx.hideLoading();
              wx.showToast({ title: '操作失败', icon: 'none' });
            }
          });
        }
      }
    });
  },

  cancelOrder: function () {
    wx.showModal({
      title: '取消订单',
      content: '确定要取消这个搭车请求吗？',
      success: res => {
        if (res.confirm) {
          const db = wx.cloud.database();
          db.collection('orders').doc(this.data.orderId).update({
            data: {
              status: 'cancelled'
            }
          }).then(() => {
            wx.showToast({ title: '已取消', icon: 'success' });
            setTimeout(() => {
              wx.navigateBack();
            }, 1500);
          });
        }
      }
    });
  },

  thankDriver: function () {
    this.setData({ hasThanked: true });
    wx.showToast({ title: '感谢已发送', icon: 'success' });
  },

  callDriver: function () {
    const phone = this.data.order.driverPhone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  callPassenger: function () {
    const phone = this.data.order.passengerPhone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  onUnload: function () {
    // 停止位置监听
    wx.stopLocationUpdate();
  }
});

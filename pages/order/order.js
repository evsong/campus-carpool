// pages/order/order.js
const app = getApp();
const util = require('../../utils/util.js');
const messageUtil = require('../../utils/message.js');

Page({
  data: {
    orderId: '',
    order: {},
    isDriver: false,
    isMyOrder: false,
    isDriverTrip: false,
    statusText: '',
    statusIcon: '',
    statusClass: '',
    departureTimeText: '',
    driverCount: 0,
    hasThanked: false,
    rating: 0,
    hasRated: false,
    mapCenter: { latitude: 39.9648, longitude: 116.3595 },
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
      this.startPolling();
    }
  },

  onHide: function () {
    this.stopPolling();
  },

  loadOrder: function () {
    const orders = wx.getStorageSync('orders') || [];
    const order = orders.find(o => o._id === this.data.orderId);

    if (!order) {
      wx.showToast({ title: '订单不存在', icon: 'none' });
      return;
    }

    const userInfo = app.globalData.userInfo;
    const isMyOrder = order.passengerId === userInfo._id ||
      order.driverId === userInfo._id;
    const isDriverTrip = order.type === 'driver_trip';

    let departureTimeText = '';
    if (order.departureTime) {
      departureTimeText = util.formatDateTime(new Date(order.departureTime));
    }

    const statusInfo = this.getStatusInfo(order.status, isDriverTrip);

    this.setData({
      order,
      isMyOrder,
      isDriverTrip,
      departureTimeText,
      rating: order.rating || 0,
      hasRated: (order.rating || 0) > 0,
      ...statusInfo
    });

    if (order.status === 'accepted' || order.status === 'ongoing') {
      this.updateMap();
    }
  },

  getStatusInfo: function (status, isDriverTrip) {
    const statusMap = {
      'pending': isDriverTrip
        ? { text: '等待乘客搭乘', icon: '⏳', class: 'pending' }
        : { text: '等待接单', icon: '⏳', class: 'pending' },
      'accepted': isDriverTrip
        ? { text: '乘客已加入', icon: '🚗', class: 'accepted' }
        : { text: '车主已接单', icon: '🚗', class: 'accepted' },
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
    const users = wx.getStorageSync('userInfo');
    // 模拟车主数量
    this.setData({ driverCount: users && users.role === 'driver' ? 1 : 3 });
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
    const isDriver = this.data.isDriver;
    const orders = wx.getStorageSync('orders') || [];
    const idx = orders.findIndex(o => o._id === this.data.orderId);
    if (idx < 0) return;

    if (isDriver) {
      orders[idx].driverLocation = { latitude, longitude };
    } else {
      orders[idx].passengerLocation = { latitude, longitude };
    }
    wx.setStorageSync('orders', orders);
  },

  acceptOrder: function () {
    wx.showModal({
      title: '确认接单',
      content: '确定要接这个订单吗？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '接单中...' });

          const userInfo = app.globalData.userInfo;
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === this.data.orderId);

          if (idx >= 0) {
            orders[idx].status = 'accepted';
            orders[idx].acceptTime = new Date().toISOString();
            orders[idx].driverId = userInfo._id;
            orders[idx].driverName = userInfo.name;
            orders[idx].driverPhone = userInfo.phone;
            orders[idx].driverCarNumber = userInfo.carNumber || '';
            orders[idx].driverAvatarUrl = userInfo.avatarUrl || '';
            wx.setStorageSync('orders', orders);
            messageUtil.addMessage('order_accepted', '订单已接单', '车主 ' + userInfo.name + ' 已接您的订单', this.data.orderId, orders[idx].passengerId);
          }

          wx.hideLoading();
          wx.showToast({ title: '接单成功', icon: 'success' });
          this.loadOrder();
        }
      }
    });
  },

  markArrived: function () {
    const orders = wx.getStorageSync('orders') || [];
    const idx = orders.findIndex(o => o._id === this.data.orderId);
    var passengerId = '';
    if (idx >= 0) {
      orders[idx].status = 'ongoing';
      orders[idx].arrivedTime = new Date().toISOString();
      passengerId = orders[idx].passengerId || '';
      wx.setStorageSync('orders', orders);
    }
    wx.showToast({ title: '已通知乘客', icon: 'success' });
    messageUtil.addMessage('driver_arrived', '车主已到达', '车主已到达上车点', this.data.orderId, passengerId);
    this.loadOrder();
  },

  completeOrder: function () {
    wx.showModal({
      title: '确认完成',
      content: '确认已将乘客送达目的地？',
      success: res => {
        if (res.confirm) {
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === this.data.orderId);
          var pointsEarned = 0;
          var passengerId = '';
          var driverId = '';
          if (idx >= 0) {
            orders[idx].status = 'completed';
            orders[idx].completeTime = new Date().toISOString();
            var isBad = orders[idx].weather && orders[idx].weather.isBadWeather;
            pointsEarned = util.calculatePoints(isBad);
            orders[idx].pointsEarned = pointsEarned;
            passengerId = orders[idx].passengerId || '';
            driverId = orders[idx].driverId || '';
            wx.setStorageSync('orders', orders);
          }
          wx.showToast({ title: '行程完成', icon: 'success' });
          if (passengerId) {
            messageUtil.addMessage('order_completed', '行程完成', '行程已完成，获得' + pointsEarned + '积分', this.data.orderId, passengerId);
          }
          if (driverId) {
            messageUtil.addMessage('order_completed', '行程完成', '行程已完成，获得' + pointsEarned + '积分', this.data.orderId, driverId);
          }
          this.loadOrder();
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
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === this.data.orderId);
          var driverId = '';
          if (idx >= 0) {
            orders[idx].status = 'cancelled';
            orders[idx].cancelTime = new Date().toISOString();
            driverId = orders[idx].driverId || '';
            wx.setStorageSync('orders', orders);
          }
          wx.showToast({ title: '已取消', icon: 'success' });
          if (driverId) {
            messageUtil.addMessage('order_cancelled', '订单已取消', '乘客取消了搭车请求', this.data.orderId, driverId);
          }
          setTimeout(() => { wx.navigateBack(); }, 1500);
        }
      }
    });
  },

  joinTrip: function () {
    wx.showModal({
      title: '申请搭乘',
      content: '确定要申请搭乘这个行程吗？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '申请中...' });

          const userInfo = app.globalData.userInfo;
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === this.data.orderId);

          if (idx >= 0) {
            var order = orders[idx];
            // 多人搭乘支持
            if (!order.passengers) {
              order.passengers = [];
            }
            var alreadyJoined = order.passengers.some(function (p) { return p.userId === userInfo._id; });
            if (alreadyJoined) {
              wx.hideLoading();
              wx.showToast({ title: '您已申请过', icon: 'none' });
              return;
            }
            var availableSeats = order.availableSeats || 1;
            if (order.passengers.length >= availableSeats) {
              wx.hideLoading();
              wx.showToast({ title: '座位已满', icon: 'none' });
              return;
            }
            order.passengers.push({
              userId: userInfo._id,
              name: userInfo.name,
              phone: userInfo.phone,
              department: userInfo.department || '',
              avatarUrl: userInfo.avatarUrl || '',
              joinTime: new Date().toISOString()
            });
            // 兼容旧字段
            if (!order.passengerId) {
              order.passengerId = userInfo._id;
              order.passengerName = userInfo.name;
              order.passengerPhone = userInfo.phone;
              order.passengerDepartment = userInfo.department || '';
              order.passengerAvatarUrl = userInfo.avatarUrl || '';
            }
            if (order.passengers.length >= availableSeats) {
              order.status = 'accepted';
              order.acceptTime = new Date().toISOString();
            }
            wx.setStorageSync('orders', orders);
            messageUtil.addMessage('order_accepted', '乘客已加入', userInfo.name + ' 申请搭乘您的行程', this.data.orderId, order.driverId);
          }

          wx.hideLoading();
          wx.showToast({ title: '申请成功', icon: 'success' });
          this.loadOrder();
        }
      }
    });
  },

  cancelTrip: function () {
    wx.showModal({
      title: '取消行程',
      content: '确定要取消这个行程吗？',
      success: res => {
        if (res.confirm) {
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === this.data.orderId);
          if (idx >= 0) {
            var order = orders[idx];
            order.status = 'cancelled';
            order.cancelTime = new Date().toISOString();
            // 通知所有已搭乘的乘客
            var passengers = order.passengers || [];
            passengers.forEach(function (p) {
              messageUtil.addMessage('order_cancelled', '行程已取消', '车主取消了行程', order._id, p.userId);
            });
            if (!passengers.length && order.passengerId) {
              messageUtil.addMessage('order_cancelled', '行程已取消', '车主取消了行程', order._id, order.passengerId);
            }
            wx.setStorageSync('orders', orders);
          }
          wx.showToast({ title: '已取消', icon: 'success' });
          setTimeout(() => { wx.navigateBack(); }, 1500);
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

  goBackHome: function () {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onUnload: function () {
    this.stopPolling();
    wx.stopLocationUpdate();
  },

  startPolling: function () {
    this.stopPolling();
    var self = this;
    this._pollTimer = setInterval(function () {
      var order = self.data.order;
      if (!order || order.status !== 'pending') {
        self.stopPolling();
        return;
      }
      var orders = wx.getStorageSync('orders') || [];
      var latest = orders.find(function (o) { return o._id === self.data.orderId; });
      if (latest && latest.status !== 'pending') {
        self.loadOrder();
        self.stopPolling();
        var isDriverTrip = latest.type === 'driver_trip';
        if (isDriverTrip && latest.passengerName) {
          wx.showModal({
            title: '有乘客搭乘',
            content: latest.passengerName + ' 申请搭乘您的行程',
            showCancel: false,
            confirmText: '查看'
          });
        } else if (!isDriverTrip && latest.driverName) {
          wx.showModal({
            title: '车主已接单',
            content: latest.driverName + ' 已接您的订单',
            showCancel: false,
            confirmText: '查看'
          });
        }
      }
    }, 3000);
  },

  stopPolling: function () {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
  },

  onRatingChange: function (e) {
    var star = e.currentTarget.dataset.star;
    this.setData({ rating: star });
  },

  submitRating: function () {
    var rating = this.data.rating;
    if (rating <= 0) return;

    var orders = wx.getStorageSync('orders') || [];
    var idx = orders.findIndex(function (o) { return o._id === this.data.orderId; }.bind(this));
    if (idx >= 0) {
      orders[idx].rating = rating;
      wx.setStorageSync('orders', orders);
    }
    this.setData({ hasRated: true });
    wx.showToast({ title: '评价成功', icon: 'success' });
  },

  onShareAppMessage: function () {
    var order = this.data.order;
    var title = '';
    if (order.type === 'driver_trip') {
      title = (order.driverName || '') + ' 发布了行程：' + (order.startLocation ? order.startLocation.name : '') + ' → ' + (order.endLocation ? order.endLocation.name : '');
    } else {
      title = (order.passengerName || '') + ' 的搭车请求：' + (order.startLocation ? order.startLocation.name : '') + ' → ' + (order.endLocation ? order.endLocation.name : '');
    }
    return {
      title: title,
      path: '/pages/order/order?id=' + this.data.orderId
    };
  },
});

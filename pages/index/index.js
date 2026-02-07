// pages/index/index.js
const app = getApp();
const util = require('../../utils/util.js');
const weatherApi = require('../../utils/weather.js');
const messageUtil = require('../../utils/message.js');

Page({
  data: {
    isDriver: false,
    weather: {
      type: '晴',
      temperature: 25,
      humidity: '--',
      windScale: '--',
      airQuality: '--'
    },
    weatherIcon: '☀️',
    isBadWeather: false,
    pendingOrders: [],
    availableTrips: [],
    myActiveOrders: [],
    rankList: [],
    locationId: '101010100' // 默认北京，可根据定位更新
  },

  onLoad: function () {
    this.checkRegistration();
  },

  onShow: function () {
    if (app.globalData.isRegistered) {
      this.cleanExpiredOrders();
      this.setData({
        isDriver: app.globalData.isDriver
      });
      this.loadWeather();
      this.loadPendingOrders();
      this.loadAvailableTrips();
      this.loadMyActiveOrders();
      this.loadRankList();
    }
  },

  onPullDownRefresh: function () {
    this.cleanExpiredOrders();
    Promise.all([
      this.loadWeather(),
      this.loadPendingOrders(),
      this.loadAvailableTrips(),
      this.loadMyActiveOrders(),
      this.loadRankList()
    ]).then(() => {
      wx.stopPullDownRefresh();
    });
  },

  cleanExpiredOrders: function () {
    var orders = wx.getStorageSync('orders') || [];
    var now = new Date();
    var changed = false;

    orders.forEach(function (order) {
      if (order.status !== 'pending') return;
      if (order.isImmediate) {
        var createTime = new Date(order.createTime);
        if (now - createTime > 30 * 60 * 1000) {
          order.status = 'expired';
          changed = true;
        }
      } else if (order.departureTime) {
        var depTime = new Date(order.departureTime);
        if (depTime < now) {
          order.status = 'expired';
          changed = true;
        }
      }
    });

    if (changed) {
      wx.setStorageSync('orders', orders);
    }
  },

  checkRegistration: function () {
    // 等待登录检查完成
    setTimeout(() => {
      if (!app.globalData.isRegistered) {
        wx.redirectTo({
          url: '/pages/register/register'
        });
      }
    }, 1000);
  },

  loadWeather: function () {
    const location = this.data.locationId;

    return Promise.all([
      weatherApi.getWeatherNow(location),
      weatherApi.getAirQuality(location).catch(() => null)
    ]).then(([weatherData, airData]) => {
      const weather = {
        type: weatherData.text,
        temperature: parseInt(weatherData.temp),
        humidity: weatherData.humidity + '%',
        windScale: weatherApi.getWindText(weatherData.windScale),
        airQuality: airData ? airData.category : '优'
      };

      const isBadWeather = util.isBadWeather(weather);
      const weatherIcon = weatherApi.getWeatherIcon(weatherData.icon);

      this.setData({
        weather,
        isBadWeather,
        weatherIcon
      });

      // 存储到全局供其他页面使用
      app.globalData.weather = weather;
    }).catch((err) => {
      console.error('天气获取失败:', err);
    });
  },

  getWeatherIcon: function (type) {
    if (!type) return '☀️';
    if (type.includes('雨')) return '🌧️';
    if (type.includes('雪')) return '❄️';
    if (type.includes('云')) return '☁️';
    if (type.includes('阴')) return '🌥️';
    if (type.includes('雾')) return '🌫️';
    return '☀️';
  },

  loadPendingOrders: function () {
    return new Promise((resolve) => {
      const allOrders = wx.getStorageSync('orders') || [];
      const userInfo = app.globalData.userInfo;
      const orders = allOrders
        .filter(o => o.status === 'pending' && o.type !== 'driver_trip' && o.passengerId !== userInfo._id)
        .sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
        .slice(0, 20)
        .map(order => ({
          ...order,
          departureTimeText: order.isImmediate
            ? '现在出发'
            : util.formatRelativeTime(new Date(order.departureTime))
        }));
      this.setData({ pendingOrders: orders });
      resolve();
    });
  },

  loadRankList: function () {
    return new Promise((resolve) => {
      const allOrders = wx.getStorageSync('orders') || [];
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      // 统计本月已完成订单中每位车主的积分
      const driverMap = {};
      allOrders.forEach(function (o) {
        if (o.status !== 'completed' || !o.driverId || !o.driverName) return;
        var createDate = new Date(o.createTime);
        if (createDate.getMonth() !== currentMonth || createDate.getFullYear() !== currentYear) return;
        var points = o.pointsEarned || 0;
        if (!driverMap[o.driverId]) {
          driverMap[o.driverId] = {
            _id: o.driverId,
            name: o.driverName,
            department: o.driverDepartment || o.driverCarNumber || '',
            monthPoints: 0,
            totalRating: 0,
            ratingCount: 0
          };
        }
        driverMap[o.driverId].monthPoints += points;
        if (o.rating && o.rating > 0) {
          driverMap[o.driverId].totalRating += o.rating;
          driverMap[o.driverId].ratingCount += 1;
        }
      });

      var rankList = Object.keys(driverMap).map(function (k) {
        var d = driverMap[k];
        d.avgRating = d.ratingCount > 0 ? (d.totalRating / d.ratingCount).toFixed(1) : '';
        return d;
      });
      rankList.sort(function (a, b) { return b.monthPoints - a.monthPoints; });
      rankList = rankList.slice(0, 5);

      this.setData({ rankList: rankList });
      resolve();
    });
  },

  loadAvailableTrips: function () {
    return new Promise((resolve) => {
      const allOrders = wx.getStorageSync('orders') || [];
      const userInfo = app.globalData.userInfo;
      const trips = allOrders
        .filter(o => o.type === 'driver_trip' && o.status === 'pending' && o.driverId !== userInfo._id)
        .sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
        .slice(0, 20)
        .map(order => ({
          ...order,
          departureTimeText: order.isImmediate
            ? '现在出发'
            : util.formatRelativeTime(new Date(order.departureTime))
        }));
      this.setData({ availableTrips: trips });
      resolve();
    });
  },

  loadMyActiveOrders: function () {
    return new Promise((resolve) => {
      var allOrders = wx.getStorageSync('orders') || [];
      var userInfo = app.globalData.userInfo;
      var activeStatuses = ['pending', 'accepted', 'ongoing'];
      var myOrders = allOrders
        .filter(function (o) {
          if (activeStatuses.indexOf(o.status) < 0) return false;
          return o.passengerId === userInfo._id || o.driverId === userInfo._id;
        })
        .sort(function (a, b) { return new Date(b.createTime) - new Date(a.createTime); })
        .map(function (order) {
          var statusLabels = {
            pending: order.type === 'driver_trip' ? '等待乘客' : '等待接单',
            accepted: order.type === 'driver_trip' ? '乘客已加入' : '车主已接单',
            ongoing: '行程中'
          };
          return {
            _id: order._id,
            type: order.type || 'passenger_request',
            status: order.status,
            statusLabel: statusLabels[order.status] || order.status,
            startName: order.startLocation ? order.startLocation.name : '',
            endName: order.endLocation ? order.endLocation.name : '',
            departureTimeText: order.isImmediate
              ? '现在出发'
              : util.formatRelativeTime(new Date(order.departureTime))
          };
        });
      this.setData({ myActiveOrders: myOrders });
      resolve();
    });
  },

  goToRequest: function () {
    wx.navigateTo({
      url: '/pages/request/request'
    });
  },

  goToPublishTrip: function () {
    wx.navigateTo({
      url: '/pages/publish-trip/publish-trip'
    });
  },

  goToOrder: function (e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order/order?id=${orderId}`
    });
  },

  acceptOrder: function (e) {
    const orderId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认接单',
      content: '确定要接这个订单吗？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '接单中...' });

          const userInfo = app.globalData.userInfo;
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === orderId);
          if (idx >= 0) {
            orders[idx].status = 'accepted';
            orders[idx].acceptTime = new Date().toISOString();
            orders[idx].driverId = userInfo._id;
            orders[idx].driverName = userInfo.name;
            orders[idx].driverPhone = userInfo.phone;
            orders[idx].driverCarNumber = userInfo.carNumber || '';
            orders[idx].driverAvatarUrl = userInfo.avatarUrl || '';
            wx.setStorageSync('orders', orders);
            messageUtil.addMessage('order_accepted', '订单已接单', '车主 ' + userInfo.name + ' 已接您的订单', orderId, orders[idx].passengerId);
          }

          wx.hideLoading();
          wx.showToast({ title: '接单成功', icon: 'success' });
          this.loadPendingOrders();
          wx.navigateTo({
            url: '/pages/order/order?id=' + orderId
          });
        }
      }
    });
  },

  joinTrip: function (e) {
    const orderId = e.currentTarget.dataset.id;

    wx.showModal({
      title: '申请搭乘',
      content: '确定要申请搭乘这个行程吗？',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '申请中...' });

          const userInfo = app.globalData.userInfo;
          const orders = wx.getStorageSync('orders') || [];
          const idx = orders.findIndex(o => o._id === orderId);
          if (idx >= 0) {
            var order = orders[idx];
            if (!order.passengers) order.passengers = [];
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
            messageUtil.addMessage('order_accepted', '乘客已加入', userInfo.name + ' 申请搭乘您的行程', orderId, order.driverId);
          }

          wx.hideLoading();
          wx.showToast({ title: '申请成功', icon: 'success' });
          this.loadAvailableTrips();
          wx.navigateTo({
            url: '/pages/order/order?id=' + orderId
          });
        }
      }
    });
  },

  switchToDriver: function () {
    const userInfo = app.globalData.userInfo;

    if (!userInfo.carNumber) {
      wx.showModal({
        title: '需要完善信息',
        content: '切换车主模式需要填写车牌号，是否前往完善资料？',
        confirmText: '去填写',
        success: res => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/edit-profile/edit-profile' });
          }
        }
      });
      return;
    }

    wx.showModal({
      title: '切换角色',
      content: '确定要切换为车主模式吗？',
      success: res => {
        if (res.confirm) {
          userInfo.role = 'driver';
          userInfo.updateTime = new Date();
          wx.setStorageSync('userInfo', userInfo);
          app.globalData.isDriver = true;
          app.globalData.userInfo = userInfo;
          this.setData({ isDriver: true });
          wx.showToast({ title: '已切换为车主', icon: 'success' });
        }
      }
    });
  },

  switchToPassenger: function () {
    const userInfo = app.globalData.userInfo;

    wx.showModal({
      title: '切换角色',
      content: '确定要切换为乘客模式吗？',
      success: res => {
        if (res.confirm) {
          userInfo.role = 'passenger';
          userInfo.updateTime = new Date();
          wx.setStorageSync('userInfo', userInfo);
          app.globalData.isDriver = false;
          app.globalData.userInfo = userInfo;
          this.setData({ isDriver: false });
          wx.showToast({ title: '已切换为乘客', icon: 'success' });
        }
      }
    });
  }
});

// pages/request/request.js
const app = getApp();
const util = require('../../utils/util.js');
const messageUtil = require('../../utils/message.js');
const routeHistory = require('../../utils/route-history.js');

Page({
  data: {
    locations: [],
    startLocation: null,
    endLocation: null,
    isImmediate: true,
    scheduleDate: '',
    scheduleTime: '',
    today: '',
    remark: '',
    isBadWeather: false,
    currentLocation: {
      latitude: 23.0,
      longitude: 113.0
    },
    markers: [],
    recommendedLocation: null,
    showLocationModal: false,
    selectingType: '', // 'start' or 'end'
    submitting: false,
    recentRoutes: [],
    quickLocations: [
      { id: 3, name: '公共实验楼前门', short: '公共实验楼', latitude: 0, longitude: 0 },
      { id: 9, name: '专享楼A栋门口', short: '专享楼', latitude: 0, longitude: 0 },
      { id: 11, name: '教师公寓一区', short: '公寓1区', latitude: 0, longitude: 0 },
      { id: 12, name: '教师公寓二区', short: '公寓2区', latitude: 0, longitude: 0 }
    ]
  },

  onLoad: function () {
    const locations = app.globalData.locations;
    const now = new Date();
    const today = util.formatDate(now);
    const currentTime = util.formatTime(now);

    this.setData({
      locations,
      today,
      scheduleDate: today,
      scheduleTime: currentTime,
      recentRoutes: routeHistory.getRecentRoutes()
    });

    this.getCurrentLocation();
    this.checkWeather();
  },

  getCurrentLocation: function () {
    wx.getLocation({
      type: 'gcj02',
      success: res => {
        const { latitude, longitude } = res;
        this.setData({
          currentLocation: { latitude, longitude }
        });
        this.findNearestLocation(latitude, longitude);
      },
      fail: () => {
        console.log('获取位置失败');
      }
    });
  },

  findNearestLocation: function (lat, lng) {
    const locations = this.data.locations;
    let nearest = null;
    let minDistance = Infinity;

    locations.forEach(loc => {
      if (loc.latitude && loc.longitude) {
        const distance = util.calculateDistance(lat, lng, loc.latitude, loc.longitude);
        if (distance < minDistance) {
          minDistance = distance;
          nearest = loc;
        }
      }
    });

    if (nearest) {
      this.setData({ recommendedLocation: nearest });
    }
  },

  checkWeather: function () {
    // 从首页缓存的天气数据判断
    const weather = app.globalData.weather;
    if (weather) {
      const isBadWeather = util.isBadWeather(weather);
      this.setData({ isBadWeather });
    }
  },

  selectStart: function () {
    this.setData({
      showLocationModal: true,
      selectingType: 'start'
    });
  },

  selectEnd: function () {
    this.setData({
      showLocationModal: true,
      selectingType: 'end'
    });
  },

  selectLocation: function (e) {
    const location = e.currentTarget.dataset.location;
    const type = this.data.selectingType;

    if (type === 'start') {
      this.setData({
        startLocation: location,
        showLocationModal: false
      });
    } else {
      this.setData({
        endLocation: location,
        showLocationModal: false
      });
    }

    this.updateMarkers();
  },

  closeModal: function () {
    this.setData({ showLocationModal: false });
  },

  quickSelectStart: function (e) {
    this.setData({ startLocation: e.currentTarget.dataset.location });
    this.updateMarkers();
  },

  quickSelectEnd: function (e) {
    this.setData({ endLocation: e.currentTarget.dataset.location });
    this.updateMarkers();
  },

  selectRecentRoute: function (e) {
    var route = e.currentTarget.dataset.route;
    var locations = this.data.locations;
    var start = locations.find(function (l) { return l.id === route.startId; });
    var end = locations.find(function (l) { return l.id === route.endId; });
    if (start && end) {
      this.setData({ startLocation: start, endLocation: end });
      this.updateMarkers();
    }
  },

  preventMove: function () {
    // 阻止滚动穿透
  },

  updateMarkers: function () {
    const markers = [];
    const { startLocation, endLocation } = this.data;

    if (startLocation && startLocation.latitude) {
      markers.push({
        id: 1,
        latitude: startLocation.latitude,
        longitude: startLocation.longitude,
        iconPath: '/images/marker-start.png',
        width: 30,
        height: 30,
        callout: {
          content: startLocation.name,
          display: 'ALWAYS',
          padding: 8,
          borderRadius: 4
        }
      });
    }

    if (endLocation && endLocation.latitude) {
      markers.push({
        id: 2,
        latitude: endLocation.latitude,
        longitude: endLocation.longitude,
        iconPath: '/images/marker-end.png',
        width: 30,
        height: 30,
        callout: {
          content: endLocation.name,
          display: 'ALWAYS',
          padding: 8,
          borderRadius: 4
        }
      });
    }

    this.setData({ markers });
  },

  selectImmediate: function () {
    this.setData({ isImmediate: true });
  },

  selectSchedule: function () {
    this.setData({ isImmediate: false });
  },

  onDateChange: function (e) {
    this.setData({ scheduleDate: e.detail.value });
  },

  onTimeChange: function (e) {
    this.setData({ scheduleTime: e.detail.value });
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value });
  },

  validateForm: function () {
    const { startLocation, endLocation, isImmediate, scheduleDate, scheduleTime } = this.data;

    if (!startLocation) {
      wx.showToast({ title: '请选择起点', icon: 'none' });
      return false;
    }

    if (!endLocation) {
      wx.showToast({ title: '请选择终点', icon: 'none' });
      return false;
    }

    if (startLocation.id === endLocation.id) {
      wx.showToast({ title: '起点和终点不能相同', icon: 'none' });
      return false;
    }

    if (!isImmediate) {
      const scheduleDateTime = new Date(`${scheduleDate} ${scheduleTime}`);
      if (scheduleDateTime <= new Date()) {
        wx.showToast({ title: '预约时间必须在当前时间之后', icon: 'none' });
        return false;
      }
    }

    return true;
  },

  onSubmit: function () {
    if (this.data.submitting) return;
    if (!this.validateForm()) return;

    this.setData({ submitting: true });

    const { startLocation, endLocation, isImmediate, scheduleDate, scheduleTime, remark, isBadWeather } = this.data;
    const userInfo = app.globalData.userInfo;

    let departureTime;
    if (isImmediate) {
      departureTime = new Date();
    } else {
      departureTime = new Date(`${scheduleDate} ${scheduleTime}`);
    }

    const order = {
      _id: 'order_' + Date.now(),
      startLocation,
      endLocation,
      isImmediate,
      departureTime: departureTime.toISOString(),
      departureTimeText: isImmediate ? '即时出发' : util.formatDateTime(departureTime),
      remark,
      status: 'pending',
      passengerId: userInfo._id,
      passengerName: userInfo.name,
      passengerPhone: userInfo.phone,
      passengerDepartment: userInfo.department,
      passengerAvatarUrl: userInfo.avatarUrl || '',
      weather: {
        type: app.globalData.weather ? app.globalData.weather.type : '',
        temperature: app.globalData.weather ? app.globalData.weather.temperature : '',
        isBadWeather: isBadWeather
      },
      createTime: new Date().toISOString()
    };

    // 保存到本地存储
    const orders = wx.getStorageSync('orders') || [];
    orders.unshift(order);
    wx.setStorageSync('orders', orders);

    // 保存常用路线
    routeHistory.saveRoute(startLocation, endLocation);

    // 生成消息通知（广播给所有车主，不指定userId）
    messageUtil.addMessage('new_order', '新搭车请求', userInfo.name + ' 发起了搭车请求：' + startLocation.name + '→' + endLocation.name, order._id, '');

    // 请求订阅消息权限（模板ID需在小程序后台配置后替换）
    messageUtil.requestSubscribe(['ORDER_ACCEPTED_TMPL_ID', 'ORDER_STATUS_TMPL_ID']);

    this.setData({ submitting: false });

    wx.showToast({
      title: '请求已发送',
      icon: 'success',
      duration: 1500
    });

    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/order/order?id=' + order._id
      });
    }, 1500);
  }
});

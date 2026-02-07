// pages/publish-trip/publish-trip.js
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
    availableSeats: 1,
    seatOptions: [1, 2, 3, 4, 5],
    seatIndex: 0,
    showLocationModal: false,
    selectingType: '',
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

    const userInfo = app.globalData.userInfo;
    const defaultSeats = (userInfo && userInfo.seats) ? userInfo.seats : 1;
    const seatIndex = this.data.seatOptions.indexOf(defaultSeats);

    this.setData({
      locations,
      today,
      scheduleDate: today,
      scheduleTime: currentTime,
      availableSeats: defaultSeats,
      seatIndex: seatIndex >= 0 ? seatIndex : 0,
      recentRoutes: routeHistory.getRecentRoutes()
    });
  },

  selectStart: function () {
    this.setData({ showLocationModal: true, selectingType: 'start' });
  },

  selectEnd: function () {
    this.setData({ showLocationModal: true, selectingType: 'end' });
  },

  selectLocation: function (e) {
    const location = e.currentTarget.dataset.location;
    const type = this.data.selectingType;

    if (type === 'start') {
      this.setData({ startLocation: location, showLocationModal: false });
    } else {
      this.setData({ endLocation: location, showLocationModal: false });
    }
  },

  closeModal: function () {
    this.setData({ showLocationModal: false });
  },

  quickSelectStart: function (e) {
    this.setData({ startLocation: e.currentTarget.dataset.location });
  },

  quickSelectEnd: function (e) {
    this.setData({ endLocation: e.currentTarget.dataset.location });
  },

  selectRecentRoute: function (e) {
    var route = e.currentTarget.dataset.route;
    var locations = this.data.locations;
    var start = locations.find(function (l) { return l.id === route.startId; });
    var end = locations.find(function (l) { return l.id === route.endId; });
    if (start && end) {
      this.setData({ startLocation: start, endLocation: end });
    }
  },

  preventMove: function () {},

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

  onSeatChange: function (e) {
    const idx = e.detail.value;
    this.setData({
      seatIndex: idx,
      availableSeats: this.data.seatOptions[idx]
    });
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
      const scheduleDateTime = new Date(scheduleDate + ' ' + scheduleTime);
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

    const { startLocation, endLocation, isImmediate, scheduleDate, scheduleTime, remark, availableSeats } = this.data;
    const userInfo = app.globalData.userInfo;

    let departureTime;
    if (isImmediate) {
      departureTime = new Date();
    } else {
      departureTime = new Date(scheduleDate + ' ' + scheduleTime);
    }

    const order = {
      _id: 'trip_' + Date.now(),
      type: 'driver_trip',
      driverId: userInfo._id,
      driverName: userInfo.name,
      driverPhone: userInfo.phone,
      driverCarNumber: userInfo.carNumber || '',
      driverDepartment: userInfo.department || '',
      driverAvatarUrl: userInfo.avatarUrl || '',
      passengers: [],
      passengerId: '',
      passengerName: '',
      passengerPhone: '',
      passengerDepartment: '',
      passengerAvatarUrl: '',
      startLocation,
      endLocation,
      isImmediate,
      departureTime: departureTime.toISOString(),
      departureTimeText: isImmediate ? '即时出发' : util.formatDateTime(departureTime),
      availableSeats,
      remark,
      status: 'pending',
      weather: {
        type: app.globalData.weather ? app.globalData.weather.type : '',
        temperature: app.globalData.weather ? app.globalData.weather.temperature : '',
        isBadWeather: false
      },
      createTime: new Date().toISOString()
    };

    const orders = wx.getStorageSync('orders') || [];
    orders.unshift(order);
    wx.setStorageSync('orders', orders);

    // 保存常用路线
    routeHistory.saveRoute(startLocation, endLocation);

    // 生成消息通知（广播，不指定userId）
    messageUtil.addMessage('new_order', '新行程发布', userInfo.name + ' 发布了行程：' + startLocation.name + '→' + endLocation.name, order._id, '');

    // 请求订阅消息权限
    messageUtil.requestSubscribe(['ORDER_ACCEPTED_TMPL_ID', 'ORDER_STATUS_TMPL_ID']);

    this.setData({ submitting: false });

    wx.showToast({ title: '发布成功', icon: 'success', duration: 1500 });

    setTimeout(() => {
      wx.navigateTo({ url: '/pages/order/order?id=' + order._id });
    }, 1500);
  }
});

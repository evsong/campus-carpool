// pages/request/request.js
const app = getApp();
const util = require('../../utils/util.js');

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
    submitting: false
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
      scheduleTime: currentTime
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
    wx.cloud.callFunction({
      name: 'getWeather',
      success: res => {
        if (res.result && res.result.weather) {
          const isBadWeather = util.isBadWeather(res.result.weather);
          this.setData({ isBadWeather });
        }
      }
    });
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
    if (!this.validateForm()) return;

    this.setData({ submitting: true });

    const { startLocation, endLocation, isImmediate, scheduleDate, scheduleTime, remark } = this.data;
    const userInfo = app.globalData.userInfo;

    let departureTime;
    if (isImmediate) {
      departureTime = new Date();
    } else {
      departureTime = new Date(`${scheduleDate} ${scheduleTime}`);
    }

    wx.cloud.callFunction({
      name: 'createOrder',
      data: {
        startLocation,
        endLocation,
        isImmediate,
        departureTime: departureTime.toISOString(),
        remark,
        passengerName: userInfo.name,
        passengerPhone: userInfo.phone,
        passengerDepartment: userInfo.department
      },
      success: res => {
        this.setData({ submitting: false });

        if (res.result.success) {
          wx.showToast({
            title: '请求已发送',
            icon: 'success',
            duration: 1500
          });

          setTimeout(() => {
            wx.navigateTo({
              url: `/pages/order/order?id=${res.result.orderId}`
            });
          }, 1500);
        } else {
          wx.showToast({
            title: res.result.message || '发送失败',
            icon: 'none'
          });
        }
      },
      fail: err => {
        console.error('创建订单失败', err);
        this.setData({ submitting: false });
        wx.showToast({ title: '发送失败，请重试', icon: 'none' });
      }
    });
  }
});

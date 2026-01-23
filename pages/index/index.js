// pages/index/index.js
const app = getApp();
const util = require('../../utils/util.js');
const weatherApi = require('../../utils/weather.js');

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
    rankList: [],
    locationId: '101010100' // 默认北京，可根据定位更新
  },

  onLoad: function () {
    this.checkRegistration();
  },

  onShow: function () {
    if (app.globalData.isRegistered) {
      this.setData({
        isDriver: app.globalData.isDriver
      });
      this.loadWeather();
      this.loadPendingOrders();
      this.loadRankList();
    }
  },

  onPullDownRefresh: function () {
    Promise.all([
      this.loadWeather(),
      this.loadPendingOrders(),
      this.loadRankList()
    ]).then(() => {
      wx.stopPullDownRefresh();
    });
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
      const db = wx.cloud.database();
      db.collection('orders')
        .where({
          status: 'pending'
        })
        .orderBy('createTime', 'desc')
        .limit(20)
        .get()
        .then(res => {
          const orders = res.data.map(order => {
            return {
              ...order,
              departureTimeText: order.isImmediate
                ? '现在出发'
                : util.formatRelativeTime(new Date(order.departureTime))
            };
          });
          this.setData({ pendingOrders: orders });
          resolve();
        })
        .catch(() => {
          resolve();
        });
    });
  },

  loadRankList: function () {
    return new Promise((resolve) => {
      const db = wx.cloud.database();
      const currentMonth = util.getCurrentMonth();

      db.collection('users')
        .where({
          role: 'driver',
          monthPoints: db.command.gt(0)
        })
        .orderBy('monthPoints', 'desc')
        .limit(5)
        .get()
        .then(res => {
          this.setData({ rankList: res.data });
          resolve();
        })
        .catch(() => {
          resolve();
        });
    });
  },

  goToRequest: function () {
    wx.navigateTo({
      url: '/pages/request/request'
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

          wx.cloud.callFunction({
            name: 'acceptOrder',
            data: { orderId },
            success: res => {
              wx.hideLoading();
              if (res.result.success) {
                wx.showToast({ title: '接单成功', icon: 'success' });
                this.loadPendingOrders();
                // 跳转到订单详情
                wx.navigateTo({
                  url: `/pages/order/order?id=${orderId}`
                });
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

  switchToDriver: function () {
    const db = wx.cloud.database();
    const userInfo = app.globalData.userInfo;

    wx.showModal({
      title: '切换角色',
      content: '确定要切换为车主模式吗？',
      success: res => {
        if (res.confirm) {
          db.collection('users').doc(userInfo._id).update({
            data: {
              role: 'driver',
              updateTime: db.serverDate()
            }
          }).then(() => {
            app.globalData.isDriver = true;
            app.globalData.userInfo.role = 'driver';
            this.setData({ isDriver: true });
            wx.showToast({ title: '已切换为车主', icon: 'success' });
          });
        }
      }
    });
  }
});

// pages/register/register.js
const app = getApp();

Page({
  data: {
    avatarUrl: '',
    name: '',
    phone: '',
    department: '',
    role: 'passenger',
    carNumber: '',
    seats: 3,
    seatsIndex: 2,
    seatOptions: [1, 2, 3, 4, 5],
    submitting: false
  },

  onLoad: function (options) {
    // 如果已注册，跳转到首页
    if (app.globalData.isRegistered) {
      wx.switchTab({
        url: '/pages/index/index'
      });
    }
  },

  onNameInput: function (e) {
    this.setData({ name: e.detail.value });
  },

  onPhoneInput: function (e) {
    this.setData({ phone: e.detail.value });
  },

  onDepartmentInput: function (e) {
    this.setData({ department: e.detail.value });
  },

  selectRole: function (e) {
    const role = e.currentTarget.dataset.role;
    this.setData({ role });
  },

  onCarNumberInput: function (e) {
    this.setData({ carNumber: e.detail.value.toUpperCase() });
  },

  onSeatsChange: function (e) {
    const index = e.detail.value;
    this.setData({
      seatsIndex: index,
      seats: this.data.seatOptions[index]
    });
  },

  onChooseAvatar: function (e) {
    const { avatarUrl } = e.detail;
    this.setData({ avatarUrl });
  },

  validateForm: function () {
    const { name, phone, department, role, carNumber } = this.data;

    if (!name.trim()) {
      wx.showToast({ title: '请输入姓名', icon: 'none' });
      return false;
    }

    if (!phone || !/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return false;
    }

    if (!department.trim()) {
      wx.showToast({ title: '请输入部门/院系', icon: 'none' });
      return false;
    }

    return true;
  },

  onSubmit: function () {
    if (!this.validateForm()) return;

    this.setData({ submitting: true });

    const { name, phone, department, role, carNumber, seats, avatarUrl } = this.data;

    const userData = {
      _id: 'mock_user_' + Date.now(),
      name: name.trim(),
      phone,
      department: department.trim(),
      role,
      avatarUrl: avatarUrl || '',
      points: 100,
      monthPoints: 50,
      createTime: new Date(),
      updateTime: new Date()
    };

    // 车主额外信息
    if (role === 'driver') {
      userData.carNumber = carNumber.trim() || '粤A12345';
      userData.seats = seats;
    }

    // 使用本地存储模拟注册（跳过云开发）
    wx.setStorageSync('userInfo', userData);
    wx.setStorageSync('isRegistered', true);

    app.globalData.userInfo = userData;
    app.globalData.isRegistered = true;
    app.globalData.isDriver = role === 'driver';

    wx.showToast({
      title: '注册成功',
      icon: 'success',
      duration: 1500,
      complete: () => {
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }, 1500);
      }
    });
  }
});

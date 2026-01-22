// pages/register/register.js
const app = getApp();

Page({
  data: {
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

    const db = wx.cloud.database();
    const { name, phone, department, role, carNumber, seats } = this.data;

    const userData = {
      name: name.trim(),
      phone,
      department: department.trim(),
      role,
      points: 0,
      monthPoints: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    };

    // 车主额外信息
    if (role === 'driver') {
      userData.carNumber = carNumber.trim();
      userData.seats = seats;
    }

    db.collection('users').add({
      data: userData,
      success: res => {
        app.globalData.userInfo = {
          _id: res._id,
          ...userData
        };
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
      },
      fail: err => {
        console.error('注册失败', err);
        wx.showToast({ title: '注册失败，请重试', icon: 'none' });
        this.setData({ submitting: false });
      }
    });
  }
});

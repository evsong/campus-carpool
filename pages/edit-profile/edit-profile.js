// pages/edit-profile/edit-profile.js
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

  onLoad: function () {
    const userInfo = app.globalData.userInfo || {};
    const seatsIndex = this.data.seatOptions.indexOf(userInfo.seats || 3);
    this.setData({
      avatarUrl: userInfo.avatarUrl || '',
      name: userInfo.name || '',
      phone: userInfo.phone || '',
      department: userInfo.department || '',
      role: userInfo.role || 'passenger',
      carNumber: userInfo.carNumber || '',
      seats: userInfo.seats || 3,
      seatsIndex: seatsIndex >= 0 ? seatsIndex : 2
    });
  },

  onChooseAvatar: function (e) {
    this.setData({ avatarUrl: e.detail.avatarUrl });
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
    this.setData({ role: e.currentTarget.dataset.role });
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
    const { name, phone, department } = this.data;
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

  onSave: function () {
    if (!this.validateForm()) return;
    this.setData({ submitting: true });

    const userInfo = app.globalData.userInfo || {};
    const { name, phone, department, role, carNumber, seats, avatarUrl } = this.data;

    const updated = {
      ...userInfo,
      name: name.trim(),
      phone,
      department: department.trim(),
      role,
      avatarUrl: avatarUrl || '',
      updateTime: new Date()
    };

    if (role === 'driver') {
      updated.carNumber = carNumber.trim() || '';
      updated.seats = seats;
    }

    wx.setStorageSync('userInfo', updated);
    app.globalData.userInfo = updated;
    app.globalData.isDriver = role === 'driver';

    wx.showToast({
      title: '保存成功',
      icon: 'success',
      duration: 1500,
      complete: () => {
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      }
    });
  }
});

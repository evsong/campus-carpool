// pages/feedback/feedback.js
const app = getApp();

Page({
  data: {
    typeIndex: 0,
    typeOptions: ['功能建议', '问题反馈', '投诉', '其他'],
    content: '',
    contact: '',
    submitting: false
  },

  onTypeChange: function (e) {
    this.setData({ typeIndex: e.detail.value });
  },

  onContentInput: function (e) {
    this.setData({ content: e.detail.value });
  },

  onContactInput: function (e) {
    this.setData({ contact: e.detail.value });
  },

  onSubmit: function () {
    const { content, typeIndex, typeOptions, contact } = this.data;

    if (!content.trim()) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    const userInfo = app.globalData.userInfo || {};
    const feedback = {
      _id: 'feedback_' + Date.now(),
      type: typeOptions[typeIndex],
      content: content.trim(),
      contact: contact.trim(),
      userName: userInfo.name || '',
      userId: userInfo._id || '',
      createTime: new Date()
    };

    // 保存到本地存储
    const list = wx.getStorageSync('feedbackList') || [];
    list.unshift(feedback);
    wx.setStorageSync('feedbackList', list);

    this.setData({ submitting: false });

    wx.showToast({
      title: '提交成功',
      icon: 'success',
      duration: 1500,
      complete: () => {
        setTimeout(() => { wx.navigateBack(); }, 1500);
      }
    });
  }
});

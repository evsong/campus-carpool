// cloudfunctions/acceptOrder/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { orderId } = event;

  try {
    // 获取车主信息
    const driverResult = await db.collection('users').where({
      _openid: wxContext.OPENID
    }).get();

    if (driverResult.data.length === 0) {
      return { success: false, message: '用户不存在' };
    }

    const driver = driverResult.data[0];

    // 检查订单状态
    const orderResult = await db.collection('orders').doc(orderId).get();
    const order = orderResult.data;

    if (order.status !== 'pending') {
      return { success: false, message: '订单已被接单或已取消' };
    }

    // 更新订单
    await db.collection('orders').doc(orderId).update({
      data: {
        status: 'accepted',
        driverId: driver._id,
        driverName: driver.name,
        driverPhone: driver.phone,
        driverCarNumber: driver.carNumber || '',
        acceptTime: db.serverDate()
      }
    });

    // 通知乘客
    await db.collection('messages').add({
      data: {
        _openid: order._openid,
        type: 'order_accepted',
        title: '订单已被接单',
        content: `${driver.name}老师已接单，车牌号：${driver.carNumber || '未填写'}`,
        orderId,
        isRead: false,
        createTime: db.serverDate()
      }
    });

    return { success: true };
  } catch (error) {
    console.error('接单失败', error);
    return { success: false, message: '接单失败' };
  }
};

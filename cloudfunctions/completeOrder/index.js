// cloudfunctions/completeOrder/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { orderId } = event;

  try {
    // 获取订单信息
    const orderResult = await db.collection('orders').doc(orderId).get();
    const order = orderResult.data;

    if (!order.driverId) {
      return { success: false, message: '订单无效' };
    }

    // 计算积分
    const isBadWeather = order.weather && order.weather.isBadWeather;
    const pointsEarned = isBadWeather ? 2 : 1;

    // 更新订单状态
    await db.collection('orders').doc(orderId).update({
      data: {
        status: 'completed',
        pointsEarned,
        completeTime: db.serverDate()
      }
    });

    // 更新车主积分
    await db.collection('users').doc(order.driverId).update({
      data: {
        points: _.inc(pointsEarned),
        monthPoints: _.inc(pointsEarned)
      }
    });

    // 创建行程记录
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    await db.collection('records').add({
      data: {
        orderId,
        driverId: order.driverId,
        passengerId: order._openid,
        startLocation: order.startLocation.name,
        endLocation: order.endLocation.name,
        weather: order.weather,
        pointsEarned,
        completeTime: db.serverDate(),
        month
      }
    });

    // 通知双方
    await db.collection('messages').add({
      data: {
        _openid: order._openid,
        type: 'order_completed',
        title: '行程已完成',
        content: `感谢${order.driverName}老师的接送！`,
        orderId,
        isRead: false,
        createTime: db.serverDate()
      }
    });

    return { success: true, pointsEarned };
  } catch (error) {
    console.error('完成订单失败', error);
    return { success: false, message: '操作失败' };
  }
};

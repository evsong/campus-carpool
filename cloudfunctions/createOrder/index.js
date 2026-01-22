// cloudfunctions/createOrder/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const {
    startLocation,
    endLocation,
    isImmediate,
    departureTime,
    remark,
    passengerName,
    passengerPhone,
    passengerDepartment
  } = event;

  try {
    // 获取当前天气
    let weather = { type: '晴', temperature: 25, isBadWeather: false };
    // 实际项目中这里应该调用天气API

    // 判断是否恶劣天气
    const isBadWeather = checkBadWeather(weather);
    weather.isBadWeather = isBadWeather;

    // 创建订单
    const orderData = {
      _openid: wxContext.OPENID,
      passengerName,
      passengerPhone,
      passengerDepartment,
      passengerLocation: null,
      driverId: null,
      driverName: null,
      driverPhone: null,
      driverCarNumber: null,
      driverLocation: null,
      startLocation,
      endLocation,
      departureTime: new Date(departureTime),
      isImmediate,
      remark: remark || '',
      status: 'pending',
      weather,
      pointsEarned: 0,
      createTime: db.serverDate(),
      acceptTime: null,
      completeTime: null
    };

    const result = await db.collection('orders').add({
      data: orderData
    });

    // 通知所有车主
    await notifyDrivers(result._id, passengerName, startLocation, endLocation, departureTime, isImmediate);

    return {
      success: true,
      orderId: result._id
    };
  } catch (error) {
    console.error('创建订单失败', error);
    return {
      success: false,
      message: '创建订单失败'
    };
  }
};

function checkBadWeather(weather) {
  if (!weather) return false;

  const badTypes = ['雨', '雪', '暴雨', '大雨', '中雨', '雷阵雨', '暴雪', '大雪'];
  const temp = weather.temperature;

  if (badTypes.some(t => weather.type && weather.type.includes(t))) {
    return true;
  }

  if (temp >= 35 || temp <= 5) {
    return true;
  }

  return false;
}

async function notifyDrivers(orderId, passengerName, startLocation, endLocation, departureTime, isImmediate) {
  try {
    // 获取所有车主
    const driversResult = await db.collection('users').where({
      role: 'driver'
    }).get();

    const drivers = driversResult.data;
    const timeText = isImmediate ? '现在出发' : new Date(departureTime).toLocaleString('zh-CN');

    // 为每个车主创建消息
    const messages = drivers.map(driver => ({
      _openid: driver._openid,
      userId: driver._id,
      type: 'new_order',
      title: '新的搭车请求',
      content: `${passengerName}需要搭车：${startLocation.name}→${endLocation.name}，${timeText}`,
      orderId,
      isRead: false,
      createTime: db.serverDate()
    }));

    if (messages.length > 0) {
      // 批量插入消息
      for (const msg of messages) {
        await db.collection('messages').add({ data: msg });
      }
    }

    // 发送订阅消息 (需要配置模板)
    // await sendSubscribeMessage(drivers, orderId, passengerName, startLocation, endLocation, timeText);

  } catch (error) {
    console.error('通知车主失败', error);
  }
}

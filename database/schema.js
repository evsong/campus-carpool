// 数据库结构定义文档
// 用于微信云开发数据库初始化

/**
 * 集合: users - 用户信息表
 *
 * 字段:
 * - _id: 自动生成
 * - _openid: 微信openid (自动)
 * - name: 姓名 (string)
 * - phone: 手机号 (string)
 * - department: 部门/院系 (string)
 * - role: 角色 (string) - 'driver' 车主 / 'passenger' 乘客
 * - carNumber: 车牌号 (string, 可选)
 * - seats: 可搭载人数 (number, 可选)
 * - points: 积分 (number, 默认0)
 * - monthPoints: 本月积分 (number)
 * - avatarUrl: 头像 (string)
 * - createTime: 注册时间 (date)
 * - updateTime: 更新时间 (date)
 */

/**
 * 集合: orders - 订单表
 *
 * 字段:
 * - _id: 自动生成
 * - _openid: 发起人openid
 * - passengerId: 乘客用户ID (string)
 * - passengerName: 乘客姓名 (string)
 * - passengerPhone: 乘客手机 (string)
 * - passengerLocation: 乘客实时位置 (object: {latitude, longitude})
 * - driverId: 接单车主ID (string, 可为空)
 * - driverName: 车主姓名 (string)
 * - driverPhone: 车主手机 (string)
 * - driverCarNumber: 车牌号 (string)
 * - driverLocation: 车主实时位置 (object: {latitude, longitude})
 * - startLocation: 起点 (object: {id, name, latitude, longitude})
 * - endLocation: 终点 (object: {id, name, latitude, longitude})
 * - departureTime: 出发时间 (date)
 * - isImmediate: 是否即时叫车 (boolean)
 * - remark: 备注 (string)
 * - status: 订单状态 (string)
 *   - 'pending': 等待接单
 *   - 'accepted': 已接单
 *   - 'ongoing': 进行中
 *   - 'completed': 已完成
 *   - 'cancelled': 已取消
 *   - 'expired': 已过期
 * - weather: 下单时天气 (object: {type, temperature, isBadWeather})
 * - pointsEarned: 获得积分 (number)
 * - createTime: 创建时间 (date)
 * - acceptTime: 接单时间 (date)
 * - completeTime: 完成时间 (date)
 */

/**
 * 集合: messages - 消息通知表
 *
 * 字段:
 * - _id: 自动生成
 * - _openid: 接收人openid
 * - userId: 接收人用户ID (string)
 * - type: 消息类型 (string)
 *   - 'new_order': 新订单通知 (给车主)
 *   - 'order_accepted': 订单被接 (给乘客)
 *   - 'driver_arrived': 车主到达 (给乘客)
 *   - 'order_completed': 订单完成
 *   - 'weather_alert': 天气预警
 * - title: 消息标题 (string)
 * - content: 消息内容 (string)
 * - orderId: 关联订单ID (string, 可选)
 * - isRead: 是否已读 (boolean)
 * - createTime: 创建时间 (date)
 */

/**
 * 集合: records - 行程记录表 (用于统计)
 *
 * 字段:
 * - _id: 自动生成
 * - orderId: 订单ID (string)
 * - driverId: 车主ID (string)
 * - passengerId: 乘客ID (string)
 * - startLocation: 起点名称 (string)
 * - endLocation: 终点名称 (string)
 * - weather: 天气情况 (object)
 * - pointsEarned: 获得积分 (number)
 * - completeTime: 完成时间 (date)
 * - month: 月份 (string, 格式: '2026-01')
 */

module.exports = {
  collections: ['users', 'orders', 'messages', 'records']
};

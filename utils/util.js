// utils/util.js - 工具函数

/**
 * 格式化日期
 */
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * 格式化时间
 */
const formatTime = (date) => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * 格式化完整日期时间
 */
const formatDateTime = (date) => {
  return `${formatDate(date)} ${formatTime(date)}`;
};

/**
 * 相对时间显示
 */
const formatRelativeTime = (date) => {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  const minutes = Math.round(diff / 60000);

  if (minutes <= 0) {
    return '现在';
  } else if (minutes < 60) {
    return `${minutes}分钟后`;
  } else if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    return `${hours}小时后`;
  } else {
    return formatDateTime(date);
  }
};

/**
 * 判断是否是恶劣天气
 * @param {object} weather - 天气信息 {type, temperature}
 */
const isBadWeather = (weather) => {
  if (!weather) return false;

  const badTypes = ['雨', '雪', '暴雨', '大雨', '中雨', '雷阵雨', '暴雪', '大雪'];
  const temp = weather.temperature;

  // 天气类型恶劣
  if (badTypes.some(t => weather.type && weather.type.includes(t))) {
    return true;
  }

  // 温度过高或过低
  if (temp >= 35 || temp <= 5) {
    return true;
  }

  return false;
};

/**
 * 计算积分
 * @param {boolean} isBad - 是否恶劣天气
 */
const calculatePoints = (isBad) => {
  return isBad ? 2 : 1;
};

/**
 * 获取订单状态文本
 */
const getOrderStatusText = (status) => {
  const statusMap = {
    'pending': '等待接单',
    'accepted': '已接单',
    'ongoing': '进行中',
    'completed': '已完成',
    'cancelled': '已取消',
    'expired': '已过期'
  };
  return statusMap[status] || status;
};

/**
 * 获取订单状态标签样式
 */
const getOrderStatusClass = (status) => {
  const classMap = {
    'pending': 'tag-warning',
    'accepted': 'tag-info',
    'ongoing': 'tag-info',
    'completed': 'tag-success',
    'cancelled': 'tag-danger',
    'expired': 'tag-danger'
  };
  return classMap[status] || '';
};

/**
 * 计算两点距离 (米)
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const radLat1 = lat1 * Math.PI / 180.0;
  const radLat2 = lat2 * Math.PI / 180.0;
  const a = radLat1 - radLat2;
  const b = (lng1 - lng2) * Math.PI / 180.0;
  let s = 2 * Math.asin(Math.sqrt(
    Math.pow(Math.sin(a / 2), 2) +
    Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(b / 2), 2)
  ));
  s = s * 6378137; // 地球半径
  return Math.round(s);
};

/**
 * 获取当前月份字符串
 */
const getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  return `${year}-${month}`;
};

module.exports = {
  formatDate,
  formatTime,
  formatDateTime,
  formatRelativeTime,
  isBadWeather,
  calculatePoints,
  getOrderStatusText,
  getOrderStatusClass,
  calculateDistance,
  getCurrentMonth
};

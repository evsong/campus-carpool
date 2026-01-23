// utils/weather.js - 和风天气API服务

const QWEATHER_KEY = 'ee49647327d8437099e527acd3d19fa8';
const QWEATHER_BASE_URL = 'https://devapi.qweather.com/v7';

/**
 * 获取实时天气
 * @param {string} location - 城市ID或经纬度(lng,lat)
 */
const getWeatherNow = (location) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${QWEATHER_BASE_URL}/weather/now`,
      data: {
        key: QWEATHER_KEY,
        location: location
      },
      success: (res) => {
        if (res.data && res.data.code === '200') {
          resolve(res.data.now);
        } else {
          reject(new Error(res.data?.code || 'API Error'));
        }
      },
      fail: reject
    });
  });
};

/**
 * 获取空气质量
 * @param {string} location - 城市ID或经纬度(lng,lat)
 */
const getAirQuality = (location) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${QWEATHER_BASE_URL}/air/now`,
      data: {
        key: QWEATHER_KEY,
        location: location
      },
      success: (res) => {
        if (res.data && res.data.code === '200') {
          resolve(res.data.now);
        } else {
          reject(new Error(res.data?.code || 'API Error'));
        }
      },
      fail: reject
    });
  });
};

/**
 * 根据城市名搜索城市ID
 * @param {string} cityName - 城市名
 */
const searchCity = (cityName) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: 'https://geoapi.qweather.com/v2/city/lookup',
      data: {
        key: QWEATHER_KEY,
        location: cityName
      },
      success: (res) => {
        if (res.data && res.data.code === '200' && res.data.location) {
          resolve(res.data.location[0]);
        } else {
          reject(new Error(res.data?.code || 'City not found'));
        }
      },
      fail: reject
    });
  });
};

/**
 * 获取天气图标
 * @param {string} icon - 和风天气图标代码
 */
const getWeatherIcon = (icon) => {
  const iconMap = {
    '100': '☀️', '101': '🌤️', '102': '⛅', '103': '🌥️', '104': '☁️',
    '150': '🌙', '151': '🌙', '152': '🌙', '153': '🌙',
    '300': '��️', '301': '🌧️', '302': '⛈️', '303': '⛈️', '304': '⛈️',
    '305': '🌧️', '306': '🌧️', '307': '🌧️', '308': '🌧️', '309': '🌧️',
    '310': '🌧️', '311': '🌧️', '312': '🌧️', '313': '🌧️', '314': '🌧️',
    '315': '🌧️', '316': '🌧️', '317': '🌧️', '318': '🌧️',
    '399': '🌧️',
    '400': '❄️', '401': '❄️', '402': '❄️', '403': '❄️', '404': '🌨️',
    '405': '🌨️', '406': '🌨️', '407': '🌨️', '408': '❄️', '409': '❄️',
    '410': '❄️', '499': '❄️',
    '500': '🌫️', '501': '🌫️', '502': '🌫️', '503': '🌫️', '504': '🌫️',
    '507': '🌫️', '508': '🌫️', '509': '🌫️', '510': '🌫️', '511': '🌫️',
    '512': '🌫️', '513': '🌫️', '514': '🌫️', '515': '🌫️',
    '900': '🔥', '901': '❄️', '999': '❓'
  };
  return iconMap[icon] || '🌤️';
};

/**
 * 获取空气质量等级文字
 * @param {string} category - 空气质量类别
 */
const getAirQualityText = (category) => {
  return category || '优';
};

/**
 * 获取风力等级文字
 * @param {string} windScale - 风力等级
 */
const getWindText = (windScale) => {
  return `${windScale}级`;
};

module.exports = {
  getWeatherNow,
  getAirQuality,
  searchCity,
  getWeatherIcon,
  getAirQualityText,
  getWindText,
  QWEATHER_KEY
};

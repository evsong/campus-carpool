// cloudfunctions/getWeather/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 天气API配置
const WEATHER_API_KEY = 'your-weather-api-key'; // 替换为实际的API Key

exports.main = async (event, context) => {
  try {
    // 这里应该调用实际的天气API
    // 例如和风天气、心知天气等
    // 以下是模拟数据

    const weather = await fetchWeather();

    return {
      success: true,
      weather
    };
  } catch (error) {
    console.error('获取天气失败', error);
    // 返回默认天气
    return {
      success: true,
      weather: {
        type: '晴',
        temperature: 25,
        isBadWeather: false
      }
    };
  }
};

async function fetchWeather() {
  // 实际项目中，这里应该调用天气API
  // 示例：调用和风天气API
  /*
  const https = require('https');
  const url = `https://devapi.qweather.com/v7/weather/now?location=xxx&key=${WEATHER_API_KEY}`;

  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        const result = JSON.parse(data);
        resolve({
          type: result.now.text,
          temperature: parseInt(result.now.temp),
          isBadWeather: checkBadWeather(result.now)
        });
      });
    }).on('error', reject);
  });
  */

  // 模拟天气数据
  const weatherTypes = ['晴', '多云', '阴', '小雨', '中雨', '大雨'];
  const randomType = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
  const randomTemp = Math.floor(Math.random() * 20) + 15; // 15-35度

  const isBadWeather = checkBadWeather({ type: randomType, temperature: randomTemp });

  return {
    type: randomType,
    temperature: randomTemp,
    isBadWeather
  };
}

function checkBadWeather(weather) {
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

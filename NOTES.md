# 校园拼车助手 - 开发笔记

## 项目概述

微信小程序，用于校园内教师拼车搭车。没有私家车的老师可以发起用车请求，有车的老师可以接单接送，实现校园内拼车功能。

---

## 已完成功能

### 1. 基础架构
- 设计系统（Design System）：CSS 变量、配色方案、字体规范
- 页面结构：首页、发起请求、订单详情、消息、个人中心、注册
- 本地存储模拟注册（绕过云开发）

### 2. 天气卡片组件
- 位置：`components/weather-card/`
- 功能：显示温度、天气类型、风力、湿度、空气质量
- 特性：
  - 好天气/恶劣天气两种状态
  - 恶劣天气显示"积分翻倍"徽章
  - 渐变背景 + 装饰性圆圈 + 波浪动画
  - 玻璃拟态效果

### 3. 和风天气 API 集成
- 工具类：`utils/weather.js`
- API Key：`ee49647327d8437099e527acd3d19fa8`
- 功能：实时天气、空气质量、城市搜索

---

## 配置要求

### 服务器域名白名单

在微信公众平台后台配置：

```
开发 → 开发管理 → 开发设置 → 服务器域名
```

添加 request 合法域名：
- `https://devapi.qweather.com`
- `https://geoapi.qweather.com`

**开发阶段替代方案：** 在微信开发者工具中勾选「不校验合法域名」

---

## 待办事项

### 高优先级
- [ ] 根据用户位置自动获取天气（需要 wx.getLocation 授权）
- [ ] 云开发环境配置（订单、用户数据持久化）
- [ ] 消息通知功能

### 中优先级
- [ ] 订单状态实时更新
- [ ] 积分系统完善
- [ ] 历史订单查看

### 低优先级
- [ ] 地图选点功能
- [ ] 评价系统
- [ ] 数据统计

---

## 遇到的问题及解决方案

### 1. 天气卡片样式问题

**问题：** 初版天气卡片过于简单，用户反馈"太丑了"

**解决：**
- 添加波浪装饰动画
- 添加温度趋势指示器
- 添加详细信息区域（风力、湿度、空气质量）
- 增加多种 CSS 动画效果

### 2. 间距问题

**问题：** 天气卡片与顶部导航栏、底部按钮间距过小

**解决：**
- 顶部 margin：`var(--spacing-lg)` (32rpx)
- 底部 margin：`var(--spacing-xl)` (48rpx)
- 圆角：`var(--radius-xl)` (32rpx)

### 3. 天气数据为模拟数据

**问题：** 原代码调用云函数获取天气，但云开发未启用

**解决：**
- 集成和风天气 API（QWeather）
- 创建 `utils/weather.js` 工具类
- 直接通过 `wx.request` 调用 API

---

## 文件结构

```
campus-carpool/
├── app.js                    # 应用入口
├── app.json                  # 应用配置
├── app.wxss                  # 全局样式 + 设计系统
├── components/
│   └── weather-card/         # 天气卡片组件
│       ├── weather-card.js
│       ├── weather-card.json
│       ├── weather-card.wxml
│       └── weather-card.wxss
├── pages/
│   ├── index/                # 首页
│   ├── request/              # 发起用车请求
│   ├── order/                # 订单详情
│   ├── messages/             # 消息中心
│   ├── profile/              # 个人中心
│   └── register/             # 注册页面
├── utils/
│   ├── util.js               # 通用工具函数
│   └── weather.js            # 和风天气 API 服务
└── NOTES.md                  # 本文件
```

---

## 设计规范

### 配色方案
- 主色：`#2E8B57` (Sea Green)
- 辅助色：`#87CEEB` (Sky Blue)
- 强调色：`#FFD700` (Gold)

### 间距系统 (8px grid)
- xs: 8rpx
- sm: 16rpx
- md: 24rpx
- lg: 32rpx
- xl: 48rpx
- 2xl: 64rpx

### 圆角
- sm: 8rpx
- md: 16rpx
- lg: 24rpx
- xl: 32rpx
- full: 9999rpx

---

## Git 提交历史（近期）

1. `Enhance weather card with more visual elements`
2. `Fix weather card spacing and rounded corners`
3. `Add top margin to weather card`
4. `Integrate QWeather API for real weather data`

---

## 注意事项

1. **API Key 安全**：当前 API Key 硬编码在前端，生产环境建议通过云函数中转
2. **默认城市**：当前默认北京（101010100），可通过定位 API 获取用户位置
3. **请求频率**：和风天气免费版每天 1000 次调用限制

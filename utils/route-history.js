// utils/route-history.js
// 常用路线工具模块

function saveRoute(start, end) {
  var routes = wx.getStorageSync('recentRoutes') || [];
  var existIdx = routes.findIndex(function (r) {
    return r.startId === start.id && r.endId === end.id;
  });

  if (existIdx >= 0) {
    routes[existIdx].count += 1;
    routes[existIdx].lastUsed = new Date().toISOString();
  } else {
    routes.push({
      startId: start.id,
      startName: start.name,
      endId: end.id,
      endName: end.name,
      count: 1,
      lastUsed: new Date().toISOString()
    });
  }

  routes.sort(function (a, b) {
    return new Date(b.lastUsed) - new Date(a.lastUsed);
  });
  routes = routes.slice(0, 5);
  wx.setStorageSync('recentRoutes', routes);
}

function getRecentRoutes() {
  return wx.getStorageSync('recentRoutes') || [];
}

module.exports = {
  saveRoute: saveRoute,
  getRecentRoutes: getRecentRoutes
};

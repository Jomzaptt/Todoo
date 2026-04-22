// 禁用 React Native 的某些原生模块
if (typeof document !== 'undefined') {
  // 标记为桌面环境
  window.isElectron = true;
}

// 导入应用
const { registerRootComponent } = require('expo');
const App = require('./App').default;

// 注册应用
registerRootComponent(App);
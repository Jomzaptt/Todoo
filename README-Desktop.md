# Todoo 桌面版

## 开发环境要求

- Node.js 18.0.0 或更高版本
- npm 9.0.0 或更高版本

## 快速开始

### 安装依赖
```bash
npm install --legacy-peer-deps
```

### 开发模式运行
```bash
# 启动Web服务器和Electron应用
npm run electron:dev

# 或者分步运行
# 1. 启动Web服务器（另一个终端）
npm run web

# 2. 在Web服务器启动后运行Electron
npm run electron:dev
```

### 构建打包
```bash
# 构建Web版本
npm run electron:build-web

# 打包Electron应用
npm run electron:pack

# 生成MSI安装包
npm run electron:msi

# 或使用批处理脚本
build-electron.bat
```

## 项目结构

```
Todoo/
├── electron/                 # Electron相关文件
│   ├── main.js             # Electron主进程
│   └── preload.js          # 预加载脚本
├── src/
│   ├── components/          # UI组件
│   │   ├── DateTimePicker.web.tsx  # Web/Electron日期选择器
│   │   ├── Slider.web.tsx          # Web/Electron滑块
│   │   └── ...                    
│   ├── utils/              # 工具函数
│   │   ├── platform.ts     # 平台检测
│   │   └── alert.ts        # 统一警告对话框
│   └── ...                 
├── electron-builder.json   # Electron构建配置
├── webpack.config.js       # Webpack配置
└── electron.js             # Electron入口文件
```

## 平台适配

 Todoo桌面版支持以下平台：

- **Windows**: 通过Electron构建，生成MSI安装包
- **Linux**: 通过Electron构建，生成AppImage
- **macOS**: 通过Electron构建，生成dmg

### 主要适配内容

1. **组件替换**
   - `@react-native-community/datetimepicker` → `react-datepicker` 或 HTML5日期选择器
   - `@react-native-community/slider` → `rc-slider`

2. **布局优化**
   - 桌面端最大宽度限制
   - 自定义模态框实现
   - 文件菜单和快捷键支持

3. **数据存储**
   - 沿用Web的localStorage方案
   - Electron主进程提供额外API（文件导入/导出）

## 功能特性

### 桌面特有功能

1. **文件菜单**
   - 新建任务 (Ctrl+N)
   - 导入数据 (Ctrl+I)
   - 导出数据 (Ctrl+E)
   - 退出

2. **窗口控制**
   - 最小化、最大化、关闭
   - 全屏切换

3. **数据管理**
   - 导出数据为JSON文件
   - 从备份文件导入数据

## 构建产物

- `dist/` - Web构建输出
- `dist-electron/` - Electron应用输出
- `dist-electron/win-uninstaller/` - Windows卸载程序
- `dist-electron/win-*/` - MSI安装包

## 故障排除

### 常见问题

1. **构建失败**
   - 清除缓存：`rm -rf node_modules/.cache`
   - 重新安装依赖：`npm install --legacy-peer-deps`

2. **Electron无法启动**
   - 确保Web服务器已启动（http://localhost:8080）
   - 检查端口8080是否被占用

3. **组件不显示**
   - 检查控制台是否有错误信息
   - 确认组件导入路径正确

## 更新日志

### v1.0.0 (桌面版)
- 支持Windows桌面应用
- 添加文件导入/导出功能
- 优化桌面布局
- 实现快捷键支持
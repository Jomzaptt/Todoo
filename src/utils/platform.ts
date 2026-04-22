import { Platform } from 'react-native';

/**
 * 检测是否在Electron环境中运行
 */
export const isElectron = (): boolean => {
  return typeof window !== 'undefined' &&
         window.process &&
         window.process.versions &&
         window.process.versions.electron;
};

/**
 * 检测是否在桌面环境中运行（Electron）
 */
export const isDesktop = (): boolean => {
  return Platform.OS === 'web' && isElectron();
};

/**
 * 检测是否在Web环境中运行（非Electron）
 */
export const isWeb = (): boolean => {
  return Platform.OS === 'web' && !isElectron();
};

/**
 * 获取当前平台类型
 */
export const getPlatform = (): string => {
  if (isElectron()) return 'electron';
  if (Platform.OS === 'web') return 'web';
  return Platform.OS;
};

/**
 * 安全区域组件包装器
 * 在桌面和Web环境中使用普通View，在移动端使用SafeAreaView
 */
export const SafeAreaWrapper = ({ children, style }: { children: React.ReactNode; style?: any }) => {
  if (isDesktop() || isWeb()) {
    const { View } = require('react-native');
    return React.createElement(View, { style }, children);
  } else {
    const { SafeAreaView } = require('react-native-safe-area-context');
    return React.createElement(SafeAreaView, { style }, children);
  }
};
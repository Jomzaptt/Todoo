import { Platform, Alert } from "react-native";
import { isDesktop } from "./platform";

interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertOptions {
  title?: string;
  message: string;
  buttons?: AlertButton[];
  cancelable?: boolean;
}

/**
 * 统一的警告对话框处理函数
 * 在移动端使用 React Native Alert，在桌面和 Web 环境使用浏览器原生对话框
 */
export const showAlert = (
  title: string,
  message: string,
  buttons?: AlertButton[]
): void => {
  if (isDesktop() || Platform.OS === 'web') {
    // 桌面和 Web 环境处理
    if (buttons && buttons.length >= 2) {
      // 有确认和取消按钮的情况
      const cancelButton = buttons.find(b => b.style === 'cancel' || b.text.includes('取消'));
      const confirmButton = buttons.find(b => b.style === 'default' || b.style === 'destructive' || !b.style);

      const result = window.confirm(`${title}\n\n${message}`);

      if (!result && cancelButton?.onPress) {
        // 用户点击了取消
        cancelButton.onPress();
      } else if (result && confirmButton?.onPress) {
        // 用户点击了确认
        confirmButton.onPress();
      }
    } else {
      // 只有确认按钮或没有按钮的情况
      window.alert(`${title}\n\n${message}`);
    }
  } else {
    // 移动端使用 React Native Alert
    Alert.alert(title, message, buttons);
  }
};

/**
 * 确认对话框
 */
export const showConfirm = (
  title: string,
  message: string,
  onConfirm?: () => void,
  onCancel?: () => void
): void => {
  if (isDesktop() || Platform.OS === 'web') {
    // 桌面和 Web 环境使用确认对话框
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  } else {
    // 移动端使用 Alert
    Alert.alert(
      title,
      message,
      [
        {
          text: '取消',
          style: 'cancel',
          onPress: onCancel,
        },
        {
          text: '确定',
          style: 'default',
          onPress: onConfirm,
        },
      ]
    );
  }
};

/**
 * 提示对话框（只有确定按钮）
 */
export const showInfo = (
  title: string,
  message: string
): void => {
  if (isDesktop() || Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message, [{ text: '确定', style: 'default' }]);
  }
};

/**
 * 警告对话框
 */
export const showWarning = (
  title: string,
  message: string,
  onConfirm?: () => void
): void => {
  showConfirm(title, message, onConfirm);
};
import React, { useState, useCallback } from 'react';
import { View, Text, Platform, StyleSheet, GestureResponderEvent } from 'react-native';
import { colors } from '../theme';

interface SliderProps {
  value: number;
  minimumValue: number;
  maximumValue: number;
  step: number;
  minimumTrackTintColor: string;
  maximumTrackTintColor: string;
  thumbTintColor: string;
  onValueChange?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  style?: any;
  disabled?: boolean;
}

// HTML5 Range Input 滑块组件
const HTML5RangeInput = ({
  value,
  minimumValue = 0,
  maximumValue = 100,
  step = 1,
  minimumTrackTintColor = colors.primary,
  maximumTrackTintColor = colors.border,
  thumbTintColor = colors.primary,
  onValueChange,
  onSlidingComplete,
  disabled = false
}: SliderProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onValueChange?.(val);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    onSlidingComplete?.(val);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLInputElement>) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    onSlidingComplete?.(val);
  };

  return (
    <input
      type="range"
      min={minimumValue}
      max={maximumValue}
      step={step}
      value={value}
      onChange={handleChange}
      onMouseUp={handleMouseUp}
      onTouchEnd={handleTouchEnd}
      disabled={disabled}
      style={{
        width: '100%',
        height: '40px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        WebkitAppearance: 'none',
        appearance: 'none',
        background: 'transparent'
      }}
    />
  );
};

export default function Slider(props: SliderProps) {
  const {
    value,
    minimumValue = 0,
    maximumValue = 100,
    step = 1,
    minimumTrackTintColor = colors.primary,
    maximumTrackTintColor = colors.border,
    thumbTintColor = colors.primary,
    onValueChange,
    onSlidingComplete,
    style,
    disabled = false,
  } = props;

  // 在 Web/Electron 环境中使用 HTML5 Range Input
  if (Platform.OS === 'web' || typeof window !== 'undefined') {
    return (
      <View style={[styles.container, style]}>
        {/* 进度文本显示 */}
        <View style={styles.valueContainer}>
          <Text style={[styles.valueText, disabled && { color: colors.subText }]}>
            {value}%
          </Text>
        </View>

        {/* HTML5 Range Input */}
        <HTML5RangeInput {...props} />
      </View>
    );
  }

  // 保持原有实现用于移动端
  const RNSlider = require('@react-native-community/slider').default;
  return (
    <RNSlider
      style={[style, styles.nativeSlider]}
      value={value}
      minimumValue={minimumValue}
      maximumValue={maximumValue}
      step={step}
      minimumTrackTintColor={minimumTrackTintColor}
      maximumTrackTintColor={maximumTrackTintColor}
      thumbTintColor={thumbTintColor}
      onValueChange={onValueChange}
      onSlidingComplete={onSlidingComplete}
      disabled={disabled}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 10,
  },
  valueContainer: {
    alignItems: 'flex-end',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  valueText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  nativeSlider: {
    width: '100%',
    height: 40,
  },
});
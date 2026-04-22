import React, { useState } from 'react';
import { View, Modal, Pressable, Text, Platform, StyleSheet } from 'react-native';
import { colors } from '../theme';

interface DateTimePickerProps {
  value: Date;
  mode: 'date' | 'time' | 'datetime';
  display?: 'default' | 'spinner' | 'calendar' | 'clock';
  onChange: (event: any, selectedDate?: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  style?: any;
}

// HTML5 日期选择器组件
const HTML5DateInput = ({
  value,
  mode,
  onChange,
  minimumDate,
  maximumDate
}: {
  value: Date;
  mode: 'date' | 'time' | 'datetime';
  onChange: (event: any, date?: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dateValue = e.target.value ? new Date(e.target.value) : null;
    onChange({ type: 'set' }, dateValue || undefined);
  };

  const formatValue = (date: Date, mode: string): string => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());

    if (mode === 'date') {
      return `${year}-${month}-${day}`;
    } else if (mode === 'time') {
      return `${hours}:${minutes}`;
    } else {
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
  };

  const minValue = minimumDate ? formatValue(minimumDate, mode) : undefined;
  const maxValue = maximumDate ? formatValue(maximumDate, mode) : undefined;

  let inputType: string;
  if (mode === 'date') inputType = 'date';
  else if (mode === 'time') inputType = 'time';
  else inputType = 'datetime-local';

  return (
    <input
      type={inputType}
      value={formatValue(value, mode)}
      min={minValue}
      max={maxValue}
      onChange={handleChange}
      style={{
        padding: '12px 16px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: colors.border,
        borderRadius: '8px',
        backgroundColor: '#F8FAFD',
        color: colors.text,
        fontSize: '14px',
        width: '100%',
        boxSizing: 'border-box',
        cursor: 'pointer',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    />
  );
};

export default function DateTimePicker({
  value,
  mode = 'date',
  display = 'calendar',
  onChange,
  minimumDate,
  maximumDate,
  style,
  ...props
}: DateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleChange = (date: Date) => {
    onChange({ type: 'set' }, date);
    setIsOpen(false);
  };

  const handleCancel = () => {
    onChange({ type: 'dismissed' }, undefined);
    setIsOpen(false);
  };

  // 在 Web/Electron 环境中使用 HTML5 日期选择器
  if (Platform.OS === 'web' || typeof window !== 'undefined') {
    return (
      <View style={[styles.container, style]}>
        <HTML5DateInput
          value={value}
          mode={mode}
          onChange={onChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      </View>
    );
  }

  // 保持原有实现用于移动端
  const RNDateTimePicker = require('@react-native-community/datetimepicker').default;
  return <RNDateTimePicker
    value={value}
    mode={mode}
    display={display}
    onChange={onChange}
    style={style}
    {...props}
  />;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    minWidth: 300,
    maxWidth: '90%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  cancelButton: {
    marginTop: 16,
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 6,
  },
  cancelButtonText: {
    color: colors.subText,
    fontSize: 14,
  },
});
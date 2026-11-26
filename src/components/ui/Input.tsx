import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { useTheme } from '@/theme';

type Props = TextInputProps & {
  onClear?: () => void;
};

export function Input({ value, onChangeText, onClear, style, ...rest }: Props) {
  const { colors, spacing } = useTheme();
  const [focused, setFocused] = useState(false);

  const containerStyle = useMemo(
    () => ({
      backgroundColor: colors.systemGray6,
      borderRadius: 10,
      minHeight: spacing.rowHeight,
      borderWidth: focused ? 1 : 0,
      borderColor: colors.systemBlue,
    }),
    [colors, spacing, focused],
  );

  const showClear = Boolean(value && value.length > 0);

  return (
    <View style={[styles.row, containerStyle]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.tertiaryLabel}
        style={[styles.input, { color: colors.label }, style]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
      />
      {showClear ? (
        <Pressable
          hitSlop={8}
          onPress={() => {
            onChangeText?.('');
            onClear?.();
          }}
          style={styles.clear}
        >
          <Ionicons name="close-circle" size={20} color={colors.systemGray2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 17,
    paddingVertical: 10,
  },
  clear: {
    marginLeft: 8,
  },
});

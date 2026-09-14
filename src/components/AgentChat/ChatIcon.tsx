import React from 'react';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import { colors } from '../../theme';

export function ChatIcon({
  size = 24,
  color = colors.accentFg,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <MessageCircle
      size={size}
      color={color}
      strokeWidth={2.25}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}

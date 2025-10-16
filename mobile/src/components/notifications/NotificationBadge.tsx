import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useNotificationHandler } from "../../hooks/useNotificationHandler";

interface NotificationBadgeProps {
  size?: "small" | "medium" | "large";
  color?: string;
  textColor?: string;
  maxCount?: number;
  showZero?: boolean;
  style?: any;
}

const NotificationBadge: React.FC<NotificationBadgeProps> = ({
  size = "medium",
  color = "#FF3B30",
  textColor = "white",
  maxCount = 99,
  showZero = false,
  style,
}) => {
  const { unreadCount } = useNotificationHandler();

  if (unreadCount === 0 && !showZero) {
    return null;
  }

  const displayCount =
    unreadCount > maxCount ? `${maxCount}+` : unreadCount.toString();
  const badgeSize = getBadgeSize(size);
  const fontSize = getFontSize(size);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: color,
          minWidth: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          {
            color: textColor,
            fontSize,
          },
        ]}
        numberOfLines={1}
      >
        {displayCount}
      </Text>
    </View>
  );
};

const getBadgeSize = (size: "small" | "medium" | "large"): number => {
  switch (size) {
    case "small":
      return 16;
    case "medium":
      return 20;
    case "large":
      return 24;
    default:
      return 20;
  }
};

const getFontSize = (size: "small" | "medium" | "large"): number => {
  switch (size) {
    case "small":
      return 10;
    case "medium":
      return 12;
    case "large":
      return 14;
    default:
      return 12;
  }
};

const styles = StyleSheet.create({
  badge: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    fontWeight: "600",
    textAlign: "center",
  },
});

export default NotificationBadge;

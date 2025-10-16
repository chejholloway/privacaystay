import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { useNotificationHandler } from "../../hooks/useNotificationHandler";
import { NotificationData } from "../../services/notificationHandler";

const { width: screenWidth } = Dimensions.get("window");

interface ForegroundNotificationProps {
  autoHideDuration?: number;
  onPress?: (notification: NotificationData) => void;
  onDismiss?: (notification: NotificationData) => void;
}

const ForegroundNotification: React.FC<ForegroundNotificationProps> = ({
  autoHideDuration = 4000,
  onPress,
  onDismiss,
}) => {
  const [currentNotification, setCurrentNotification] =
    useState<NotificationData | null>(null);
  const [translateY] = useState(new Animated.Value(-100));
  const [translateX] = useState(new Animated.Value(0));
  const [opacity] = useState(new Animated.Value(0));

  useEffect(() => {
    // Listen for new notifications
    const { addEventListener } = require("../../services/notificationHandler");

    const unsubscribe = addEventListener(
      "received",
      (notification: NotificationData) => {
        showNotification(notification);
      }
    );

    return unsubscribe;
  }, []);

  const showNotification = (notification: NotificationData) => {
    setCurrentNotification(notification);

    // Animate in
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto hide after duration
    setTimeout(() => {
      hideNotification();
    }, autoHideDuration);
  };

  const hideNotification = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentNotification(null);
      translateX.setValue(0); // Reset swipe position
    });
  };

  const handlePress = () => {
    if (currentNotification) {
      onPress?.(currentNotification);
      hideNotification();
    }
  };

  const handleDismiss = () => {
    if (currentNotification) {
      onDismiss?.(currentNotification);
      hideNotification();
    }
  };

  const handleGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const handleGestureStateChange = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX, velocityX } = event.nativeEvent;

      // If swiped far enough or fast enough, dismiss
      if (
        Math.abs(translationX) > screenWidth * 0.3 ||
        Math.abs(velocityX) > 1000
      ) {
        // Animate out in the direction of the swipe
        Animated.parallel([
          Animated.timing(translateX, {
            toValue: translationX > 0 ? screenWidth : -screenWidth,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => {
          handleDismiss();
        });
      } else {
        // Snap back to center
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  const getNotificationIcon = (type: NotificationData["type"]) => {
    switch (type) {
      case "booking":
        return "📅";
      case "message":
        return "💬";
      case "payment":
        return "💳";
      default:
        return "🔔";
    }
  };

  if (!currentNotification) {
    return null;
  }

  return (
    <PanGestureHandler
      onGestureEvent={handleGestureEvent}
      onHandlerStateChange={handleGestureStateChange}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY }, { translateX }],
            opacity,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.notification}
          onPress={handlePress}
          activeOpacity={0.9}
        >
          <View style={styles.content}>
            <Text style={styles.icon}>
              {getNotificationIcon(currentNotification.type)}
            </Text>
            <View style={styles.textContent}>
              <Text style={styles.title} numberOfLines={1}>
                {currentNotification.title}
              </Text>
              <Text style={styles.body} numberOfLines={2}>
                {currentNotification.body}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={handleDismiss}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.dismissText}>×</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </Animated.View>
    </PanGestureHandler>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50, // Below status bar
    left: 16,
    right: 16,
    zIndex: 1000,
  },
  notification: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    fontSize: 24,
    marginRight: 12,
  },
  textContent: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  body: {
    fontSize: 14,
    color: "#666",
    lineHeight: 18,
  },
  dismissButton: {
    marginLeft: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  dismissText: {
    fontSize: 18,
    color: "#666",
    fontWeight: "300",
  },
});

export default ForegroundNotification;

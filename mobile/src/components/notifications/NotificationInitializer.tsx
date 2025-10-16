import React, { useEffect } from "react";
import { useNotifications } from "../../hooks/useNotifications";
import { useAppSelector } from "../../store/hooks";

interface NotificationInitializerProps {
  children: React.ReactNode;
}

/**
 * Component that initializes notifications when the app starts
 * and the user is authenticated
 */
const NotificationInitializer: React.FC<NotificationInitializerProps> = ({
  children,
}) => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { requestPermissions } = useNotifications();

  useEffect(() => {
    // Only initialize notifications if user is authenticated
    if (isAuthenticated) {
      initializeNotifications();
    }
  }, [isAuthenticated]);

  const initializeNotifications = async () => {
    try {
      // Request permissions silently (won't show prompt if already granted/denied)
      await requestPermissions();
    } catch (error) {
      console.error("Failed to initialize notifications:", error);
    }
  };

  return <>{children}</>;
};

export default NotificationInitializer;

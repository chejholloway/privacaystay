import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import {
  HostDashboardMetrics,
  RecentActivity,
  PendingAction,
} from "../../types/host";

export const HostDashboardScreen: React.FC = () => {
  const navigation = useNavigation();
  const [metrics, setMetrics] = useState<HostDashboardMetrics | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = async () => {
    try {
      const [metricsData, activityData, actionsData] = await Promise.all([
        hostService.getDashboardMetrics(),
        hostService.getRecentActivity(5),
        hostService.getPendingActions(),
      ]);

      setMetrics(metricsData);
      setRecentActivity(activityData);
      setPendingActions(actionsData);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Host Dashboard</Text>
        <Text style={styles.headerSubtitle}>Welcome back!</Text>
      </View>

      {/* Key Metrics */}
      {metrics && (
        <View style={styles.metricsContainer}>
          <View style={styles.metricsRow}>
            <MetricCard
              title="Total Revenue"
              value={formatCurrency(metrics.totalRevenue)}
              subtitle={`${formatCurrency(metrics.monthlyRevenue)} this month`}
              color="#4CAF50"
            />
            <MetricCard
              title="Total Bookings"
              value={metrics.totalBookings.toString()}
              subtitle={`${metrics.upcomingBookings} upcoming`}
              color="#2196F3"
            />
          </View>
          <View style={styles.metricsRow}>
            <MetricCard
              title="Active Listings"
              value={metrics.activeListings.toString()}
              subtitle="properties"
              color="#FF9800"
            />
            <MetricCard
              title="Avg Rating"
              value={metrics.averageRating.toFixed(1)}
              subtitle={`${metrics.responseRate}% response rate`}
              color="#9C27B0"
            />
          </View>
          <View style={styles.occupancyCard}>
            <Text style={styles.occupancyLabel}>Occupancy Rate</Text>
            <Text style={styles.occupancyValue}>
              {metrics.occupancyRate.toFixed(0)}%
            </Text>
            <View style={styles.occupancyBar}>
              <View
                style={[
                  styles.occupancyFill,
                  { width: `${metrics.occupancyRate}%` },
                ]}
              />
            </View>
          </View>
        </View>
      )}

      {/* Pending Actions */}
      {pendingActions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pending Actions</Text>
          {pendingActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={styles.actionCard}
              onPress={() => {
                // Navigate based on action type
                if (action.type === "booking_request") {
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  (navigation as any).navigate("BookingRequests");
                }
              }}
            >
              <View style={styles.actionHeader}>
                <View
                  style={[
                    styles.priorityBadge,
                    {
                      backgroundColor:
                        action.priority === "high"
                          ? "#FF5252"
                          : action.priority === "medium"
                            ? "#FFA726"
                            : "#66BB6A",
                    },
                  ]}
                >
                  <Text style={styles.priorityText}>
                    {action.priority.toUpperCase()}
                  </Text>
                </View>
                {action.dueDate && (
                  <Text style={styles.dueDate}>
                    Due: {formatDate(action.dueDate)}
                  </Text>
                )}
              </View>
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionDescription}>{action.description}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          <QuickActionButton
            icon="📋"
            title="Booking Requests"
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onPress={() => (navigation as any).navigate("BookingRequests")}
          />
          <QuickActionButton
            icon="🏠"
            title="My Properties"
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onPress={() => (navigation as any).navigate("HostProperties")}
          />
          <QuickActionButton
            icon="📅"
            title="Calendar"
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onPress={() => (navigation as any).navigate("HostCalendar")}
          />
          <QuickActionButton
            icon="💬"
            title="Messages"
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onPress={() => (navigation as any).navigate("Messages")}
          />
        </View>
      </View>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {recentActivity.map((activity) => (
            <View key={activity.id} style={styles.activityCard}>
              <View style={styles.activityIcon}>
                <Text style={styles.activityIconText}>
                  {getActivityIcon(activity.type)}
                </Text>
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityDescription}>
                  {activity.description}
                </Text>
                <Text style={styles.activityTime}>
                  {formatDate(activity.timestamp)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const MetricCard: React.FC<{
  title: string;
  value: string;
  subtitle: string;
  color: string;
}> = ({ title, value, subtitle, color }) => (
  <View style={styles.metricCard}>
    <Text style={styles.metricTitle}>{title}</Text>
    <Text style={[styles.metricValue, { color }]}>{value}</Text>
    <Text style={styles.metricSubtitle}>{subtitle}</Text>
  </View>
);

const QuickActionButton: React.FC<{
  icon: string;
  title: string;
  onPress: () => void;
}> = ({ icon, title, onPress }) => (
  <TouchableOpacity style={styles.quickActionButton} onPress={onPress}>
    <Text style={styles.quickActionIcon}>{icon}</Text>
    <Text style={styles.quickActionTitle}>{title}</Text>
  </TouchableOpacity>
);

const getActivityIcon = (type: string): string => {
  switch (type) {
    case "booking":
      return "📅";
    case "review":
      return "⭐";
    case "message":
      return "💬";
    case "payment":
      return "💰";
    case "cancellation":
      return "❌";
    default:
      return "📌";
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    backgroundColor: "#007AFF",
    padding: 20,
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#FFFFFF",
    opacity: 0.9,
    marginTop: 4,
  },
  metricsContainer: {
    padding: 16,
  },
  metricsRow: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  metricTitle: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  metricSubtitle: {
    fontSize: 11,
    color: "#999",
  },
  occupancyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  occupancyLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  occupancyValue: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#007AFF",
    marginBottom: 12,
  },
  occupancyBar: {
    height: 8,
    backgroundColor: "#E0E0E0",
    borderRadius: 4,
    overflow: "hidden",
  },
  occupancyFill: {
    height: "100%",
    backgroundColor: "#007AFF",
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  actionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  dueDate: {
    fontSize: 12,
    color: "#666",
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#333",
  },
  actionDescription: {
    fontSize: 14,
    color: "#666",
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  quickActionButton: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quickActionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
  },
  activityCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0F0F0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  activityIconText: {
    fontSize: 20,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
    color: "#333",
  },
  activityDescription: {
    fontSize: 13,
    color: "#666",
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 11,
    color: "#999",
  },
});

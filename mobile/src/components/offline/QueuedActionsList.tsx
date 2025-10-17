import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";
import { selectQueuedActions } from "../../store/slices/offlineSlice";
import { useOfflineActions } from "../../hooks/useOfflineActions";
import { QueuedAction } from "../../store/slices/offlineSlice";

interface QueuedActionsListProps {
  maxItems?: number;
  showRetryButton?: boolean;
  onActionPress?: (action: QueuedAction) => void;
}

export const QueuedActionsList: React.FC<QueuedActionsListProps> = ({
  maxItems = 10,
  showRetryButton = true,
  onActionPress,
}) => {
  const queuedActions = useSelector(selectQueuedActions);
  const { removeAction, triggerSync } = useOfflineActions();

  const displayActions = maxItems
    ? queuedActions.slice(0, maxItems)
    : queuedActions;

  const getActionIcon = (type: QueuedAction["type"]) => {
    switch (type) {
      case "booking":
        return "calendar";
      case "message":
        return "chatbubble";
      case "profile_update":
        return "person";
      case "favorite":
        return "heart";
      case "review":
        return "star";
      case "property_update":
        return "home";
      default:
        return "cloud-upload";
    }
  };

  const getActionDescription = (action: QueuedAction) => {
    switch (action.type) {
      case "booking":
        return `${action.method} booking`;
      case "message":
        return "Send message";
      case "profile_update":
        return "Update profile";
      case "favorite":
        return action.method === "POST" ? "Add favorite" : "Remove favorite";
      case "review":
        return "Submit review";
      case "property_update":
        return "Update property";
      default:
        return `${action.type} action`;
    }
  };

  const getPriorityColor = (priority: QueuedAction["priority"]) => {
    switch (priority) {
      case "high":
        return "#FF6B6B";
      case "medium":
        return "#4ECDC4";
      case "low":
        return "#95A5A6";
      default:
        return "#95A5A6";
    }
  };

  const renderActionItem = ({ item }: { item: QueuedAction }) => (
    <TouchableOpacity
      style={styles.actionItem}
      onPress={() => onActionPress?.(item)}
      activeOpacity={0.7}
    >
      <View style={styles.actionHeader}>
        <View style={styles.actionInfo}>
          <Ionicons
            name={getActionIcon(item.type)}
            size={20}
            color={getPriorityColor(item.priority)}
            style={styles.actionIcon}
          />
          <View style={styles.actionDetails}>
            <Text style={styles.actionDescription}>
              {getActionDescription(item)}
            </Text>
            <Text style={styles.actionEndpoint}>{item.endpoint}</Text>
          </View>
        </View>

        <View style={styles.actionMeta}>
          <View
            style={[
              styles.priorityBadge,
              { backgroundColor: getPriorityColor(item.priority) },
            ]}
          >
            <Text style={styles.priorityText}>{item.priority}</Text>
          </View>

          {item.retryCount > 0 && (
            <Text style={styles.retryCount}>
              Retry {item.retryCount}/{item.maxRetries}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actionFooter}>
        <Text style={styles.timestamp}>
          Queued {new Date(item.timestamp).toLocaleTimeString()}
        </Text>

        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeAction(item.id)}
        >
          <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (queuedActions.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
        <Text style={styles.emptyText}>No pending actions</Text>
        <Text style={styles.emptySubtext}>All your data is synced</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          Pending Actions ({queuedActions.length})
        </Text>

        {showRetryButton && (
          <TouchableOpacity style={styles.syncButton} onPress={triggerSync}>
            <Ionicons name="refresh" size={16} color="white" />
            <Text style={styles.syncButtonText}>Sync All</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={displayActions}
        renderItem={renderActionItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />

      {maxItems && queuedActions.length > maxItems && (
        <Text style={styles.moreItemsText}>
          +{queuedActions.length - maxItems} more actions
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  syncButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007AFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  syncButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 4,
  },
  list: {
    maxHeight: 300,
  },
  actionItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  actionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  actionInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
  },
  actionIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  actionDetails: {
    flex: 1,
  },
  actionDescription: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 2,
  },
  actionEndpoint: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },
  actionMeta: {
    alignItems: "flex-end",
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  priorityText: {
    color: "white",
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  retryCount: {
    fontSize: 10,
    color: "#FF6B6B",
    fontWeight: "500",
  },
  actionFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timestamp: {
    fontSize: 12,
    color: "#999",
  },
  removeButton: {
    padding: 4,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4CAF50",
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  moreItemsText: {
    textAlign: "center",
    fontSize: 12,
    color: "#666",
    paddingVertical: 8,
    fontStyle: "italic",
  },
});

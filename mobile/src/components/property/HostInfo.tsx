import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import log from "../../utils/logger";

interface Host {
  id: string;
  name: string;
  avatar?: string;
  joinedDate: string;
  reviewCount: number;
  averageRating: number;
  responseRate: number;
  responseTime: string;
  isVerified: boolean;
  isSuperhost: boolean;
}

interface HostInfoProps {
  hostId: string;
}

const MOCK_HOST: Host = {
  id: "host-123",
  name: "Jennifer Martinez",
  avatar:
    "https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=200",
  joinedDate: "2019-03-15",
  reviewCount: 342,
  averageRating: 4.9,
  responseRate: 98,
  responseTime: "within an hour",
  isVerified: true,
  isSuperhost: true,
};

export const HostInfo = ({ hostId: _hostId }: HostInfoProps) => {
  const host = MOCK_HOST; // In a real app, fetch host data by hostId

  return React.createElement(
    View,
    { style: styles.container },
    React.createElement(Text, { style: styles.title }, "Meet your host"),
    React.createElement(
      View,
      { style: styles.hostCard },
      React.createElement(
        View,
        { style: styles.hostHeader },
        React.createElement(
          View,
          { style: styles.hostInfo },
          React.createElement(
            View,
            { style: styles.avatarContainer },
            host.avatar
              ? React.createElement(Image, {
                  source: { uri: host.avatar },
                  style: styles.avatar,
                })
              : React.createElement(
                  View,
                  { style: [styles.avatar, styles.avatarPlaceholder] },
                  React.createElement(Ionicons, {
                    name: "person",
                    size: 32,
                    color: "#666",
                  })
                ),
            host.isSuperhost &&
              React.createElement(
                View,
                { style: styles.superhostBadge },
                React.createElement(Ionicons, {
                  name: "star",
                  size: 12,
                  color: "#fff",
                })
              )
          ),
          React.createElement(
            View,
            { style: styles.hostDetails },
            React.createElement(
              View,
              { style: styles.nameRow },
              React.createElement(Text, { style: styles.hostName }, host.name),
              host.isVerified &&
                React.createElement(Ionicons, {
                  name: "checkmark-circle",
                  size: 16,
                  color: "#007AFF",
                })
            ),
            host.isSuperhost &&
              React.createElement(
                Text,
                { style: styles.superhostText },
                "Superhost"
              ),
            React.createElement(
              Text,
              { style: styles.joinedText },
              "Joined in March 2019"
            )
          )
        ),
        React.createElement(
          TouchableOpacity,
          {
            style: styles.contactButton,
            onPress: () => {
              log.info("Contact host pressed", { hostId: host.id });
              // TODO: Implement contact host functionality
            },
          },
          React.createElement(
            Text,
            { style: styles.contactButtonText },
            "Contact host"
          )
        )
      ),
      React.createElement(
        View,
        { style: styles.hostStats },
        React.createElement(
          View,
          { style: styles.statItem },
          React.createElement(
            Text,
            { style: styles.statValue },
            host.reviewCount.toString()
          ),
          React.createElement(Text, { style: styles.statLabel }, "Reviews")
        ),
        React.createElement(View, { style: styles.statDivider }),
        React.createElement(
          View,
          { style: styles.statItem },
          React.createElement(
            View,
            { style: styles.ratingRow },
            React.createElement(
              Text,
              { style: styles.statValue },
              host.averageRating.toString()
            ),
            React.createElement(Ionicons, {
              name: "star",
              size: 16,
              color: "#FFD700",
            })
          ),
          React.createElement(Text, { style: styles.statLabel }, "Rating")
        ),
        React.createElement(View, { style: styles.statDivider }),
        React.createElement(
          View,
          { style: styles.statItem },
          React.createElement(
            Text,
            { style: styles.statValue },
            `${host.responseRate}%`
          ),
          React.createElement(
            Text,
            { style: styles.statLabel },
            "Response rate"
          )
        )
      ),
      React.createElement(
        View,
        { style: styles.responseInfo },
        React.createElement(
          View,
          { style: styles.responseItem },
          React.createElement(Ionicons, {
            name: "time-outline",
            size: 16,
            color: "#666",
          }),
          React.createElement(
            Text,
            { style: styles.responseText },
            `Responds ${host.responseTime}`
          )
        )
      ),
      React.createElement(
        TouchableOpacity,
        {
          style: styles.viewProfileButton,
          onPress: () => {
            log.info("View host profile pressed", { hostId: host.id });
            // TODO: Implement view host profile functionality
          },
        },
        React.createElement(
          Text,
          { style: styles.viewProfileText },
          "View host profile"
        ),
        React.createElement(Ionicons, {
          name: "chevron-forward",
          size: 16,
          color: "#007AFF",
        })
      )
    )
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 16,
  },
  hostCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#f0f0f0",
    padding: 16,
  },
  hostHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  hostInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  superhostBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FF385C",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  hostDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  hostName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginRight: 8,
  },
  superhostText: {
    fontSize: 14,
    color: "#FF385C",
    fontWeight: "500",
    marginBottom: 4,
  },
  joinedText: {
    fontSize: 14,
    color: "#666",
  },
  contactButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
  },
  contactButtonText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  hostStats: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#f0f0f0",
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#f0f0f0",
    marginHorizontal: 16,
  },
  responseInfo: {
    marginBottom: 16,
  },
  responseItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  responseText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  viewProfileButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
  },
  viewProfileText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
  },
});

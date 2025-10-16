import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface CheckInInstructionsProps {
  instructions: string;
  rules?: string[];
}

export const CheckInInstructions: React.FC<CheckInInstructionsProps> = ({
  instructions,
  rules = [],
}) => {
  const [showRules, setShowRules] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Check-in Instructions</Text>

      <View style={styles.instructionsContainer}>
        <Text style={styles.instructions}>{instructions}</Text>
      </View>

      {rules.length > 0 && (
        <View style={styles.rulesSection}>
          <TouchableOpacity
            style={styles.rulesHeader}
            onPress={() => setShowRules(!showRules)}
          >
            <View style={styles.rulesHeaderLeft}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color="#007AFF"
              />
              <Text style={styles.rulesTitle}>Property Rules</Text>
            </View>
            <Ionicons
              name={showRules ? "chevron-up" : "chevron-down"}
              size={20}
              color="#666"
            />
          </TouchableOpacity>

          {showRules && (
            <View style={styles.rulesContent}>
              {rules.map((rule, index) => (
                <View key={index} style={styles.ruleItem}>
                  <View style={styles.ruleBullet} />
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Important Notice */}
      <View style={styles.noticeContainer}>
        <Ionicons name="information-circle" size={20} color="#FF9500" />
        <Text style={styles.noticeText}>
          Please read all instructions carefully and follow property rules
          during your stay.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 16,
  },
  instructionsContainer: {
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  instructions: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
  },
  rulesSection: {
    marginBottom: 16,
  },
  rulesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
  },
  rulesHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  rulesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  rulesContent: {
    paddingTop: 12,
  },
  ruleItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  ruleBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#007AFF",
    marginTop: 8,
    marginRight: 12,
  },
  ruleText: {
    flex: 1,
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
  },
  noticeContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#fff8e1",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#FF9500",
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    color: "#333",
    marginLeft: 8,
    lineHeight: 20,
  },
});

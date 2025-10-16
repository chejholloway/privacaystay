import React from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";

interface QRCodeDisplayProps {
  value: string;
  size?: number;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  size = 200,
}) => {
  // For now, we'll display a placeholder QR code
  // In a real implementation, you would use a QR code library like react-native-qrcode-svg

  const generateQRPattern = (value: string) => {
    // Simple pattern generation based on the value
    const hash = value.split("").reduce((a, b) => {
      a = (a << 5) - a + b.charCodeAt(0);
      return a & a;
    }, 0);

    const pattern = [];
    for (let i = 0; i < 25; i++) {
      const row = [];
      for (let j = 0; j < 25; j++) {
        const shouldFill = (hash + i * j) % 3 === 0;
        row.push(shouldFill);
      }
      pattern.push(row);
    }
    return pattern;
  };

  const pattern = generateQRPattern(value);
  const cellSize = size / 25;

  return (
    <View style={styles.container}>
      <View style={[styles.qrContainer, { width: size, height: size }]}>
        {pattern.map((row, i) => (
          <View key={i} style={styles.qrRow}>
            {row.map((cell, j) => (
              <View
                key={j}
                style={[
                  styles.qrCell,
                  {
                    width: cellSize,
                    height: cellSize,
                    backgroundColor: cell ? "#000" : "#fff",
                  },
                ]}
              />
            ))}
          </View>
        ))}

        {/* Corner markers */}
        <View style={[styles.cornerMarker, styles.topLeft]} />
        <View style={[styles.cornerMarker, styles.topRight]} />
        <View style={[styles.cornerMarker, styles.bottomLeft]} />
      </View>

      <Text style={styles.qrLabel}>Digital Access Key</Text>
      <Text style={styles.qrValue}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: 16,
  },
  qrContainer: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    position: "relative",
  },
  qrRow: {
    flexDirection: "row",
  },
  qrCell: {
    // Individual QR code cells
  },
  cornerMarker: {
    position: "absolute",
    width: 40,
    height: 40,
    borderWidth: 3,
    borderColor: "#000",
  },
  topLeft: {
    top: 16,
    left: 16,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 16,
    right: 16,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 16,
    left: 16,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  qrLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginTop: 12,
    marginBottom: 4,
  },
  qrValue: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },
});

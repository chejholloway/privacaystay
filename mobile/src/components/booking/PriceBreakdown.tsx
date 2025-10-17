import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PriceBreakdownData {
  nights: number;
  baseTotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  totalPrice: number;
  pricePerNight: number;
}

interface PriceBreakdownProps {
  breakdown: PriceBreakdownData;
  showDetails?: boolean;
}

export const PriceBreakdown: React.FC<PriceBreakdownProps> = ({
  breakdown,
  showDetails = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const PriceRow: React.FC<{
    label: string;
    amount: number;
    isTotal?: boolean;
    isSubtotal?: boolean;
  }> = ({ label, amount, isTotal = false, isSubtotal = false }) => (
    <View
      style={[
        styles.priceRow,
        isTotal && styles.totalRow,
        isSubtotal && styles.subtotalRow,
      ]}
    >
      <Text
        style={[
          styles.priceLabel,
          isTotal && styles.totalLabel,
          isSubtotal && styles.subtotalLabel,
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.priceAmount,
          isTotal && styles.totalAmount,
          isSubtotal && styles.subtotalAmount,
        ]}
      >
        {formatPrice(amount)}
      </Text>
    </View>
  );

  if (!showDetails) {
    return (
      <View style={styles.container}>
        <PriceRow label="Total" amount={breakdown.totalPrice} isTotal={true} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Summary Row - Always Visible */}
      <TouchableOpacity
        style={styles.summaryRow}
        onPress={() => setIsExpanded(!isExpanded)}
      >
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryLabel}>
            {formatPrice(breakdown.pricePerNight)} × {breakdown.nights} night
            {breakdown.nights !== 1 ? 's' : ''}
          </Text>
          <Text style={styles.summarySubtext}>
            Tap to {isExpanded ? 'hide' : 'show'} price breakdown
          </Text>
        </View>
        <View style={styles.summaryRight}>
          <Text style={styles.summaryAmount}>
            {formatPrice(breakdown.totalPrice)}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#666"
          />
        </View>
      </TouchableOpacity>

      {/* Detailed Breakdown - Expandable */}
      {isExpanded && (
        <View style={styles.detailsContainer}>
          <PriceRow
            label={`${formatPrice(breakdown.pricePerNight)} × ${breakdown.nights} night${breakdown.nights !== 1 ? 's' : ''}`}
            amount={breakdown.baseTotal}
          />

          <PriceRow label="Cleaning fee" amount={breakdown.cleaningFee} />

          <PriceRow label="Service fee" amount={breakdown.serviceFee} />

          <PriceRow label="Taxes" amount={breakdown.taxes} />

          <View style={styles.divider} />

          <PriceRow
            label="Total"
            amount={breakdown.totalPrice}
            isTotal={true}
          />
        </View>
      )}

      {/* Fee Information */}
      <View style={styles.feeInfo}>
        <Ionicons name="information-circle-outline" size={16} color="#666" />
        <Text style={styles.feeInfoText}>
          Includes all fees and taxes. No hidden charges.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLeft: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  summarySubtext: {
    fontSize: 12,
    color: '#666',
  },
  summaryRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginRight: 8,
  },
  detailsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  totalRow: {
    paddingVertical: 12,
  },
  subtotalRow: {
    paddingVertical: 6,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  subtotalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  priceAmount: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  subtotalAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
  },
  feeInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  feeInfoText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
    lineHeight: 16,
  },
});

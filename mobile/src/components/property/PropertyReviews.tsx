import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PropertyReviewsProps {
  propertyId: string;
  averageRating?: number;
  reviewCount: number;
}

export const PropertyReviews: React.FC<PropertyReviewsProps> = ({
  propertyId: _propertyId,
  averageRating,
  reviewCount,
}) => {
  if (reviewCount === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Reviews</Text>
        <View style={styles.noReviews}>
          <Ionicons name="star-outline" size={48} color="#ccc" />
          <Text style={styles.noReviewsText}>No reviews yet</Text>
          <Text style={styles.noReviewsSubtext}>
            Be the first to leave a review!
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reviews</Text>
        <View style={styles.ratingOverview}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={styles.averageRating}>
            {averageRating?.toFixed(1)} • {reviewCount} reviews
          </Text>
        </View>
      </View>
      <View style={styles.reviewsList}>
        <View style={styles.reviewItem}>
          <View style={styles.reviewHeader}>
            <View style={styles.userInfo}>
              <Image
                source={{
                  uri: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
                }}
                style={styles.userAvatar}
              />
              <View style={styles.userDetails}>
                <Text style={styles.userName}>Sarah Johnson</Text>
                <Text style={styles.reviewDate}>January 2024</Text>
              </View>
            </View>
            <View style={styles.starsContainer}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
            </View>
          </View>
          <Text style={styles.reviewComment}>
            Amazing place! The apartment was exactly as described and the
            location was perfect. The host was very responsive and helpful.
            Would definitely stay here again!
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <View style={styles.reviewHeader}>
            <View style={styles.userInfo}>
              <Image
                source={{
                  uri: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=100',
                }}
                style={styles.userAvatar}
              />
              <View style={styles.userDetails}>
                <Text style={styles.userName}>Michael Chen</Text>
                <Text style={styles.reviewDate}>January 2024</Text>
              </View>
            </View>
            <View style={styles.starsContainer}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star" size={12} color="#FFD700" />
              <Ionicons name="star-outline" size={12} color="#ddd" />
            </View>
          </View>
          <Text style={styles.reviewComment}>
            Great location and clean apartment. The kitchen was well-equipped
            and the bed was comfortable. Only minor issue was the WiFi was a bit
            slow, but overall a great stay.
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.showAllButton}
        onPress={() => console.log('Show all reviews')}
      >
        <Text style={styles.showAllButtonText}>
          Show all {reviewCount} reviews
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#007AFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  ratingOverview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  averageRating: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginLeft: 4,
  },
  reviewsList: {
    marginBottom: 16,
  },
  reviewItem: {
    marginBottom: 20,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  avatarPlaceholder: {
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  reviewDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  starsContainer: {
    flexDirection: 'row',
  },
  reviewComment: {
    fontSize: 16,
    lineHeight: 22,
    color: '#333',
    marginBottom: 8,
  },
  showAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
  },
  showAllButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  noReviews: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noReviewsText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#666',
    marginTop: 12,
  },
  noReviewsSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
});

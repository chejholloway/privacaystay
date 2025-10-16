/**
 * Format currency amount
 */
export function formatCurrency(
  amount: number,
  currency: string = "USD",
  locale: string = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Format number with commas
 */
export function formatNumber(num: number, locale: string = "en-US"): string {
  return new Intl.NumberFormat(locale).format(num);
}

/**
 * Format guest count for display
 */
export function formatGuestCount(
  adults: number,
  children: number = 0,
  infants: number = 0
): string {
  const parts: string[] = [];

  if (adults > 0) {
    parts.push(`${adults} adult${adults !== 1 ? "s" : ""}`);
  }

  if (children > 0) {
    parts.push(`${children} child${children !== 1 ? "ren" : ""}`);
  }

  if (infants > 0) {
    parts.push(`${infants} infant${infants !== 1 ? "s" : ""}`);
  }

  return parts.join(", ");
}

/**
 * Format property features for display
 */
export function formatPropertyFeatures(
  bedrooms: number,
  bathrooms: number,
  maxGuests: number
): string {
  const parts: string[] = [];

  if (bedrooms > 0) {
    parts.push(`${bedrooms} bedroom${bedrooms !== 1 ? "s" : ""}`);
  }

  if (bathrooms > 0) {
    parts.push(`${bathrooms} bathroom${bathrooms !== 1 ? "s" : ""}`);
  }

  parts.push(`${maxGuests} guest${maxGuests !== 1 ? "s" : ""}`);

  return parts.join(" • ");
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength).trim() + "...";
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  const sizes = ["Bytes", "KB", "MB", "GB"];
  if (bytes === 0) return "0 Bytes";

  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
}

/**
 * Format distance
 */
export function formatDistance(distanceInKm: number): string {
  if (distanceInKm < 1) {
    return `${Math.round(distanceInKm * 1000)}m away`;
  }
  return `${distanceInKm.toFixed(1)}km away`;
}

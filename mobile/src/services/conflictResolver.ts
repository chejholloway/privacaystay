import { QueuedAction } from "../store/slices/offlineSlice";
import { log } from "../utils/logger";

export interface ConflictData {
  actionId: string;
  clientData: Record<string, unknown>;
  serverData: Record<string, unknown>;
  conflictType:
    | "data_mismatch"
    | "version_conflict"
    | "concurrent_modification";
  timestamp: number;
  field?: string;
}

export interface ConflictResolutionStrategy {
  strategy: "client_wins" | "server_wins" | "merge" | "manual" | "field_level";
  mergedData?: Record<string, unknown>;
  fieldsToMerge?: string[];
  reason?: string;
}

export class ConflictResolver {
  private static instance: ConflictResolver;
  private pendingConflicts: Map<string, ConflictData> = new Map();

  private constructor() {}

  public static getInstance(): ConflictResolver {
    if (!ConflictResolver.instance) {
      ConflictResolver.instance = new ConflictResolver();
    }
    return ConflictResolver.instance;
  }

  /**
   * Analyze conflict and determine resolution strategy
   */
  public analyzeConflict(
    action: QueuedAction,
    serverData: Record<string, unknown>
  ): ConflictResolutionStrategy {
    const conflictData: ConflictData = {
      actionId: action.id,
      clientData: action.payload,
      serverData,
      conflictType: this.determineConflictType(action.payload, serverData),
      timestamp: Date.now(),
    };

    this.pendingConflicts.set(action.id, conflictData);

    return this.resolveConflict(conflictData, action.type);
  }

  /**
   * Determine the type of conflict
   */
  private determineConflictType(
    clientData: Record<string, unknown>,
    serverData: Record<string, unknown>
  ): ConflictData["conflictType"] {
    // Check for version conflicts
    if (
      clientData.version &&
      serverData.version &&
      clientData.version !== serverData.version
    ) {
      return "version_conflict";
    }

    // Check for concurrent modifications
    if (clientData.updatedAt && serverData.updatedAt) {
      const clientTime = new Date(clientData.updatedAt as string).getTime();
      const serverTime = new Date(serverData.updatedAt as string).getTime();
      const timeDiff = Math.abs(clientTime - serverTime);

      // If updates happened within 5 minutes of each other, consider it concurrent
      if (timeDiff < 5 * 60 * 1000) {
        return "concurrent_modification";
      }
    }

    return "data_mismatch";
  }

  /**
   * Resolve conflict based on action type and conflict data
   */
  private resolveConflict(
    conflictData: ConflictData,
    actionType: QueuedAction["type"]
  ): ConflictResolutionStrategy {
    switch (actionType) {
      case "booking":
        return this.resolveBookingConflict(conflictData);

      case "profile_update":
        return this.resolveProfileConflict(conflictData);

      case "message":
        return this.resolveMessageConflict(conflictData);

      case "favorite":
        return this.resolveFavoriteConflict(conflictData);

      case "review":
        return this.resolveReviewConflict(conflictData);

      case "property_update":
        return this.resolvePropertyConflict(conflictData);

      default:
        return {
          strategy: "server_wins",
          reason: "Unknown action type, defaulting to server",
        };
    }
  }

  /**
   * Resolve booking conflicts
   */
  private resolveBookingConflict(
    conflictData: ConflictData
  ): ConflictResolutionStrategy {
    const { clientData, serverData } = conflictData;

    // For bookings, server usually wins due to availability constraints
    if (serverData.status === "cancelled" || serverData.status === "rejected") {
      return {
        strategy: "server_wins",
        reason: "Booking was cancelled or rejected on server",
      };
    }

    // If client is trying to cancel but server shows confirmed, let client win
    if (
      clientData.status === "cancelled" &&
      serverData.status === "confirmed"
    ) {
      return {
        strategy: "client_wins",
        reason: "User cancellation takes precedence",
      };
    }

    // For other booking conflicts, prefer server data
    return {
      strategy: "server_wins",
      reason: "Server booking data is authoritative",
    };
  }

  /**
   * Resolve profile update conflicts
   */
  private resolveProfileConflict(
    conflictData: ConflictData
  ): ConflictResolutionStrategy {
    const { clientData, serverData } = conflictData;

    // Try to merge profile data intelligently
    const mergedData = this.mergeProfileData(clientData, serverData);

    if (mergedData) {
      return {
        strategy: "merge",
        mergedData,
        reason: "Merged non-conflicting profile fields",
      };
    }

    // If merge is not possible, prefer client data for profile updates
    return {
      strategy: "client_wins",
      reason: "User profile changes take precedence",
    };
  }

  /**
   * Resolve message conflicts
   */
  private resolveMessageConflict(
    _conflictData: ConflictData
  ): ConflictResolutionStrategy {
    // Messages are usually append-only, so conflicts are rare
    // If there's a conflict, it's likely a duplicate, so prefer server
    return {
      strategy: "server_wins",
      reason: "Messages are append-only, server state is authoritative",
    };
  }

  /**
   * Resolve favorite conflicts
   */
  private resolveFavoriteConflict(
    _conflictData: ConflictData
  ): ConflictResolutionStrategy {
    // For favorites, user preference (client) wins
    return {
      strategy: "client_wins",
      reason: "User favorite preferences take precedence",
    };
  }

  /**
   * Resolve review conflicts
   */
  private resolveReviewConflict(
    conflictData: ConflictData
  ): ConflictResolutionStrategy {
    const { serverData } = conflictData;

    // If review was already submitted on server, don't override
    if (serverData.id && serverData.status === "published") {
      return {
        strategy: "server_wins",
        reason: "Review already published on server",
      };
    }

    // Otherwise, client review wins
    return {
      strategy: "client_wins",
      reason: "User review takes precedence",
    };
  }

  /**
   * Resolve property update conflicts
   */
  private resolvePropertyConflict(
    conflictData: ConflictData
  ): ConflictResolutionStrategy {
    const { clientData, serverData } = conflictData;

    // For property updates, try field-level resolution
    const fieldsToMerge = this.identifyMergeableFields(clientData, serverData);

    if (fieldsToMerge.length > 0) {
      const mergedData = this.mergeByFields(
        clientData,
        serverData,
        fieldsToMerge
      );
      return {
        strategy: "field_level",
        mergedData,
        fieldsToMerge,
        reason: "Merged specific property fields",
      };
    }

    // If no merge possible, prefer server for property data
    return {
      strategy: "server_wins",
      reason: "Property data conflicts require server authority",
    };
  }

  /**
   * Merge profile data intelligently
   */
  private mergeProfileData(
    clientData: Record<string, unknown>,
    serverData: Record<string, unknown>
  ): Record<string, unknown> | null {
    try {
      const merged = { ...serverData };

      // Fields that can be safely merged (client wins if newer)
      const mergeableFields = [
        "firstName",
        "lastName",
        "phone",
        "bio",
        "avatar",
        "preferences",
        "notifications",
        "timezone",
      ];

      for (const field of mergeableFields) {
        if (clientData[field] !== undefined && clientData[field] !== null) {
          // If client has a value and server doesn't, use client
          if (!serverData[field]) {
            merged[field] = clientData[field];
          }
          // If both have values, use the newer one
          else if (clientData.updatedAt && serverData.updatedAt) {
            const clientTime = new Date(
              clientData.updatedAt as string
            ).getTime();
            const serverTime = new Date(
              serverData.updatedAt as string
            ).getTime();

            if (clientTime > serverTime) {
              merged[field] = clientData[field];
            }
          }
        }
      }

      return merged;
    } catch (error) {
      log.error("Profile merge error:", error);
      return null;
    }
  }

  /**
   * Identify fields that can be merged without conflict
   */
  private identifyMergeableFields(
    clientData: Record<string, unknown>,
    serverData: Record<string, unknown>
  ): string[] {
    const mergeableFields: string[] = [];

    // Fields that are safe to merge (non-critical business logic)
    const safeMergeFields = [
      "description",
      "amenities",
      "images",
      "policies",
      "checkInInstructions",
      "houseRules",
    ];

    for (const field of safeMergeFields) {
      if (
        clientData[field] !== undefined &&
        JSON.stringify(clientData[field]) !== JSON.stringify(serverData[field])
      ) {
        mergeableFields.push(field);
      }
    }

    return mergeableFields;
  }

  /**
   * Merge data by specific fields
   */
  private mergeByFields(
    clientData: Record<string, unknown>,
    serverData: Record<string, unknown>,
    fields: string[]
  ): Record<string, unknown> {
    const merged = { ...serverData };

    for (const field of fields) {
      if (clientData[field] !== undefined) {
        merged[field] = clientData[field];
      }
    }

    return merged;
  }

  /**
   * Get pending conflicts for manual resolution
   */
  public getPendingConflicts(): ConflictData[] {
    return Array.from(this.pendingConflicts.values());
  }

  /**
   * Resolve conflict manually
   */
  public resolveManually(
    actionId: string,
    resolution: ConflictResolutionStrategy
  ): boolean {
    const conflict = this.pendingConflicts.get(actionId);
    if (!conflict) {
      return false;
    }

    // Apply the manual resolution
    // This would typically update the queued action with the resolved data
    log.info(`Manually resolved conflict for action ${actionId}:`, resolution);

    this.pendingConflicts.delete(actionId);
    return true;
  }

  /**
   * Clear resolved conflicts
   */
  public clearResolvedConflicts(): void {
    this.pendingConflicts.clear();
  }

  /**
   * Get conflict statistics
   */
  public getConflictStats(): {
    totalConflicts: number;
    conflictsByType: Record<string, number>;
    oldestConflict?: number;
  } {
    const conflicts = Array.from(this.pendingConflicts.values());
    const conflictsByType: Record<string, number> = {};

    conflicts.forEach((conflict) => {
      conflictsByType[conflict.conflictType] =
        (conflictsByType[conflict.conflictType] || 0) + 1;
    });

    return {
      totalConflicts: conflicts.length,
      conflictsByType,
      oldestConflict:
        conflicts.length > 0
          ? Math.min(...conflicts.map((c) => c.timestamp))
          : undefined,
    };
  }
}

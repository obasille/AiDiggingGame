/**
 * TreasureEvents - Shared event definitions for treasure system
 * 
 * This file breaks circular dependencies between Treasure and TreasureCollectionManager
 * by defining shared events and enums in a central location.
 */

import {
  NetworkEvent,
  LocalEvent,
  serializable,
  property,
} from 'meta/worlds';

// ============================================================================
// Enums (shared across treasure system)
// ============================================================================

/**
 * Types of treasures with different rarity and values
 */
export enum TreasureType {
  Coin = 0,           // Common (60% spawn rate) - 10 points
  Gem = 1,            // Uncommon (30% spawn rate) - 50 points
  GoldenChalice = 2,  // Rare (10% spawn rate) - 200 points
}

/**
 * Current state of the treasure
 */
export enum TreasureState {
  Buried = 0,      // Underground, waiting to be discovered
  Revealing = 1,   // Playing reveal animation (pop-up)
  Hovering = 2,    // Revealed and waiting for collection
  Collecting = 3,  // Being collected (flying toward player)
  Collected = 4,   // Has been collected (about to be destroyed)
}

// ============================================================================
// Event Payloads
// ============================================================================

/**
 * Payload for requesting a treasure reveal (sent from PlayerDigController)
 */
@serializable()
export class TreasureRevealRequestPayload {
  @property()
  public readonly diggerEntityId: string = '';
}

/**
 * Payload for when a treasure is collected by a player.
 * Sent from Treasure to TreasureCollectionManager on the collecting player.
 */
@serializable()
export class TreasureCollectedPayload {
  @property()
  public readonly points: number = 0;
  
  @property()
  public readonly treasureType: TreasureType = TreasureType.Coin;
  
  @property()
  public readonly collectionPositionX: number = 0;
  
  @property()
  public readonly collectionPositionY: number = 0;
  
  @property()
  public readonly collectionPositionZ: number = 0;
}

// ============================================================================
// Network Events
// ============================================================================

/**
 * Network event to request a treasure be revealed.
 * Sent from client (player) to server (treasure owner) when dig happens near treasure.
 */
export const TreasureRevealRequest = new NetworkEvent(
  'TreasureRevealRequestNetworkEvent',
  TreasureRevealRequestPayload
);

/**
 * Network event sent from treasure (server-owned) to the player that collected it.
 * The player's TreasureCollectionManager subscribes to this.
 */
export const TreasureCollectedEvent = new NetworkEvent(
  'TreasureCollectedNetworkEvent',
  TreasureCollectedPayload
);

// ============================================================================
// Local Events (for UI updates)
// ============================================================================

/**
 * Local event for UI updates when score changes.
 */
export class TreasureScoreChangedPayload {
  public readonly totalScore: number = 0;
  public readonly pointsAdded: number = 0;
}

export const TreasureScoreChanged = new LocalEvent(
  'TreasureScoreChangedLocalEvent',
  TreasureScoreChangedPayload
);

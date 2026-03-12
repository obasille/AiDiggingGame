import { LocalEvent } from 'meta/worlds';

/**
 * Payload for the TreasureCountUpdated event.
 * Contains the current treasure count for UI display.
 */
export class TreasureCountUpdatedPayload {
  /** The current number of treasures the player has found */
  public readonly treasureCount: number = 0;
}

/**
 * Event fired when the player's treasure count changes.
 * UI components subscribe to this to update the HUD display.
 */
export const TreasureCountUpdated = new LocalEvent(
  'TreasureTrackerCountUpdatedEvent',
  TreasureCountUpdatedPayload
);

import {
  Component,
  component,
  property,
  subscribe,
  ExecuteOn,
  NetworkingService,
} from 'meta/worlds';
import { OnEntityStartEvent } from 'meta/worlds';
import { DiggingComplete, DiggingCompletePayload } from '../DiggingMiniGame/DiggingMiniGameEvents';
import { TreasureCountUpdated } from './TreasureTrackerEvents';

/**
 * TreasureTrackerComponent - Tracks treasures collected by the player.
 *
 * Component Attachment: Player entity
 * Component Networking: Networked (property synced to all clients)
 * Component Ownership: Player (client-owned)
 *
 * This component listens for DiggingComplete events and increments the treasure
 * count. When the count changes, it fires a LocalEvent to update the HUD UI.
 * Since this is attached to the player (client-owned), Owner execution runs
 * on that player's client.
 */
@component()
export class TreasureTrackerComponent extends Component {
  /**
   * The number of treasures this player has found.
   * Networked so other players can potentially see each other's scores.
   */
  @property()
  treasureCount: number = 0;

  /**
   * Initialize and send initial count to UI on start.
   * ExecuteOn.Owner ensures this runs on the owning client (the player).
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Owner })
  onEntityStart() {
    // Send initial treasure count to UI
    this.sendTreasureCountToUI();
  }

  /**
   * Listen for DiggingComplete events to increment treasure count.
   * ExecuteOn.Owner ensures this runs on the owning player's client.
   *
   * Since DiggingComplete is a LocalEvent fired on the client that completed
   * the mini game, and this component is on that same player, we receive
   * the event and can modify our own properties.
   */
  @subscribe(DiggingComplete, { execution: ExecuteOn.Owner })
  onDiggingComplete(payload: DiggingCompletePayload) {
    // Only process if this is our player (the entity that completed digging)
    if (payload.playerEntity && payload.playerEntity === this.entity) {
      this.treasureCount += 1;
      this.sendTreasureCountToUI();
    }
  }

  /**
   * Sends the current treasure count to the UI via LocalEvent.
   * This fires a LocalEvent that UI components can subscribe to.
   */
  private sendTreasureCountToUI(): void {
    this.sendLocalEvent(TreasureCountUpdated, {
      treasureCount: this.treasureCount,
    });
  }
}

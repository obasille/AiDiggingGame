import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  NetworkingService,
  PlayerService,
  type Maybe,
  type Entity
} from 'meta/worlds';
import {
  PlayerEnteredDiggingSpot,
  PlayerExitedDiggingSpot,
  DiggingSpotPlayerEnteredPayload,
  DiggingSpotPlayerExitedPayload
} from '../GameplayObjects/DiggingSpot';
import {
  ShowDigButton,
  HideDigButton,
  StartDigging
} from './DigButtonEvents';

/**
 * DigButtonController Component
 * 
 * Component Attachment: Player entity (attached to player template)
 * Component Networking: Client-owned (attached to player)
 * Component Ownership: Client (local player owns this)
 * 
 * This component listens for PlayerEnteredDiggingSpot and PlayerExitedDiggingSpot NetworkEvents
 * (sent from the server-owned DiggingSpot to this player entity via sendEventToOwner)
 * and sends corresponding ShowDigButton/HideDigButton LocalEvents for the UI to react to.
 * 
 * It also tracks the current digging spot the player is near, so when the dig button
 * is pressed, it can send the StartDigging event with the correct context.
 * 
 * Networking Flow:
 * - DiggingSpot (server) sends PlayerEnteredDiggingSpot NetworkEvent to player via sendEventToOwner
 * - DigButtonController (client) receives event with ExecuteOn.Owner (runs on client)
 * - DigButtonController sends LocalEvent to UI components (all client-side)
 */
@component()
export class DigButtonController extends Component {
  /** The current digging spot the player is near (null if not near any) */
  private currentDiggingSpot: Maybe<Entity> = null;

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Nothing specific needed on start
  }

  /**
   * Handles when this player enters a digging spot.
   * 
   * The NetworkEvent is sent to this player entity via sendEventToOwner from the server.
   * ExecuteOn.Owner ensures this runs on the owning client (where UI needs to be updated).
   */
  @subscribe(PlayerEnteredDiggingSpot, { execution: ExecuteOn.Owner })
  onPlayerEnteredDiggingSpot(payload: DiggingSpotPlayerEnteredPayload) {
    // This runs on the owning client (ExecuteOn.Owner on client-owned entity)
    // No need for isPlayerContext check since ExecuteOn.Owner guarantees client execution

    // Store the current digging spot
    this.currentDiggingSpot = payload.diggingSpotEntity;

    // Send LocalEvent to show the dig button UI (client-side only)
    this.sendLocalEvent(ShowDigButton, {
      diggingSpotEntity: payload.diggingSpotEntity
    });
  }

  /**
   * Handles when this player exits a digging spot.
   * 
   * The NetworkEvent is sent to this player entity via sendEventToOwner from the server.
   * ExecuteOn.Owner ensures this runs on the owning client (where UI needs to be updated).
   */
  @subscribe(PlayerExitedDiggingSpot, { execution: ExecuteOn.Owner })
  onPlayerExitedDiggingSpot(payload: DiggingSpotPlayerExitedPayload) {
    // This runs on the owning client (ExecuteOn.Owner on client-owned entity)
    // No need for isPlayerContext check since ExecuteOn.Owner guarantees client execution

    // Clear the current digging spot
    this.currentDiggingSpot = null;

    // Send LocalEvent to hide the dig button UI (client-side only)
    this.sendLocalEvent(HideDigButton, {});
  }

  /**
   * Called by the UI when the dig button is pressed.
   * Sends the StartDigging event so other systems can react.
   */
  public onDigButtonPressed(): void {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Only send if we're near a digging spot
    if (!this.currentDiggingSpot) {
      return;
    }

    const localPlayer = PlayerService.get().getLocalPlayer();
    
    // Send the start digging event (client-side for now, digging system can handle networking)
    this.sendLocalEvent(StartDigging, {
      playerEntity: localPlayer,
      diggingSpotEntity: this.currentDiggingSpot
    });
  }
}

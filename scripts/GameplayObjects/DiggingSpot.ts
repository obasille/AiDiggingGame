import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  OnTriggerEnterEvent,
  OnTriggerEnterEventPayload,
  OnTriggerExitEvent,
  OnTriggerExitEventPayload,
  NetworkEvent,
  type Maybe,
  TransformComponent,
  OnEntityDestroyEvent,
  NetworkingService,
  type Entity,
  PlayerComponent,
  serializable,
  property
} from 'meta/worlds';
import { PhysicsBodyComponent } from 'meta/physics';

/**
 * Payload for the PlayerEnteredDiggingSpot event.
 * Contains reference to the digging spot entity.
 * Must be @serializable for NetworkEvent.
 */
@serializable()
export class DiggingSpotPlayerEnteredPayload {
  /** The digging spot entity that was entered */
  @property()
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * Payload for the PlayerExitedDiggingSpot event.
 * Contains reference to the digging spot entity.
 * Must be @serializable for NetworkEvent.
 */
@serializable()
export class DiggingSpotPlayerExitedPayload {
  /** The digging spot entity that was exited */
  @property()
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * NetworkEvent fired when a player enters a DiggingSpot trigger.
 * Sent to the player entity's owner (client) so UI can react.
 */
export const PlayerEnteredDiggingSpot = new NetworkEvent(
  'DiggingSpotPlayerEnteredNetworkEvent',
  DiggingSpotPlayerEnteredPayload
);

/**
 * NetworkEvent fired when a player exits a DiggingSpot trigger.
 * Sent to the player entity's owner (client) so UI can react.
 */
export const PlayerExitedDiggingSpot = new NetworkEvent(
  'DiggingSpotPlayerExitedNetworkEvent',
  DiggingSpotPlayerExitedPayload
);

/**
 * DiggingSpot Component
 * 
 * Component Attachment: Scene Entity (DiggingSpot template placed in scene)
 * Component Networking: Server-owned (non-player entity)
 * Component Ownership: Server
 * 
 * This component represents a spot where players can dig for treasure.
 * When a player enters the trigger collider, it fires the PlayerEnteredDiggingSpot event
 * using sendEventToOwner to reach the player's client, so UI systems can respond.
 * 
 * Networking Flow:
 * - DiggingSpot is server-owned, trigger events run on server
 * - Player is client-owned, UI needs to react on client
 * - We use NetworkEvent + sendEventToOwner to bridge server -> client
 */
@component()
export class DiggingSpot extends Component {

  private transform: Maybe<TransformComponent> = null;
  private physicsBody: Maybe<PhysicsBodyComponent> = null;
  private unsubscribeOnDestroy: (() => void)[] = [];

  /**
   * Called when the owning entity of this component is started.
   * Server-owned entity, so Owner execution runs on server.
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    this.transform = this.entity.getComponent(TransformComponent);
    this.physicsBody = this.entity.getComponent(PhysicsBodyComponent);
  }

  /**
   * Called after runtime spawning to initialize the gameplay object.
   * Only add parameters that are needed at spawn time and cannot be set via @property.
   *
   * NOTE: If this template is placed in the scene at edit time (not spawned at runtime),
   * this method does not need to be called - use @property fields and onStart() instead.
   */
  public InitializeSpawn(): void {
  }

  /**
   * Handles trigger enter events.
   * 
   * This runs on the server (since DiggingSpot is server-owned).
   * When a player enters the trigger, we send a NetworkEvent to the player's owner (client)
   * using sendEventToOwner so the client-side DigButtonController can show the UI.
   */
  @subscribe(OnTriggerEnterEvent, { execution: ExecuteOn.Everywhere })
  onTriggerEnter(payload: OnTriggerEnterEventPayload) {
    // Only process on server to avoid duplicate events
    if (!NetworkingService.get().isServerContext()) {
      return;
    }

    const actorEntity = payload.actorEntity;
    if (!actorEntity) {
      return;
    }

    // Check if the entering entity is a player by looking for PlayerComponent
    const playerComponent = actorEntity.getComponent(PlayerComponent);
    if (!playerComponent) {
      return;
    }

    // Player entered this digging spot - send NetworkEvent to player's owner (client)
    // This crosses the server->client boundary so the client-side DigButtonController receives it
    actorEntity.sendEventToOwner(PlayerEnteredDiggingSpot, {
      diggingSpotEntity: this.entity
    });
  }

  /**
   * Handles trigger exit events.
   * 
   * This runs on the server (since DiggingSpot is server-owned).
   * When a player exits the trigger, we send a NetworkEvent to the player's owner (client)
   * using sendEventToOwner so the client-side DigButtonController can hide the UI.
   */
  @subscribe(OnTriggerExitEvent, { execution: ExecuteOn.Everywhere })
  onTriggerExit(payload: OnTriggerExitEventPayload) {
    // Only process on server to avoid duplicate events
    if (!NetworkingService.get().isServerContext()) {
      return;
    }

    const actorEntity = payload.actorEntity;
    if (!actorEntity) {
      return;
    }

    // Check if the exiting entity is a player by looking for PlayerComponent
    const playerComponent = actorEntity.getComponent(PlayerComponent);
    if (!playerComponent) {
      return;
    }

    // Player exited this digging spot - send NetworkEvent to player's owner (client)
    // This crosses the server->client boundary so the client-side DigButtonController receives it
    actorEntity.sendEventToOwner(PlayerExitedDiggingSpot, {
      diggingSpotEntity: this.entity
    });
  }

  @subscribe(OnEntityDestroyEvent, { execution: ExecuteOn.Everywhere })
  onDestroy() {
    // Unsubscribe from all event handlers, if any
    this.unsubscribeOnDestroy.forEach(unsub => unsub());
    this.unsubscribeOnDestroy = [];
  }
}

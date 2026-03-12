import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  OnWorldUpdateEvent,
  OnWorldUpdateEventPayload,
  type Maybe,
  TransformComponent,
  OnEntityDestroyEvent
} from 'meta/worlds';
import { PhysicsBodyComponent } from 'meta/physics';

@component()
export class GroundHole extends Component {

  private transform: Maybe<TransformComponent> = null;
  private physicsBody: Maybe<PhysicsBodyComponent> = null;
  private unsubscribeOnDestroy: (() => void)[] = [];

  // Called when the owning entity of this component is started.
  // All entities in the owning template have been created and it is now safe to
  // make cross entity references or send events.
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
   *
   * Example usage after runtime spawning:
   *   const spawnedEntity = await WorldService.get().spawnTemplate({...});
   *   const component = spawnedEntity.getComponent(GroundHole);
   *   component?.InitializeSpawn(...);
   */
  public InitializeSpawn(): void {
  }

  // Called once per frame
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(params: OnWorldUpdateEventPayload) {
  }

  @subscribe(OnEntityDestroyEvent, { execution: ExecuteOn.Everywhere })
  onDestroy() {
    // Unsubscribe from all event handlers, if any
    this.unsubscribeOnDestroy.forEach(unsub => unsub());
    this.unsubscribeOnDestroy = [];
  }
}

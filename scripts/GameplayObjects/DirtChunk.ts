/**
 * DirtChunk - A simple animated dirt particle for the dig visual effect
 * 
 * Component Attachment: DirtChunk template entity (spawned at runtime)
 * Component Networking: Local (visual effect only, spawned LocalOnly)
 * Component Ownership: Player (spawned by player, exists only on that client)
 * 
 * This script animates a dirt chunk flying upward/outward and destroys it
 * after a short lifetime. Used to create satisfying "dirt flying" feedback
 * when the player digs.
 */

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
  OnEntityDestroyEvent,
  Vec3,
  WorldService,
} from 'meta/worlds';

@component({
  description: 'Animated dirt chunk that flies upward and fades out'
})
export class DirtChunk extends Component {
  // -------------------------------------------------------------------------
  // Local State (not networked - this is a local visual effect)
  // -------------------------------------------------------------------------
  
  private transform: Maybe<TransformComponent> = null;
  
  /** Current velocity of the dirt chunk */
  private velocity: Vec3 = Vec3.zero;
  
  /** Time when this chunk should be destroyed */
  private destroyTime: number = 0;
  
  /** How long the chunk lives in seconds */
  private lifetime: number = 0.5;
  
  /** Gravity to apply (pulling down) */
  private gravity: number = 15;
  
  /** Has the chunk been initialized with velocity? */
  private isInitialized: boolean = false;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    this.transform = this.entity.getComponent(TransformComponent);
  }

  /**
   * Initialize the dirt chunk with a velocity after spawning.
   * Call this immediately after spawnTemplate to set the initial velocity.
   * 
   * @param velocity - Initial velocity vector for the chunk
   * @param lifetime - Optional lifetime in seconds (default 0.5)
   */
  public InitializeSpawn(velocity: Vec3, lifetime: number = 0.5): void {
    this.velocity = velocity;
    this.lifetime = lifetime;
    this.destroyTime = WorldService.get().getWorldTime() + lifetime;
    this.isInitialized = true;
  }

  /**
   * Update the dirt chunk position and check for destruction.
   * Runs on the client that spawned the chunk (LocalOnly spawn).
   */
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(params: OnWorldUpdateEventPayload) {
    if (!this.isInitialized || !this.transform) {
      return;
    }
    
    const currentTime = WorldService.get().getWorldTime();
    const deltaTime = params.deltaTime;
    
    // Check if lifetime expired
    if (currentTime >= this.destroyTime) {
      this.entity.destroy();
      return;
    }
    
    // Apply gravity to velocity
    this.velocity = new Vec3(
      this.velocity.x,
      this.velocity.y - this.gravity * deltaTime,
      this.velocity.z
    );
    
    // Update position
    const currentPos = this.transform.worldPosition;
    const newPos = currentPos.add(this.velocity.mul(deltaTime));
    this.transform.worldPosition = newPos;
    
    // Optional: Scale down slightly as it ages for a "fading" effect
    const timeRemaining = this.destroyTime - currentTime;
    const lifeRatio = timeRemaining / this.lifetime;
    const scale = 0.5 + (lifeRatio * 0.5); // Scale from 1.0 down to 0.5
    this.transform.localScale = new Vec3(scale, scale, scale);
  }

  @subscribe(OnEntityDestroyEvent, { execution: ExecuteOn.Everywhere })
  onDestroy() {
    // Clean up
    this.isInitialized = false;
  }
}

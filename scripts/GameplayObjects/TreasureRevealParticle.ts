/**
 * TreasureRevealParticle - Mesh-based particle for treasure reveal/collection effects
 * 
 * Component Attachment: TreasureRevealParticle template entity (spawned at runtime)
 * Component Networking: Local (visual effect only, spawned LocalOnly)
 * Component Ownership: Player (spawned by player, exists only on that client)
 * 
 * This script animates sparkle/burst particles that radiate outward from treasures
 * during reveal and collection. Similar to DirtChunk but with different motion
 * (sparkles rise and fade, collection particles curve toward player).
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
  Color,
  Quaternion,
} from 'meta/worlds';
import { ColorComponent } from 'meta/renderer';

// ============================================================================
// Enums
// ============================================================================

/**
 * Types of particle behavior
 */
export enum TreasureParticleType {
  RevealBurst = 0,      // Explodes outward and upward during treasure reveal
  RevealSparkle = 1,    // Gentle rising sparkle around revealed treasure
  CollectionTrail = 2,  // Curves toward player during collection
}

// ============================================================================
// Component
// ============================================================================

@component({
  description: 'Animated particle for treasure reveal and collection effects'
})
export class TreasureRevealParticle extends Component {
  // -------------------------------------------------------------------------
  // Local State (not networked - this is a local visual effect)
  // -------------------------------------------------------------------------
  
  private transform: Maybe<TransformComponent> = null;
  private colorComponent: Maybe<ColorComponent> = null;
  
  /** Current velocity of the particle */
  private velocity: Vec3 = Vec3.zero;
  
  /** Time when this particle should be destroyed */
  private destroyTime: number = 0;
  
  /** How long the particle lives in seconds */
  private lifetime: number = 0.5;
  
  /** Starting time for interpolation */
  private startTime: number = 0;
  
  /** Gravity to apply (negative = rises, positive = falls) */
  private gravity: number = -2;
  
  /** Has the particle been initialized? */
  private isInitialized: boolean = false;
  
  /** Type of particle behavior */
  private particleType: TreasureParticleType = TreasureParticleType.RevealBurst;
  
  /** Target position for collection particles */
  private targetPosition: Vec3 = Vec3.zero;
  
  /** Starting position for collection particles */
  private startPosition: Vec3 = Vec3.zero;
  
  /** Starting scale */
  private startScale: number = 1.0;
  
  /** Initial color for fading */
  private initialColor: Color = new Color(1, 0.84, 0, 1); // Gold default
  
  /** Spin speed (degrees per second) */
  private spinSpeed: number = 360;
  
  /** Current rotation */
  private currentRotation: number = 0;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    this.transform = this.entity.getComponent(TransformComponent);
    
    // Get color component from Visuals child entity
    const visualsChildren = this.entity.findChildrenWithName('Visuals', false);
    if (visualsChildren.length > 0) {
      this.colorComponent = visualsChildren[0].getComponent(ColorComponent);
    }
  }

  /**
   * Initialize a reveal burst particle (explodes outward/upward).
   * 
   * @param velocity - Initial velocity vector
   * @param lifetime - How long the particle lives
   * @param color - Color for the particle (matches treasure type)
   */
  public InitializeRevealBurst(velocity: Vec3, lifetime: number = 0.5, color: Color = new Color(1, 0.84, 0, 1)): void {
    this.velocity = velocity;
    this.lifetime = lifetime;
    this.particleType = TreasureParticleType.RevealBurst;
    this.gravity = 8; // Falls down like DirtChunk
    this.initialColor = color;
    this.spinSpeed = 400 + Math.random() * 200;
    this.startScale = 0.6 + Math.random() * 0.4;
    
    const currentTime = WorldService.get().getWorldTime();
    this.startTime = currentTime;
    this.destroyTime = currentTime + lifetime;
    
    if (this.transform) {
      this.startPosition = this.transform.worldPosition;
      this.transform.localScale = new Vec3(this.startScale, this.startScale, this.startScale);
    }
    
    if (this.colorComponent) {
      this.colorComponent.color = color;
    }
    
    this.isInitialized = true;
  }

  /**
   * Initialize a sparkle particle (gentle rising motion).
   * 
   * @param velocity - Initial velocity vector (mostly upward)
   * @param lifetime - How long the particle lives
   * @param color - Color for the particle
   */
  public InitializeSparkle(velocity: Vec3, lifetime: number = 0.8, color: Color = new Color(1, 0.84, 0, 1)): void {
    this.velocity = velocity;
    this.lifetime = lifetime;
    this.particleType = TreasureParticleType.RevealSparkle;
    this.gravity = -1; // Slight upward drift
    this.initialColor = color;
    this.spinSpeed = 200 + Math.random() * 100;
    this.startScale = 0.3 + Math.random() * 0.3;
    
    const currentTime = WorldService.get().getWorldTime();
    this.startTime = currentTime;
    this.destroyTime = currentTime + lifetime;
    
    if (this.transform) {
      this.startPosition = this.transform.worldPosition;
      this.transform.localScale = new Vec3(this.startScale, this.startScale, this.startScale);
    }
    
    if (this.colorComponent) {
      this.colorComponent.color = color;
    }
    
    this.isInitialized = true;
  }

  /**
   * Initialize a collection particle that curves toward the player.
   * 
   * @param targetPosition - Where the particle should end up (player position)
   * @param lifetime - How long the collection animation takes
   * @param color - Color for the particle
   */
  public InitializeCollection(targetPosition: Vec3, lifetime: number = 0.35, color: Color = new Color(1, 0.84, 0, 1)): void {
    this.targetPosition = targetPosition;
    this.lifetime = lifetime;
    this.particleType = TreasureParticleType.CollectionTrail;
    this.initialColor = color;
    this.spinSpeed = 720; // Faster spin during collection
    this.startScale = 0.8;
    
    const currentTime = WorldService.get().getWorldTime();
    this.startTime = currentTime;
    this.destroyTime = currentTime + lifetime;
    
    if (this.transform) {
      this.startPosition = this.transform.worldPosition;
      this.transform.localScale = new Vec3(this.startScale, this.startScale, this.startScale);
    }
    
    if (this.colorComponent) {
      this.colorComponent.color = color;
    }
    
    this.isInitialized = true;
  }

  /**
   * Update particle based on its type.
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
    
    // Calculate normalized progress (0 to 1)
    const elapsed = currentTime - this.startTime;
    const progress = Math.min(1, elapsed / this.lifetime);
    
    // Update rotation (spin)
    this.currentRotation += this.spinSpeed * deltaTime;
    
    // Update based on particle type
    switch (this.particleType) {
      case TreasureParticleType.RevealBurst:
        this.updateRevealBurst(deltaTime, progress);
        break;
      case TreasureParticleType.RevealSparkle:
        this.updateSparkle(deltaTime, progress);
        break;
      case TreasureParticleType.CollectionTrail:
        this.updateCollection(progress);
        break;
    }
  }

  /**
   * Update reveal burst particle - flies outward and falls with gravity.
   */
  private updateRevealBurst(deltaTime: number, progress: number): void {
    if (!this.transform) return;
    
    // Apply gravity
    this.velocity = new Vec3(
      this.velocity.x * 0.98, // Air resistance
      this.velocity.y - this.gravity * deltaTime,
      this.velocity.z * 0.98
    );
    
    // Update position
    const currentPos = this.transform.worldPosition;
    this.transform.worldPosition = currentPos.add(this.velocity.mul(deltaTime));
    
    // Scale down as it ages
    const scale = this.startScale * (1 - progress * 0.7);
    this.transform.localScale = new Vec3(scale, scale, scale);
    
    // Rotate
    this.transform.localRotation = Quaternion.fromEuler(new Vec3(this.currentRotation * 0.5, this.currentRotation, 0));
  }

  /**
   * Update sparkle particle - drifts upward and fades.
   */
  private updateSparkle(deltaTime: number, progress: number): void {
    if (!this.transform) return;
    
    // Apply slight upward drift
    this.velocity = new Vec3(
      this.velocity.x * 0.95,
      this.velocity.y - this.gravity * deltaTime,
      this.velocity.z * 0.95
    );
    
    // Update position
    const currentPos = this.transform.worldPosition;
    this.transform.worldPosition = currentPos.add(this.velocity.mul(deltaTime));
    
    // Scale down with fade curve (faster at end)
    const fadeProgress = progress * progress; // Ease-in fade
    const scale = this.startScale * (1 - fadeProgress * 0.8);
    this.transform.localScale = new Vec3(scale, scale, scale);
    
    // Rotate
    this.transform.localRotation = Quaternion.fromEuler(new Vec3(0, this.currentRotation, 0));
  }

  /**
   * Update collection particle - curves toward player with acceleration.
   */
  private updateCollection(progress: number): void {
    if (!this.transform) return;
    
    // Ease-in curve for acceleration toward player
    const easedProgress = progress * progress * progress; // Cubic ease-in
    
    // Calculate curved path (arc upward then toward target)
    const arcHeight = 0.5 * (1 - Math.abs(progress - 0.3) / 0.7); // Peak arc at 30% progress
    const basePos = Vec3.lerp(this.startPosition, this.targetPosition, easedProgress);
    const arcOffset = new Vec3(0, arcHeight, 0);
    
    this.transform.worldPosition = basePos.add(arcOffset);
    
    // Scale down as it approaches player
    const scale = this.startScale * (1 - easedProgress * 0.9);
    this.transform.localScale = new Vec3(scale, scale, scale);
    
    // Faster spin as it gets closer
    const spinMultiplier = 1 + easedProgress * 3;
    this.transform.localRotation = Quaternion.fromEuler(new Vec3(this.currentRotation * spinMultiplier, this.currentRotation * spinMultiplier * 0.7, 0));
  }

  @subscribe(OnEntityDestroyEvent, { execution: ExecuteOn.Everywhere })
  onDestroy() {
    this.isInitialized = false;
  }
}

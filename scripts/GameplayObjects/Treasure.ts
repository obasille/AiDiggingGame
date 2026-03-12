/**
 * Treasure - Base component for all treasure types in the digging game
 * 
 * Component Attachment: Treasure template entities (CoinTreasure, GemTreasure, GoldenChaliceTreasure)
 * Component Networking: Networked (treasures must be synced across clients)
 * Component Ownership: Server (server spawns and owns treasures)
 * 
 * This component handles:
 * - Treasure state (buried vs revealed vs collected)
 * - Point value based on treasure type
 * - Visual feedback (hover/bob animation when revealed)
 * - Reveal animation (pop-up, scale bounce, spin)
 * - Collection proximity detection and magnetic collection animation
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
  property,
  Vec3,
  WorldService,
  NetworkingService,
  Quaternion,
  lerp,
  EntityService,
  NetworkMode,
  TemplateAsset,
  Color,
} from 'meta/worlds';
import type { Entity } from 'meta/worlds';
import { PhysicsBodyComponent } from 'meta/physics';
import { MeshComponent } from 'meta/renderer';
import { TreasureRevealParticle } from './TreasureRevealParticle';
import { TreasureCollectionManager } from './TreasureCollectionManager';
import {
  TreasureType,
  TreasureState,
  TreasureRevealRequest,
  TreasureRevealRequestPayload,
  TreasureCollectedEvent,
  TreasureCollectedPayload,
} from './TreasureEvents';

// Re-export enums for convenience
export { TreasureType, TreasureState, TreasureRevealRequest };

// ============================================================================
// Constants (module scope to avoid @serializable issues)
// ============================================================================

/** Point values for each treasure type */
const TREASURE_POINT_VALUES: Record<TreasureType, number> = {
  [TreasureType.Coin]: 10,
  [TreasureType.Gem]: 50,
  [TreasureType.GoldenChalice]: 200,
};

/** Spawn weight percentages for weighted random selection */
const TREASURE_SPAWN_WEIGHTS: Record<TreasureType, number> = {
  [TreasureType.Coin]: 60,        // 60% chance
  [TreasureType.Gem]: 30,         // 30% chance
  [TreasureType.GoldenChalice]: 10, // 10% chance
};

/** Colors for each treasure type (for particles) */
const TREASURE_COLORS: Record<TreasureType, Color> = {
  [TreasureType.Coin]: new Color(1, 0.84, 0, 1),         // Gold
  [TreasureType.Gem]: new Color(0.5, 0.8, 1, 1),         // Light blue/diamond
  [TreasureType.GoldenChalice]: new Color(1, 0.65, 0, 1), // Orange-gold
};

// ============================================================================
// Component
// ============================================================================

@component({
  description: 'Treasure item that can be discovered by digging and collected for points'
})
export class Treasure extends Component {
  // -------------------------------------------------------------------------
  // Configurable Properties
  // -------------------------------------------------------------------------
  
  /** The type of treasure (determines point value) */
  @property()
  treasureType: TreasureType = TreasureType.Coin;
  
  /** Current state of the treasure */
  @property()
  treasureState: TreasureState = TreasureState.Buried;
  
  /** Whether this treasure has been revealed (legacy, use treasureState instead) */
  @property()
  isRevealed: boolean = false;
  
  /** How far below ground the treasure is buried (negative Y offset) */
  @property({ isNetworked: false })
  buriedDepth: number = -0.3;
  
  /** How high above ground revealed treasures float */
  @property({ isNetworked: false })
  revealedHeight: number = 0.5;
  
  /** Speed of the hover bob animation */
  @property({ isNetworked: false })
  bobSpeed: number = 2.5;
  
  /** Amplitude of the hover bob animation */
  @property({ isNetworked: false })
  bobAmplitude: number = 0.12;
  
  /** Speed of rotation (degrees per second) */
  @property({ isNetworked: false })
  rotationSpeed: number = 60;
  
  /** Template for reveal burst particles */
  @property()
  revealParticleTemplate: Maybe<TemplateAsset> = null;
  
  /** Number of particles to spawn during reveal */
  @property({ isNetworked: false })
  revealParticleCount: number = 10;
  
  /** Distance at which auto-collection triggers */
  @property({ isNetworked: false })
  collectionRadius: number = 1.5;
  
  /** Duration of the collection animation (seconds) */
  @property({ isNetworked: false })
  collectionDuration: number = 0.35;
  
  // -------------------------------------------------------------------------
  // Reveal Animation Parameters
  // -------------------------------------------------------------------------
  
  /** Duration of the pop-up reveal animation (seconds) */
  private readonly revealDuration: number = 0.35;
  
  /** Peak height during reveal bounce */
  private readonly revealPeakHeight: number = 0.8;
  
  /** Scale overshoot during reveal (1.2 = 120% size) */
  private readonly revealScaleOvershoot: number = 1.25;
  
  // -------------------------------------------------------------------------
  // Local State
  // -------------------------------------------------------------------------
  
  private transform: Maybe<TransformComponent> = null;
  private physicsBody: Maybe<PhysicsBodyComponent> = null;
  private meshComponent: Maybe<MeshComponent> = null;
  
  /** Base position for animation (set when revealed) */
  private basePosition: Vec3 = Vec3.zero;
  
  /** Time tracking for bob animation */
  private animationTime: number = 0;
  
  /** Current rotation for spin animation */
  private currentRotationY: number = 0;
  
  /** Spawn X/Z position (Y will be adjusted based on state) */
  private spawnX: number = 0;
  private spawnZ: number = 0;
  
  /** Time when reveal animation started */
  private revealStartTime: number = 0;
  
  /** Starting position for animations */
  private animStartPosition: Vec3 = Vec3.zero;
  
  /** Starting scale for animations */
  private animStartScale: number = 0.3;
  
  /** Collection animation state */
  private collectionStartTime: number = 0;
  private collectionTargetEntity: Maybe<Entity> = null;
  private collectionStartPosition: Vec3 = Vec3.zero;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  /**
   * Initialize component references.
   * Runs on all contexts to set up component references.
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    this.transform = this.entity.getComponent(TransformComponent);
    this.physicsBody = this.entity.getComponent(PhysicsBodyComponent);
    
    // Get mesh component from Visuals child entity
    const visualsChildren = this.entity.findChildrenWithName('Visuals', false);
    if (visualsChildren.length > 0) {
      this.meshComponent = visualsChildren[0].getComponent(MeshComponent);
    }
    
    if (this.transform) {
      const pos = this.transform.worldPosition;
      this.spawnX = pos.x;
      this.spawnZ = pos.z;
      this.basePosition = pos;
      
      // If revealed, set the base position for animation
      if (this.isRevealed || this.treasureState === TreasureState.Hovering) {
        this.basePosition = new Vec3(this.spawnX, this.revealedHeight, this.spawnZ);
      }
    }
  }

  /**
   * Called after runtime spawning to initialize the treasure.
   * Sets the spawn position and whether it's revealed.
   * 
   * @param spawnX - X position where treasure spawns
   * @param spawnZ - Z position where treasure spawns
   * @param treasureType - The type of treasure
   */
  public InitializeSpawn(spawnX: number, spawnZ: number, treasureType: TreasureType): void {
    this.spawnX = spawnX;
    this.spawnZ = spawnZ;
    
    // Only server can set properties
    if (NetworkingService.get().isServerContext()) {
      this.treasureType = treasureType;
      this.isRevealed = false;
      this.treasureState = TreasureState.Buried;
    }
    
    // Position treasure buried underground
    if (this.transform) {
      this.transform.worldPosition = new Vec3(spawnX, this.buriedDepth, spawnZ);
      this.transform.localScale = new Vec3(1, 1, 1);
      this.basePosition = this.transform.worldPosition;
    }
  }

  /**
   * Get the point value of this treasure based on its type.
   */
  public getPointValue(): number {
    return TREASURE_POINT_VALUES[this.treasureType] ?? 10;
  }

  /**
   * Get the treasure type.
   */
  public getTreasureType(): TreasureType {
    return this.treasureType;
  }

  /**
   * Get the current state of the treasure.
   */
  public getState(): TreasureState {
    return this.treasureState;
  }

  /**
   * Check if this treasure can be revealed (still buried).
   */
  public canReveal(): boolean {
    return this.treasureState === TreasureState.Buried;
  }

  /**
   * Get the color associated with this treasure type.
   */
  public getColor(): Color {
    return TREASURE_COLORS[this.treasureType] ?? TREASURE_COLORS[TreasureType.Coin];
  }

  /**
   * Static helper to select a random treasure type based on spawn weights.
   */
  public static selectRandomTreasureType(): TreasureType {
    const roll = Math.random() * 100;
    
    if (roll < TREASURE_SPAWN_WEIGHTS[TreasureType.GoldenChalice]) {
      return TreasureType.GoldenChalice; // 0-10%
    } else if (roll < TREASURE_SPAWN_WEIGHTS[TreasureType.GoldenChalice] + TREASURE_SPAWN_WEIGHTS[TreasureType.Gem]) {
      return TreasureType.Gem; // 10-40%
    } else {
      return TreasureType.Coin; // 40-100%
    }
  }

  /**
   * Handle reveal request from player.
   * This is called when a player digs near this treasure.
   * Runs on owner (server) since treasures are server-owned.
   */
  @subscribe(TreasureRevealRequest, { execution: ExecuteOn.Owner })
  onRevealRequest(payload: TreasureRevealRequestPayload): void {
    // Only process on server (owner)
    if (!NetworkingService.get().isServerContext()) {
      return;
    }
    
    if (!this.canReveal()) {
      return;
    }
    
    // Start reveal
    this.startReveal();
  }

  /**
   * Start the reveal animation sequence.
   * Called on server when a player digs near the treasure.
   */
  public startReveal(): void {
    if (this.treasureState !== TreasureState.Buried) {
      return;
    }
    
    // Only server can change state
    if (this.entity.isOwned()) {
      this.treasureState = TreasureState.Revealing;
      this.isRevealed = true;
    }
    
    // Store animation start state
    this.revealStartTime = WorldService.get().getWorldTime();
    this.animStartPosition = this.transform?.worldPosition ?? new Vec3(this.spawnX, this.buriedDepth, this.spawnZ);
    this.animStartScale = 0.3;
    
    console.log(`Treasure revealed at (${this.spawnX}, ${this.spawnZ})!`);
  }

  /**
   * Spawn reveal VFX (called by PlayerDigController on the client).
   */
  public spawnRevealVFX(): void {
    if (!this.revealParticleTemplate || !this.transform) {
      return;
    }
    
    const pos = this.transform.worldPosition;
    const color = this.getColor();
    
    // Spawn burst particles
    for (let i = 0; i < this.revealParticleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const upwardSpeed = 3 + Math.random() * 2;
      const outwardSpeed = 1.5 + Math.random() * 1.5;
      
      const velocity = new Vec3(
        Math.cos(angle) * outwardSpeed,
        upwardSpeed,
        Math.sin(angle) * outwardSpeed
      );
      
      const spawnOffset = new Vec3(
        (Math.random() - 0.5) * 0.3,
        0.1,
        (Math.random() - 0.5) * 0.3
      );
      
      WorldService.get().spawnTemplate({
        templateAsset: this.revealParticleTemplate,
        networkMode: NetworkMode.LocalOnly,
        position: pos.add(spawnOffset),
        rotation: Quaternion.identity,
      }).then((entity: Entity) => {
        const particle = entity.getComponent(TreasureRevealParticle);
        if (particle) {
          particle.InitializeRevealBurst(velocity, 0.5, color);
        }
      }).catch(error => {
        console.error('Treasure: Error spawning reveal particle', error);
      });
    }
  }

  /**
   * Update loop - handles all treasure animations.
   * Animation runs on all clients for smooth visuals.
   */
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(params: OnWorldUpdateEventPayload) {
    if (!this.transform) {
      return;
    }
    
    const currentTime = WorldService.get().getWorldTime();
    const deltaTime = params.deltaTime;
    
    switch (this.treasureState) {
      case TreasureState.Buried:
        // Do nothing - treasure is hidden
        break;
        
      case TreasureState.Revealing:
        this.updateRevealAnimation(currentTime);
        break;
        
      case TreasureState.Hovering:
        this.updateHoverAnimation(currentTime, deltaTime);
        this.checkForCollection();
        break;
        
      case TreasureState.Collecting:
        this.updateCollectionAnimation(currentTime);
        break;
        
      case TreasureState.Collected:
        // About to be destroyed
        break;
    }
  }

  /**
   * Update the reveal pop-up animation.
   * Treasure springs up from ground with bounce and scale.
   */
  private updateRevealAnimation(currentTime: number): void {
    if (!this.transform) return;
    
    const elapsed = currentTime - this.revealStartTime;
    const progress = Math.min(1, elapsed / this.revealDuration);
    
    // Position: Rise from buried to revealed height with overshoot
    const targetY = this.revealedHeight;
    const peakY = this.revealPeakHeight;
    
    // Use bounce easing for Y position (springs up then settles)
    let currentY: number;
    if (progress < 0.6) {
      // Rising phase - overshoot
      const riseProgress = progress / 0.6;
      const easedRise = this.easeOutQuad(riseProgress);
      currentY = lerp(this.buriedDepth, peakY, easedRise);
    } else {
      // Settling phase - come back down to hover height
      const settleProgress = (progress - 0.6) / 0.4;
      const easedSettle = this.easeOutBounce(settleProgress);
      currentY = lerp(peakY, targetY, easedSettle);
    }
    
    // Scale: 0.3 -> 1.25 -> 1.0 (overshoot then settle)
    let currentScale: number;
    if (progress < 0.5) {
      // Growing phase
      const growProgress = progress / 0.5;
      const easedGrow = this.easeOutQuad(growProgress);
      currentScale = lerp(this.animStartScale, this.revealScaleOvershoot, easedGrow);
    } else {
      // Settling phase
      const settleProgress = (progress - 0.5) / 0.5;
      const easedSettle = this.easeOutQuad(settleProgress);
      currentScale = lerp(this.revealScaleOvershoot, 1.0, easedSettle);
    }
    
    // Rotation: Spin during reveal
    const spinAmount = progress * 360 * 1.5; // 1.5 full rotations
    this.currentRotationY = spinAmount;
    
    // Apply transforms only if we own the entity
    if (this.entity.isOwned()) {
      this.transform.worldPosition = new Vec3(this.spawnX, currentY, this.spawnZ);
      this.transform.localScale = new Vec3(currentScale, currentScale, currentScale);
      this.transform.localRotation = Quaternion.fromEuler(new Vec3(0, this.currentRotationY, 0));
    }
    
    // Check if animation is complete
    if (progress >= 1) {
      if (this.entity.isOwned()) {
        this.treasureState = TreasureState.Hovering;
      }
      this.basePosition = new Vec3(this.spawnX, this.revealedHeight, this.spawnZ);
      this.animationTime = 0;
    }
  }

  /**
   * Update the hover/bob animation for revealed treasures.
   */
  private updateHoverAnimation(currentTime: number, deltaTime: number): void {
    if (!this.transform) return;
    
    // Update animation time
    this.animationTime += deltaTime * this.bobSpeed;
    
    // Calculate bob offset (sine wave)
    const bobOffset = Math.sin(this.animationTime) * this.bobAmplitude;
    
    // Update rotation
    this.currentRotationY += this.rotationSpeed * deltaTime;
    if (this.currentRotationY >= 360) {
      this.currentRotationY -= 360;
    }
    
    // Only modify transform if we own this entity
    if (this.entity.isOwned()) {
      // Apply position with bob
      this.transform.worldPosition = new Vec3(
        this.basePosition.x,
        this.basePosition.y + bobOffset,
        this.basePosition.z
      );
      
      // Apply rotation
      this.transform.localRotation = Quaternion.fromEuler(new Vec3(0, this.currentRotationY, 0));
    }
  }

  /**
   * Check if any player is close enough to collect this treasure.
   * Runs on server only (treasures are server-owned).
   */
  private checkForCollection(): void {
    // Only check on server
    if (!NetworkingService.get().isServerContext()) {
      return;
    }
    
    if (!this.transform) return;
    
    const treasurePos = this.transform.worldPosition;
    
    // Find all players by looking for TreasureCollectionManager components
    const players = EntityService.findEntitiesWithComponent(TreasureCollectionManager);
    
    for (const player of players) {
      const playerTransform = player.getComponent(TransformComponent);
      if (!playerTransform) continue;
      
      const playerPos = playerTransform.worldPosition;
      
      // Calculate horizontal distance (ignore Y for proximity check)
      const dx = playerPos.x - treasurePos.x;
      const dz = playerPos.z - treasurePos.z;
      const horizontalDist = Math.sqrt(dx * dx + dz * dz);
      
      if (horizontalDist <= this.collectionRadius) {
        // Start collection!
        this.startCollection(player);
        return;
      }
    }
  }

  /**
   * Start the collection animation toward the collecting player.
   */
  private startCollection(collectingPlayer: Entity): void {
    if (this.treasureState !== TreasureState.Hovering) {
      return;
    }
    
    // Only server can change state
    if (this.entity.isOwned()) {
      this.treasureState = TreasureState.Collecting;
    }
    
    this.collectionTargetEntity = collectingPlayer;
    this.collectionStartTime = WorldService.get().getWorldTime();
    this.collectionStartPosition = this.transform?.worldPosition ?? Vec3.zero;
    
    console.log(`Treasure collection started! Player collecting ${this.getPointValue()} points`);
  }

  /**
   * Update the collection animation (treasure flies toward player).
   */
  private updateCollectionAnimation(currentTime: number): void {
    if (!this.transform || !this.collectionTargetEntity) return;
    
    const elapsed = currentTime - this.collectionStartTime;
    const progress = Math.min(1, elapsed / this.collectionDuration);
    
    // Get current player position
    const playerTransform = this.collectionTargetEntity.getComponent(TransformComponent);
    if (!playerTransform) {
      // Player might have left - just complete collection
      this.completeCollection();
      return;
    }
    
    const targetPos = playerTransform.worldPosition.add(new Vec3(0, 0.8, 0)); // Aim for chest height
    
    // Ease-in for acceleration toward player
    const easedProgress = this.easeInCubic(progress);
    
    // Arc path: rise in first half, descend in second half
    const arcHeight = 0.6 * Math.sin(progress * Math.PI);
    
    // Interpolate position along curved path
    const basePos = Vec3.lerp(this.collectionStartPosition, targetPos, easedProgress);
    const currentPos = new Vec3(basePos.x, basePos.y + arcHeight, basePos.z);
    
    // Scale down as it approaches (1.0 -> 0.2)
    const currentScale = lerp(1.0, 0.2, easedProgress);
    
    // Spin faster as it approaches
    const spinSpeed = 720 * (1 + easedProgress * 2);
    this.currentRotationY += spinSpeed * (1 / 60); // Approximate per frame
    
    // Apply transforms only if we own the entity
    if (this.entity.isOwned()) {
      this.transform.worldPosition = currentPos;
      this.transform.localScale = new Vec3(currentScale, currentScale, currentScale);
      this.transform.localRotation = Quaternion.fromEuler(new Vec3(this.currentRotationY * 0.3, this.currentRotationY, 0));
    }
    
    // Check if animation complete
    if (progress >= 1) {
      this.completeCollection();
    }
  }

  /**
   * Complete the collection - award points and destroy treasure.
   */
  private completeCollection(): void {
    if (!this.collectionTargetEntity) return;
    
    // Only process on server
    if (!NetworkingService.get().isServerContext()) {
      return;
    }
    
    // Send collection event to the player
    const pos = this.transform?.worldPosition ?? Vec3.zero;
    this.collectionTargetEntity.sendEventToOwner(TreasureCollectedEvent, {
      points: this.getPointValue(),
      treasureType: this.treasureType,
      collectionPositionX: pos.x,
      collectionPositionY: pos.y,
      collectionPositionZ: pos.z,
    } as TreasureCollectedPayload);
    
    // Mark as collected and destroy
    if (this.entity.isOwned()) {
      this.treasureState = TreasureState.Collected;
    }
    
    console.log(`Treasure collected! Awarding ${this.getPointValue()} points`);
    
    // Destroy the treasure entity
    this.entity.destroy();
  }

  // -------------------------------------------------------------------------
  // Easing Functions
  // -------------------------------------------------------------------------
  
  private easeOutQuad(t: number): number {
    return 1 - (1 - t) * (1 - t);
  }
  
  private easeOutBack(t: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  
  private easeOutBounce(t: number): number {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  }
  
  private easeInCubic(t: number): number {
    return t * t * t;
  }

  @subscribe(OnEntityDestroyEvent, { execution: ExecuteOn.Everywhere })
  onDestroy() {
    // Cleanup if needed
    this.collectionTargetEntity = null;
  }
}

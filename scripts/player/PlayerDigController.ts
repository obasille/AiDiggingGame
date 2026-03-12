/**
 * PlayerDigController - Handles digging mechanic for Shovel Up! style game
 * 
 * Component Attachment: Player entity (via player.hstf template)
 * Component Networking: Networked (dig actions need to spawn networked holes)
 * Component Ownership: Player (client-owned, executes dig on owner)
 * 
 * This script listens for dig button presses from the UI, enforces cooldown timing,
 * spawns ground hole templates at the player's position, and checks for nearby
 * treasures to reveal. Also spawns dirt chunk visual effects for satisfying feedback.
 */

import {
  Component,
  component,
  property,
  subscribe,
  ExecuteOn,
  OnEntityStartEvent,
  OnWorldUpdateEvent,
  OnWorldUpdateEventPayload,
  TransformComponent,
  Vec3,
  Quaternion,
  WorldService,
  NetworkMode,
  PlayerService,
  LocalEvent,
  TemplateAsset,
  EventService,
  EntityService,
  Color,
} from 'meta/worlds';
import type { Maybe, Entity } from 'meta/worlds';
import { DirtChunk } from '../GameplayObjects/DirtChunk';
import { Treasure } from '../GameplayObjects/Treasure';
import { TreasureRevealRequest, TreasureState } from '../GameplayObjects/TreasureEvents';
import { TreasureRevealParticle } from '../GameplayObjects/TreasureRevealParticle';

// ============================================================================
// Events - Local events for UI communication
// ============================================================================

/**
 * Event payload for dig button press from UI
 */
export class PlayerDigButtonPressedPayload {}

/**
 * Local event fired when the dig button is pressed in the HUD
 * The UI ViewModel will send this event, and this controller subscribes to it.
 */
export const PlayerDigButtonPressed = new LocalEvent(
  'PlayerDigButtonPressedEvent',
  PlayerDigButtonPressedPayload
);

/**
 * Event payload for cooldown state changes (for UI feedback)
 */
export class PlayerDigCooldownChangedPayload {
  public readonly isOnCooldown: boolean = false;
  public readonly cooldownProgress: number = 0; // 0 to 1, where 1 = ready
}

/**
 * Local event fired when cooldown state changes (for UI to update button state)
 */
export const PlayerDigCooldownChanged = new LocalEvent(
  'PlayerDigCooldownChangedEvent',
  PlayerDigCooldownChangedPayload
);

// ============================================================================
// Component
// ============================================================================

@component({
  description: 'Handles digging mechanic - spawns holes, detects treasures, with cooldown'
})
export class PlayerDigController extends Component {
  // -------------------------------------------------------------------------
  // Configurable Properties
  // -------------------------------------------------------------------------
  
  /** Time in seconds between allowed digs */
  @property({ isNetworked: false })
  digCooldown: number = 0.4;
  
  /** Vertical offset for hole spawn position (negative = below ground) */
  @property({ isNetworked: false })
  holeSpawnYOffset: number = -0.05;
  
  /** Template for the ground hole to spawn */
  @property()
  groundHoleTemplate: Maybe<TemplateAsset> = null;
  
  /** Template for dirt chunk particles (mesh-based visual effect) */
  @property()
  dirtChunkTemplate: Maybe<TemplateAsset> = null;
  
  /** Template for treasure reveal particles */
  @property()
  treasureParticleTemplate: Maybe<TemplateAsset> = null;
  
  /** Number of dirt chunks to spawn per dig (4-6 recommended) */
  @property({ isNetworked: false })
  dirtChunkCount: number = 5;
  
  /** Base upward velocity for dirt chunks */
  @property({ isNetworked: false })
  dirtChunkUpwardSpeed: number = 4;
  
  /** Outward spread velocity for dirt chunks */
  @property({ isNetworked: false })
  dirtChunkSpreadSpeed: number = 2;
  
  /** Radius to check for treasures when digging */
  @property({ isNetworked: false })
  treasureDetectionRadius: number = 2.0;
  
  /** Extra dirt chunks to spawn when treasure found (2-3x normal) */
  @property({ isNetworked: false })
  treasureRevealExtraDirtCount: number = 8;
  
  /** Extra upward velocity for treasure reveal dirt burst */
  @property({ isNetworked: false })
  treasureRevealDirtBoost: number = 1.5;
  
  // -------------------------------------------------------------------------
  // Local State
  // -------------------------------------------------------------------------
  
  private transform: Maybe<TransformComponent> = null;
  private nextDigTime: number = 0;
  private lastCooldownState: boolean = false;
  private isInitialized: boolean = false;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  /**
   * Initialize component references on entity start.
   * Runs on Owner (player client) since dig actions are client-initiated.
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart(): void {
    // Only initialize for the local player
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    this.transform = this.entity.getComponent(TransformComponent);
    if (!this.transform) {
      console.error('PlayerDigController: No TransformComponent found on entity!');
      return;
    }
    
    this.isInitialized = true;
    
    // Initial cooldown state broadcast
    this.sendLocalEvent(PlayerDigCooldownChanged, {
      isOnCooldown: false,
      cooldownProgress: 1
    });
  }
  
  /**
   * Handle dig button press from UI.
   * This event is sent by the HUD ViewModel when the dig button is pressed.
   * Runs on Owner (player client) because UI interactions are local.
   */
  @subscribe(PlayerDigButtonPressed, { execution: ExecuteOn.Everywhere })
  onDigButtonPressed(): void {
    // Only process on local player
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    this.tryDig();
  }
  
  /**
   * Update loop for cooldown progress tracking.
   * Broadcasts cooldown state changes to UI.
   */
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(params: OnWorldUpdateEventPayload): void {
    if (!this.isInitialized) {
      return;
    }
    
    // Only run cooldown UI updates on local player
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    const currentTime = WorldService.get().getWorldTime();
    const isOnCooldown = currentTime < this.nextDigTime;
    
    // Calculate cooldown progress (1 = ready, 0 = just dug)
    let cooldownProgress = 1;
    if (isOnCooldown) {
      const elapsed = this.digCooldown - (this.nextDigTime - currentTime);
      cooldownProgress = Math.min(1, Math.max(0, elapsed / this.digCooldown));
    }
    
    // Broadcast state change when cooldown state changes (ready <-> on cooldown)
    if (isOnCooldown !== this.lastCooldownState) {
      this.lastCooldownState = isOnCooldown;
      this.sendLocalEvent(PlayerDigCooldownChanged, {
        isOnCooldown: isOnCooldown,
        cooldownProgress: cooldownProgress
      });
    }
  }
  
  // -------------------------------------------------------------------------
  // Dig Logic
  // -------------------------------------------------------------------------
  
  /**
   * Attempt to perform a dig action.
   * Checks cooldown, spawns hole template, checks for treasures, and triggers VFX.
   */
  private tryDig(): void {
    if (!this.transform) {
      return;
    }
    
    const currentTime = WorldService.get().getWorldTime();
    
    // Check cooldown
    if (currentTime < this.nextDigTime) {
      // Still on cooldown - can't dig yet
      return;
    }
    
    // Set cooldown for next dig
    this.nextDigTime = currentTime + this.digCooldown;
    this.lastCooldownState = true;
    
    // Broadcast cooldown started
    EventService.sendLocally(PlayerDigCooldownChanged, {
      isOnCooldown: true,
      cooldownProgress: 0
    });
    
    // Calculate spawn position (at player's feet, slightly below ground)
    const playerPos = this.transform.worldPosition;
    const digPosition = new Vec3(
      playerPos.x,
      this.holeSpawnYOffset, // Spawn at ground level (y=0) with offset
      playerPos.z
    );
    
    // Check for nearby treasures BEFORE spawning hole
    const foundTreasure = this.checkForTreasures(digPosition);
    
    // Spawn the ground hole template
    this.spawnGroundHole(digPosition);
    
    // Spawn VFX (more particles if treasure found)
    if (foundTreasure) {
      this.spawnTreasureRevealVfx(digPosition, foundTreasure);
    } else {
      this.spawnDigVfx(digPosition);
    }
  }
  
  /**
   * Check for buried treasures near the dig position.
   * If found, trigger reveal on the closest one.
   * Returns the treasure entity if found, null otherwise.
   */
  private checkForTreasures(digPosition: Vec3): Maybe<Entity> {
    // Find all treasure entities
    const treasures = EntityService.findEntitiesWithComponent(Treasure);
    
    let closestTreasure: Maybe<Entity> = null;
    let closestDistance = this.treasureDetectionRadius;
    
    for (const treasureEntity of treasures) {
      const treasure = treasureEntity.getComponent(Treasure);
      if (!treasure) continue;
      
      // Only check buried treasures
      if (!treasure.canReveal()) continue;
      
      const treasureTransform = treasureEntity.getComponent(TransformComponent);
      if (!treasureTransform) continue;
      
      const treasurePos = treasureTransform.worldPosition;
      
      // Calculate horizontal distance (ignore Y since treasure is buried)
      const dx = treasurePos.x - digPosition.x;
      const dz = treasurePos.z - digPosition.z;
      const horizontalDist = Math.sqrt(dx * dx + dz * dz);
      
      if (horizontalDist < closestDistance) {
        closestDistance = horizontalDist;
        closestTreasure = treasureEntity;
      }
    }
    
    // If found a treasure, send reveal request
    if (closestTreasure) {
      const treasure = closestTreasure.getComponent(Treasure);
      if (treasure) {
        // Send network event to treasure owner (server) to reveal it
        closestTreasure.sendEventToOwner(TreasureRevealRequest, {
          diggerEntityId: this.entity.toString()
        });
        
        console.log(`Found treasure at distance ${closestDistance.toFixed(2)}! Sending reveal request.`);
      }
    }
    
    return closestTreasure;
  }
  
  /**
   * Spawn a ground hole at the specified position.
   * Holes are networked so all players can see them.
   */
  private spawnGroundHole(position: Vec3): void {
    if (!this.groundHoleTemplate) {
      console.warn('PlayerDigController: No groundHoleTemplate assigned!');
      return;
    }
    
    // Spawn networked so all players see the holes
    WorldService.get().spawnTemplate({
      templateAsset: this.groundHoleTemplate,
      networkMode: NetworkMode.Networked,
      position: position,
      rotation: Quaternion.identity,
    }).catch(error => {
      console.error('PlayerDigController: Error spawning ground hole template', error);
    });
  }
  
  /**
   * Spawn normal dirt burst effect at the dig location.
   * Dirt chunks are spawned locally since they're just visual feedback.
   */
  private spawnDigVfx(position: Vec3): void {
    if (!this.dirtChunkTemplate) {
      // No dirt chunk template assigned - skip visual effect
      return;
    }
    
    // Spawn multiple dirt chunks with random velocities
    for (let i = 0; i < this.dirtChunkCount; i++) {
      this.spawnDirtChunk(position, 1.0);
    }
  }
  
  /**
   * Spawn enhanced VFX when treasure is revealed.
   * More particles, higher velocity, plus sparkle particles.
   */
  private spawnTreasureRevealVfx(position: Vec3, treasureEntity: Entity): void {
    const treasure = treasureEntity.getComponent(Treasure);
    const treasureTransform = treasureEntity.getComponent(TransformComponent);
    
    if (!treasureTransform) return;
    
    const treasurePos = treasureTransform.worldPosition;
    const treasureColor = treasure?.getColor() ?? new Color(1, 0.84, 0, 1);
    
    // Spawn extra dirt chunks at treasure location (bigger burst)
    if (this.dirtChunkTemplate) {
      const totalDirt = this.dirtChunkCount + this.treasureRevealExtraDirtCount;
      for (let i = 0; i < totalDirt; i++) {
        // Spawn some at dig position, some at treasure position
        const spawnAtTreasure = i >= this.dirtChunkCount;
        const spawnPos = spawnAtTreasure ? treasurePos : position;
        this.spawnDirtChunk(spawnPos, this.treasureRevealDirtBoost);
      }
    }
    
    // Spawn sparkle particles at treasure location
    if (this.treasureParticleTemplate) {
      this.spawnTreasureSparkles(treasurePos, treasureColor);
    }
    
    // Also trigger the treasure's own reveal VFX
    if (treasure) {
      treasure.spawnRevealVFX();
    }
  }
  
  /**
   * Spawn sparkle particles when treasure is revealed.
   */
  private spawnTreasureSparkles(position: Vec3, color: any): void {
    if (!this.treasureParticleTemplate) return;
    
    const sparkleCount = 8;
    
    for (let i = 0; i < sparkleCount; i++) {
      const angle = (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.3;
      const upwardSpeed = 2 + Math.random() * 2;
      const outwardSpeed = 0.5 + Math.random() * 1.0;
      
      const velocity = new Vec3(
        Math.cos(angle) * outwardSpeed,
        upwardSpeed,
        Math.sin(angle) * outwardSpeed
      );
      
      const spawnOffset = new Vec3(
        (Math.random() - 0.5) * 0.4,
        0.2 + Math.random() * 0.2,
        (Math.random() - 0.5) * 0.4
      );
      
      WorldService.get().spawnTemplate({
        templateAsset: this.treasureParticleTemplate,
        networkMode: NetworkMode.LocalOnly,
        position: position.add(spawnOffset),
        rotation: Quaternion.identity,
      }).then((entity: Entity) => {
        const particle = entity.getComponent(TreasureRevealParticle);
        if (particle) {
          particle.InitializeSparkle(velocity, 0.7, color);
        }
      }).catch(error => {
        console.error('PlayerDigController: Error spawning sparkle particle', error);
      });
    }
  }
  
  /**
   * Spawn a single dirt chunk with randomized velocity.
   * @param basePosition - Position to spawn at
   * @param velocityMultiplier - Multiplier for velocity (>1 for bigger bursts)
   */
  private spawnDirtChunk(basePosition: Vec3, velocityMultiplier: number = 1.0): void {
    if (!this.dirtChunkTemplate) {
      return;
    }
    
    // Calculate random velocity (upward + outward spread)
    const angle = Math.random() * Math.PI * 2; // Random angle around Y axis
    const upwardVelocity = this.dirtChunkUpwardSpeed * (0.8 + Math.random() * 0.4) * velocityMultiplier;
    const spreadVelocity = this.dirtChunkSpreadSpeed * (0.5 + Math.random() * 1.0) * velocityMultiplier;
    
    const velocity = new Vec3(
      Math.cos(angle) * spreadVelocity,
      upwardVelocity,
      Math.sin(angle) * spreadVelocity
    );
    
    // Slight random offset from center
    const spawnOffset = new Vec3(
      (Math.random() - 0.5) * 0.3,
      0.1, // Slightly above ground
      (Math.random() - 0.5) * 0.3
    );
    const spawnPosition = basePosition.add(spawnOffset);
    
    // Spawn the dirt chunk locally (visual effect only)
    WorldService.get().spawnTemplate({
      templateAsset: this.dirtChunkTemplate,
      networkMode: NetworkMode.LocalOnly,
      position: spawnPosition,
      rotation: Quaternion.identity,
    }).then((entity: Entity) => {
      // Initialize the chunk with velocity after spawn
      const chunkComponent = entity.getComponent(DirtChunk);
      if (chunkComponent) {
        chunkComponent.InitializeSpawn(velocity, 0.6); // 0.6 second lifetime
      }
    }).catch(error => {
      console.error('PlayerDigController: Error spawning dirt chunk', error);
    });
  }
}

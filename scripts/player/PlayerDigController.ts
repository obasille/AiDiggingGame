/**
 * PlayerDigController - Handles digging mechanic for Shovel Up! style game
 * 
 * Component Attachment: Player entity (via player.hstf template)
 * Component Networking: Networked (dig actions need to spawn networked holes)
 * Component Ownership: Player (client-owned, executes dig on owner)
 * 
 * This script listens for dig button presses from the UI, enforces cooldown timing,
 * and spawns ground hole templates at the player's position. Also spawns dirt chunk
 * visual effects for satisfying feedback.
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
} from 'meta/worlds';
import type { Maybe, Entity } from 'meta/worlds';
import { DirtChunk } from '../GameplayObjects/DirtChunk';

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
  description: 'Handles digging mechanic - spawns holes on dig button press with cooldown'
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
  
  /** Number of dirt chunks to spawn per dig (4-6 recommended) */
  @property({ isNetworked: false })
  dirtChunkCount: number = 5;
  
  /** Base upward velocity for dirt chunks */
  @property({ isNetworked: false })
  dirtChunkUpwardSpeed: number = 4;
  
  /** Outward spread velocity for dirt chunks */
  @property({ isNetworked: false })
  dirtChunkSpreadSpeed: number = 2;
  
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
   * Checks cooldown, spawns hole template, and triggers VFX.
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
    const spawnPosition = new Vec3(
      playerPos.x,
      this.holeSpawnYOffset, // Spawn at ground level (y=0) with offset
      playerPos.z
    );
    
    // Spawn the ground hole template
    this.spawnGroundHole(spawnPosition);
    
    // Spawn VFX if available
    this.spawnDigVfx(spawnPosition);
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
   * Spawn dirt burst effect at the dig location using mesh-based dirt chunks.
   * Dirt chunks are spawned locally since they're just visual feedback.
   */
  private spawnDigVfx(position: Vec3): void {
    if (!this.dirtChunkTemplate) {
      // No dirt chunk template assigned - skip visual effect
      return;
    }
    
    // Spawn multiple dirt chunks with random velocities
    for (let i = 0; i < this.dirtChunkCount; i++) {
      this.spawnDirtChunk(position);
    }
  }
  
  /**
   * Spawn a single dirt chunk with randomized velocity.
   */
  private spawnDirtChunk(basePosition: Vec3): void {
    if (!this.dirtChunkTemplate) {
      return;
    }
    
    // Calculate random velocity (upward + outward spread)
    const angle = Math.random() * Math.PI * 2; // Random angle around Y axis
    const upwardVelocity = this.dirtChunkUpwardSpeed * (0.8 + Math.random() * 0.4); // 80-120% of base
    const spreadVelocity = this.dirtChunkSpreadSpeed * (0.5 + Math.random() * 1.0); // 50-150% of base
    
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

/**
 * TreasureCollectionManager - Player-attached component for tracking collected treasure points
 * 
 * Component Attachment: Player entity (via player.hstf template)
 * Component Networking: Networked (attached to player, client-owned)
 * Component Ownership: Player (each player has their own score)
 * 
 * This component:
 * - Tracks total points collected by this player
 * - Receives collection events from treasures
 * - Spawns collection VFX at player position
 * - Emits events for UI updates
 */

import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  type Maybe,
  TransformComponent,
  property,
  Vec3,
  PlayerService,
  WorldService,
  NetworkMode,
  TemplateAsset,
  Quaternion,
  Color,
} from 'meta/worlds';
import type { Entity } from 'meta/worlds';
import { TreasureRevealParticle } from './TreasureRevealParticle';
import {
  TreasureType,
  TreasureCollectedEvent,
  TreasureCollectedPayload,
  TreasureScoreChanged,
} from './TreasureEvents';

// ============================================================================
// Color constants for treasure types
// ============================================================================

const TREASURE_COLORS: Record<TreasureType, Color> = {
  [TreasureType.Coin]: new Color(1, 0.84, 0, 1),         // Gold
  [TreasureType.Gem]: new Color(0.5, 0.8, 1, 1),         // Light blue/diamond
  [TreasureType.GoldenChalice]: new Color(1, 0.65, 0, 1), // Orange-gold
};

// ============================================================================
// Component
// ============================================================================

@component({
  description: 'Tracks treasure collection and score for a player'
})
export class TreasureCollectionManager extends Component {
  // -------------------------------------------------------------------------
  // Configurable Properties
  // -------------------------------------------------------------------------
  
  /** Template for collection burst particles */
  @property()
  collectionParticleTemplate: Maybe<TemplateAsset> = null;
  
  /** Number of particles to spawn on collection */
  @property({ isNetworked: false })
  collectionParticleCount: number = 6;
  
  // -------------------------------------------------------------------------
  // Networked Properties
  // -------------------------------------------------------------------------
  
  /** Total score for this player (networked so others can see) */
  @property()
  totalScore: number = 0;
  
  // -------------------------------------------------------------------------
  // Local State
  // -------------------------------------------------------------------------
  
  private transform: Maybe<TransformComponent> = null;
  private isInitialized: boolean = false;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart(): void {
    // Only initialize for the local player
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    this.transform = this.entity.getComponent(TransformComponent);
    this.isInitialized = true;
    
    console.log('TreasureCollectionManager initialized for local player');
  }

  /**
   * Handle treasure collection network event.
   * This event is sent from the treasure (server) to this player when they collect it.
   * Runs on owner (the collecting player's client).
   */
  @subscribe(TreasureCollectedEvent, { execution: ExecuteOn.Owner })
  onTreasureCollected(payload: TreasureCollectedPayload): void {
    if (!this.isInitialized) return;
    
    // Update local score display (the actual score is tracked server-side on the treasure)
    // For now, we'll track it locally since this is single-player focused
    const previousScore = this.totalScore;
    
    // Only modify score if we own this entity
    if (this.entity.isOwned()) {
      this.totalScore += payload.points;
    }
    
    console.log(`Treasure collected! +${payload.points} points. Total: ${this.totalScore}`);
    
    // Spawn collection VFX at player position
    const collectionPos = new Vec3(
      payload.collectionPositionX,
      payload.collectionPositionY,
      payload.collectionPositionZ
    );
    this.spawnCollectionBurst(collectionPos, payload.treasureType);
    
    // Notify UI of score change
    this.sendLocalEvent(TreasureScoreChanged, {
      totalScore: this.totalScore,
      pointsAdded: payload.points
    });
  }

  /**
   * Spawn a burst of particles at the player when treasure is collected.
   */
  private spawnCollectionBurst(fromPosition: Vec3, treasureType: TreasureType): void {
    if (!this.collectionParticleTemplate || !this.transform) {
      return;
    }
    
    const playerPos = this.transform.worldPosition;
    const color = TREASURE_COLORS[treasureType] ?? TREASURE_COLORS[TreasureType.Coin];
    
    // Spawn particles radiating outward from player
    for (let i = 0; i < this.collectionParticleCount; i++) {
      const angle = (i / this.collectionParticleCount) * Math.PI * 2;
      const upwardBias = 0.3 + Math.random() * 0.4;
      
      const velocity = new Vec3(
        Math.cos(angle) * (1.5 + Math.random() * 1.0),
        upwardBias * 3,
        Math.sin(angle) * (1.5 + Math.random() * 1.0)
      );
      
      // Spawn slightly above player
      const spawnPos = new Vec3(
        playerPos.x + (Math.random() - 0.5) * 0.3,
        playerPos.y + 0.5 + Math.random() * 0.3,
        playerPos.z + (Math.random() - 0.5) * 0.3
      );
      
      WorldService.get().spawnTemplate({
        templateAsset: this.collectionParticleTemplate,
        networkMode: NetworkMode.LocalOnly,
        position: spawnPos,
        rotation: Quaternion.identity,
      }).then((entity: Entity) => {
        const particle = entity.getComponent(TreasureRevealParticle);
        if (particle) {
          particle.InitializeRevealBurst(velocity, 0.5, color);
        }
      }).catch(error => {
        console.error('TreasureCollectionManager: Error spawning collection particle', error);
      });
    }
  }

  /**
   * Get the player's current total score.
   */
  public getTotalScore(): number {
    return this.totalScore;
  }
}

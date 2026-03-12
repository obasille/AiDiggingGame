/**
 * TreasureSpawner - Server-side system that spawns treasures at world start
 * 
 * Component Attachment: A server-owned entity in space.hstf (e.g., GameSystems entity)
 * Component Networking: Networked (attached to server-owned entity)
 * Component Ownership: Server (only server spawns treasures)
 * 
 * This component handles:
 * - Spawning treasures randomly across the play area at game start
 * - Weighted random selection of treasure types (60% coin, 30% gem, 10% chalice)
 * - Ensuring minimum distance between spawned treasures
 * - Positioning treasures buried below ground level
 */

import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  type Maybe,
  property,
  Vec3,
  Quaternion,
  WorldService,
  NetworkMode,
  NetworkingService,
  TemplateAsset,
} from 'meta/worlds';
import type { Entity } from 'meta/worlds';
import { Treasure } from './Treasure';
import { TreasureType } from './TreasureEvents';

// ============================================================================
// Component
// ============================================================================

@component({
  description: 'Server-side spawner that creates treasures at world start'
})
export class TreasureSpawner extends Component {
  // -------------------------------------------------------------------------
  // Configurable Properties
  // -------------------------------------------------------------------------
  
  /** Template for Coin treasures (common - 60%) */
  @property()
  coinTemplate: Maybe<TemplateAsset> = null;
  
  /** Template for Gem treasures (uncommon - 30%) */
  @property()
  gemTemplate: Maybe<TemplateAsset> = null;
  
  /** Template for Golden Chalice treasures (rare - 10%) */
  @property()
  goldenChaliceTemplate: Maybe<TemplateAsset> = null;
  
  /** Minimum number of treasures to spawn */
  @property({ isNetworked: false })
  minTreasures: number = 20;
  
  /** Maximum number of treasures to spawn */
  @property({ isNetworked: false })
  maxTreasures: number = 30;
  
  /** Half-width of the spawn area (treasures spawn from -areaSize to +areaSize) */
  @property({ isNetworked: false })
  areaSize: number = 20;
  
  /** Minimum distance between spawned treasures */
  @property({ isNetworked: false })
  minTreasureDistance: number = 3;
  
  /** How far below ground treasures spawn (negative Y) */
  @property({ isNetworked: false })
  buriedDepth: number = -0.3;
  
  /** Minimum distance from world center (avoid spawning at spawn point) */
  @property({ isNetworked: false })
  minDistanceFromCenter: number = 5;
  
  // -------------------------------------------------------------------------
  // Local State
  // -------------------------------------------------------------------------
  
  /** Positions of spawned treasures (for distance checking) */
  private spawnedPositions: Vec3[] = [];
  
  /** Spawned treasure entities */
  private spawnedTreasures: Entity[] = [];
  
  /** Whether spawning has completed */
  private hasSpawned: boolean = false;
  
  // -------------------------------------------------------------------------
  // Lifecycle Events
  // -------------------------------------------------------------------------
  
  /**
   * Initialize and spawn treasures on the server.
   * This script is attached to a server-owned entity, so OnEntityStartEvent with 
   * ExecuteOn.Owner will run on the server.
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Only spawn treasures on the server
    if (!NetworkingService.get().isServerContext()) {
      return;
    }
    
    // Prevent double-spawning
    if (this.hasSpawned) {
      return;
    }
    
    this.hasSpawned = true;
    this.spawnTreasures();
  }

  /**
   * Spawn all treasures for this game session.
   */
  private spawnTreasures(): void {
    // Validate templates are assigned
    if (!this.coinTemplate || !this.gemTemplate || !this.goldenChaliceTemplate) {
      console.error('TreasureSpawner: Missing treasure templates! Assign coinTemplate, gemTemplate, and goldenChaliceTemplate.');
      return;
    }
    
    // Determine how many treasures to spawn
    const treasureCount = Math.floor(
      this.minTreasures + Math.random() * (this.maxTreasures - this.minTreasures + 1)
    );
    
    console.log(`TreasureSpawner: Spawning ${treasureCount} treasures...`);
    
    // Spawn each treasure
    let spawned = 0;
    let attempts = 0;
    const maxAttempts = treasureCount * 10; // Prevent infinite loops
    
    while (spawned < treasureCount && attempts < maxAttempts) {
      attempts++;
      
      // Generate random position
      const position = this.generateRandomPosition();
      
      // Skip if too close to another treasure or center
      if (!this.isValidPosition(position)) {
        continue;
      }
      
      // Select random treasure type based on weights
      const treasureType = Treasure.selectRandomTreasureType();
      
      // Get the appropriate template
      const template = this.getTemplateForType(treasureType);
      if (!template) {
        continue;
      }
      
      // Spawn the treasure
      this.spawnTreasure(position, treasureType, template);
      
      // Record position for distance checking
      this.spawnedPositions.push(position);
      spawned++;
    }
    
    console.log(`TreasureSpawner: Successfully spawned ${spawned} treasures (${attempts} attempts)`);
  }

  /**
   * Generate a random position within the spawn area.
   */
  private generateRandomPosition(): Vec3 {
    const x = (Math.random() * 2 - 1) * this.areaSize;
    const z = (Math.random() * 2 - 1) * this.areaSize;
    return new Vec3(x, this.buriedDepth, z);
  }

  /**
   * Check if a position is valid (not too close to other treasures or center).
   */
  private isValidPosition(position: Vec3): boolean {
    // Check distance from center (avoid spawn point)
    const distFromCenter = Math.sqrt(position.x * position.x + position.z * position.z);
    if (distFromCenter < this.minDistanceFromCenter) {
      return false;
    }
    
    // Check distance from other treasures
    for (const existing of this.spawnedPositions) {
      const dx = position.x - existing.x;
      const dz = position.z - existing.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < this.minTreasureDistance) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Get the template asset for a given treasure type.
   */
  private getTemplateForType(treasureType: TreasureType): Maybe<TemplateAsset> {
    switch (treasureType) {
      case TreasureType.Coin:
        return this.coinTemplate;
      case TreasureType.Gem:
        return this.gemTemplate;
      case TreasureType.GoldenChalice:
        return this.goldenChaliceTemplate;
      default:
        return this.coinTemplate;
    }
  }

  /**
   * Spawn a single treasure at the given position.
   */
  private spawnTreasure(position: Vec3, treasureType: TreasureType, template: TemplateAsset): void {
    WorldService.get().spawnTemplate({
      templateAsset: template,
      networkMode: NetworkMode.Networked,
      position: position,
      rotation: Quaternion.identity,
    }).then((entity: Entity) => {
      // Initialize the treasure component
      const treasure = entity.getComponent(Treasure);
      if (treasure) {
        treasure.InitializeSpawn(position.x, position.z, treasureType);
      }
      this.spawnedTreasures.push(entity);
    }).catch((error) => {
      console.error('TreasureSpawner: Error spawning treasure', error);
    });
  }

  /**
   * Get all spawned treasure entities.
   */
  public getSpawnedTreasures(): readonly Entity[] {
    return this.spawnedTreasures;
  }

  /**
   * Get count of spawned treasures.
   */
  public getTreasureCount(): number {
    return this.spawnedTreasures.length;
  }
}

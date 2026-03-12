/**
 * PlayerCameraController - Smooth third-person camera following for digging game
 * 
 * Component Attachment: Player entity (client-owned)
 * Component Networking: Local (camera is client-side only)
 * Component Ownership: Player (each client controls their own camera)
 * 
 * This script enhances the default camera follow behavior with smooth lag
 * and a fixed top-down angle suitable for a digging game. The camera
 * smoothly follows the player with configurable lag delay.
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
  lerp,
  PlayerService,
} from 'meta/worlds';
import type { Maybe, Entity } from 'meta/worlds';

@component({
  description: 'Smooth third-person camera controller with lag following for digging game'
})
export class PlayerCameraController extends Component {
  // Camera offset from player (relative position)
  // Y = height above player, Z = distance behind (positive = behind in world space)
  @property({ isNetworked: false })
  cameraOffsetY: number = 10;
  
  @property({ isNetworked: false })
  cameraOffsetZ: number = 8;
  
  // Camera pitch angle in degrees (0 = looking forward, 90 = looking straight down)
  @property({ isNetworked: false })
  cameraPitchDegrees: number = 50;
  
  // Smoothing factor (lower = more lag, 0.1 = ~0.3s effective lag, 0.05 = ~0.5s lag)
  @property({ isNetworked: false })
  followSmoothness: number = 0.08;
  
  // Local state (not networked - camera is client-side only)
  private cameraEntity: Maybe<Entity> = null;
  private cameraTransform: Maybe<TransformComponent> = null;
  private playerTransform: Maybe<TransformComponent> = null;
  private currentCameraPos: Vec3 = Vec3.zero;
  private initialized: boolean = false;
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart(): void {
    // Only run camera logic on the client that owns this player
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    // Get player transform
    this.playerTransform = this.entity.getComponent(TransformComponent);
    if (!this.playerTransform) {
      return;
    }
    
    // Find camera entity (child named "Default Camera")
    const children = this.entity.getChildren();
    for (const child of children) {
      if (child.name === 'Default Camera') {
        this.cameraEntity = child;
        this.cameraTransform = child.getComponent(TransformComponent);
        break;
      }
    }
    
    if (!this.cameraTransform) {
      return;
    }
    
    // Initialize camera position at target
    const targetPos = this.calculateTargetPosition();
    this.currentCameraPos = targetPos;
    this.cameraTransform.worldPosition = targetPos;
    
    // Set fixed camera rotation (looking down at angle)
    const pitchRadians = this.cameraPitchDegrees * (Math.PI / 180);
    this.cameraTransform.worldRotation = Quaternion.fromEuler(new Vec3(this.cameraPitchDegrees, 0, 0));
    
    this.initialized = true;
  }
  
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(payload: OnWorldUpdateEventPayload): void {
    // Only run on local player's client
    if (!this.initialized || !this.cameraTransform || !this.playerTransform) {
      return;
    }
    
    const playerService = PlayerService.get();
    if (!playerService.isLocalPlayer(this.entity)) {
      return;
    }
    
    // Calculate target position based on player position
    const targetPos = this.calculateTargetPosition();
    
    // Smooth follow using lerp (deltaTime-independent smoothing)
    // Using exponential smoothing: lerp with factor based on smoothness
    const smoothFactor = 1 - Math.pow(1 - this.followSmoothness, payload.deltaTime * 60);
    
    this.currentCameraPos = Vec3.lerp(this.currentCameraPos, targetPos, smoothFactor);
    this.cameraTransform.worldPosition = this.currentCameraPos;
  }
  
  private calculateTargetPosition(): Vec3 {
    if (!this.playerTransform) {
      return Vec3.zero;
    }
    
    const playerPos = this.playerTransform.worldPosition;
    
    // Camera is positioned above and behind the player
    // For a top-down digging game, we want the camera mostly above
    return new Vec3(
      playerPos.x,
      playerPos.y + this.cameraOffsetY,
      playerPos.z + this.cameraOffsetZ
    );
  }
}

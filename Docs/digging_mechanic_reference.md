# Digging Mechanic Reference: Shovel Up!

## Game Overview
Shovel Up! is a casual mobile digging game where players dig downward through layers of ground to discover treasures, avoid obstacles, and progress deeper. The core gameplay loop revolves around satisfying, responsive digging mechanics.

---

## 1. Visual Hole Appearance

### Hole Shape & Style
- **Circular/Oval Holes**: Each dig creates a roughly circular hole in the ground surface
- **Hole Size**: Approximately 1-2 player widths in diameter
- **Depth Visualization**: 
  - Holes show depth through darker shading at the center
  - Subtle shadow/gradient effect from edges to center
  - May use a simple dark circle texture or shader
- **Layered Ground**: 
  - Ground is visually represented as horizontal layers/strata
  - Different colored layers (brown dirt, gray stone, red clay, etc.)
  - Each layer has distinct visual appearance
  - Digging reveals the layer beneath

### Visual Feedback
- **Immediate Response**: Hole appears instantly on dig action (no delay)
- **Clean Edges**: Holes have clean, defined edges against the surrounding terrain
- **Persistent Holes**: Holes remain visible as the player progresses downward
- **Texture Blending**: Ground texture smoothly transitions around hole edges

### Implementation Approach for MHS
```typescript
// Hole Visual System Concepts:
// 1. Decal System: Project circular hole decals onto ground mesh
// 2. Mesh Deformation: Dynamically modify ground mesh vertices
// 3. Layered Planes: Stack horizontal planes, remove sections when dug
// 4. Voxel-like Grid: Grid of tiles that can be removed/hidden
```

**Recommended for MHS**: Use a grid-based tile system where each tile can be:
- Visible (undig ground)
- Hidden (dug hole)
- Different material per layer depth

---

## 2. Dig Timing & Cooldown

### Dig Rate
- **Fast, Rhythmic Digging**: ~0.3-0.5 seconds between digs
- **Tap-Based**: Each screen tap = one dig action
- **No Hold Mechanic**: Holding doesn't auto-dig (prevents accidental digging)
- **Responsive Feel**: Minimal input lag between tap and dig execution

### Cooldown Behavior
- **Visual Cooldown Indicator**: 
  - Shovel icon may pulse/glow when ready
  - Subtle UI element shows cooldown progress
  - No cooldown = ready to dig
- **Audio Feedback**: Distinct "thunk" sound on each successful dig
- **Failed Dig Feedback**: Different sound/visual if trying to dig too fast or hitting obstacle

### Progression Mechanics
- **Dig Speed Upgrades**: Players can upgrade to reduce cooldown
- **Combo System**: Consecutive successful digs may speed up slightly
- **Stamina/Energy**: Some versions use energy system limiting total digs

### Implementation for MHS
```typescript
// Dig Timing Pattern:
private digCooldown: number = 0.4; // seconds between digs
private nextDigTime: number = 0;

onDigInput() {
  const currentTime = WorldService.get().getWorldTime();
  if (currentTime >= this.nextDigTime) {
    this.performDig();
    this.nextDigTime = currentTime + this.digCooldown;
  }
}
```

---

## 3. Particle Effects When Digging

### Primary Particle Effects
- **Dirt Burst**: 
  - Small burst of dirt particles ejecting upward/outward from dig point
  - 5-15 particles per dig
  - Particles are small brown/tan chunks
  - Particles arc outward then fall with gravity
  - Short lifetime (~0.5-1 second)

- **Dust Cloud**:
  - Subtle dust puff at dig location
  - Expands quickly then fades
  - Semi-transparent brown/gray
  - Adds to impact feel

### Particle Behavior
- **Spawn Location**: Center of the dig point (where player digs)
- **Velocity**: 
  - Initial upward velocity (2-4 m/s)
  - Random outward spread (cone shape)
  - Affected by gravity after initial burst
- **Timing**: Particles spawn immediately on dig action
- **Variation**: Slight randomization in particle count, size, and direction

### Special Effects
- **Layer-Specific Particles**:
  - Dirt layers = brown particles
  - Stone layers = gray rock chips
  - Clay layers = red/orange chunks
  - Treasure layers = sparkle/glint effects
- **Obstacle Hits**: Different particle effect when hitting undiggable objects

### Implementation for MHS
```typescript
// Particle System Approach:
// 1. Use MHS ParticleEmitterComponent
// 2. Spawn temporary particle emitter at dig location
// 3. Configure burst emission (not continuous)
// 4. Destroy emitter after particles fade

// Key Properties:
// - Emission: Burst mode (spawn all at once)
// - Lifetime: 0.5-1.0 seconds
// - Initial velocity: Upward cone
// - Gravity: Enabled
// - Color: Match ground layer
```

---

## 4. Ground Surface Changes After Digging

### Immediate Changes
- **Hole Appearance**: Circular hole appears at dig location
- **Surface Lowering**: Player's vertical position drops slightly with each dig
- **Layer Transition**: When breaking through a layer, next layer becomes visible

### Progressive Depth System
- **Vertical Progression**: 
  - Each dig moves player downward by fixed amount (e.g., 0.5-1.0 units)
  - Ground "scrolls" upward relative to camera as player descends
  - Or player moves downward through static ground layers

- **Layer System**:
  - Ground divided into horizontal layers (each 5-10 digs thick)
  - Each layer has unique visual appearance
  - Layer transitions are clear and satisfying
  - Depth counter shows how deep player has gone

### Visual Persistence
- **Hole Trail**: 
  - Dug holes remain visible above player
  - Creates visual trail of player's path
  - May fade or disappear after certain distance/time
  
- **Camera Framing**:
  - Camera follows player downward
  - Shows both dug area above and undig ground below
  - Maintains consistent view of player's depth progress

### Ground Mesh Behavior
- **Static Approach**: Pre-built ground mesh with tiles that hide/show
- **Dynamic Approach**: Ground mesh regenerates as player digs
- **Scrolling Approach**: Ground tiles spawn ahead and despawn behind

### Implementation for MHS
```typescript
// Ground System Architecture:

// Option 1: Grid-Based Tile System (Recommended)
// - 2D grid of ground tiles
// - Each tile has: position, layer type, dug state
// - Tiles spawn ahead of player, despawn behind
// - Simple collision: tile exists = solid, tile dug = passthrough

// Option 2: Mesh Deformation
// - Single ground mesh
// - Modify vertices to create holes
// - More complex but smoother visuals

// Option 3: Layered Planes
// - Stack of horizontal plane meshes
// - Each plane = one layer
// - Remove sections of plane when dug
// - Simple but may have visual seams
```

---

## Current MHS Project State

### Existing Systems
1. **PlayerCameraController**: 
   - Third-person camera with smooth following
   - Top-down angle suitable for digging game
   - Camera positioned above and behind player
   - Smooth lag following for polished feel

2. **Scene Structure**:
   - Basic world with floor, spawn point, lighting
   - Floor entity with FloorPlane and FloorCenter children
   - Ready for ground system implementation

### What Needs to Be Created

#### 1. Ground/Terrain System
- **GroundTileComponent**: Manages individual ground tiles
  - Properties: layer type, dug state, position
  - Visual mesh/material per layer type
  - Collision enabled/disabled based on dug state

- **GroundManagerComponent**: Manages entire ground grid
  - Spawns tiles ahead of player
  - Despawns tiles behind player
  - Tracks which tiles are dug
  - Handles layer transitions

#### 2. Digging System
- **PlayerDigController**: Handles dig input and execution
  - Attached to: Player entity (client-owned)
  - Listens for dig input (button press)
  - Enforces dig cooldown timing
  - Raycasts/checks for diggable ground
  - Triggers dig action on valid ground

- **DigActionComponent**: Executes dig effects
  - Attached to: Player or ServerSystems
  - Spawns particle effects at dig location
  - Plays dig sound effects
  - Modifies ground tile state (marks as dug)
  - Moves player downward

#### 3. Particle System
- **DigParticleSpawner**: Spawns dig particles
  - Creates temporary particle emitter at dig point
  - Configures burst emission with appropriate settings
  - Handles layer-specific particle colors/types
  - Cleans up emitter after particles fade

#### 4. Input System
- **DigInputButton**: On-screen button for digging
  - UI button that triggers dig action
  - Visual feedback (cooldown indicator)
  - Disabled state when on cooldown

#### 5. Layer Definition System
- **GroundLayerDefinition**: Data definition for ground layers
  - Layer depth ranges
  - Visual appearance (material, color)
  - Particle effect type
  - Dig difficulty/requirements

---

## Key Design Considerations for MHS

### Networking
- **Ground State**: Server-owned (authoritative)
  - Server tracks which tiles are dug
  - Clients receive updates and show visual changes
  - Prevents cheating/desync

- **Dig Action**: Client requests, server validates
  - Client sends dig request to server
  - Server checks: cooldown, position, valid target
  - Server executes dig, broadcasts to all clients
  - Clients show immediate feedback (optimistic)

- **Particles/VFX**: Client-side only
  - Each client spawns own particles
  - No networking needed for visual effects
  - Keeps network traffic low

### Performance
- **Tile Pooling**: Reuse tile entities instead of constant spawn/destroy
- **Culling**: Only render tiles near player
- **LOD**: Distant tiles use simpler visuals
- **Particle Limits**: Cap max particles to maintain framerate

### Feel & Polish
- **Responsive Input**: Dig happens immediately on button press
- **Satisfying Feedback**: 
  - Chunky particle burst
  - Punchy sound effect
  - Slight camera shake (optional)
  - Haptic feedback on mobile (if supported)

- **Visual Clarity**:
  - Clear distinction between dug/undig ground
  - Easy to see where you can dig next
  - Depth progress clearly communicated

---

## Implementation Priority

### Phase 1: Core Digging (MVP)
1. Basic ground grid system (single layer type)
2. Dig input handling with cooldown
3. Ground tile state changes (hide dug tiles)
4. Player vertical movement on dig

### Phase 2: Visual Polish
1. Particle effects on dig
2. Sound effects
3. Multiple ground layer types
4. Smooth visual transitions

### Phase 3: Advanced Features
1. Obstacles and special tiles
2. Collectibles/treasures in ground
3. Dig speed upgrades
4. Combo system
5. Energy/stamina system

---

## Reference Implementation Pseudocode

```typescript
// PlayerDigController.ts - Attached to Player
@component()
export class PlayerDigController extends Component {
  @property()
  digCooldown: number = 0.4;
  
  @property()
  digDepthPerAction: number = 0.5;
  
  private nextDigTime: number = 0;
  private transform: Maybe<TransformComponent> = null;
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Owner })
  onStart() {
    this.transform = this.entity.getComponent(TransformComponent);
  }
  
  // Called by UI button press
  public onDigButtonPressed() {
    const currentTime = WorldService.get().getWorldTime();
    
    if (currentTime < this.nextDigTime) {
      // Still on cooldown
      return;
    }
    
    // Check if there's ground below to dig
    const groundTile = this.findGroundTileBelow();
    if (!groundTile || groundTile.isDug) {
      // No valid ground to dig
      return;
    }
    
    // Send dig request to server
    this.sendEventToOwner(DigRequestEvent, {
      tileEntity: groundTile.entity,
      digPosition: this.transform.worldPosition
    });
    
    // Set cooldown
    this.nextDigTime = currentTime + this.digCooldown;
    
    // Optimistic client-side feedback
    this.spawnDigParticles(this.transform.worldPosition);
    this.playDigSound();
  }
  
  private findGroundTileBelow(): Maybe<GroundTile> {
    // Raycast downward to find ground tile
    // Or check grid position below player
  }
}

// GroundManagerComponent.ts - Attached to ServerSystems
@component()
export class GroundManagerComponent extends Component {
  private groundGrid: Map<string, GroundTile> = new Map();
  
  @subscribe(DigRequestEvent, { execution: ExecuteOn.Owner })
  onDigRequest(payload: DigRequestPayload) {
    // Validate dig request
    const tile = this.groundGrid.get(payload.tileEntity.toString());
    if (!tile || tile.isDug) {
      return;
    }
    
    // Mark tile as dug
    tile.isDug = true;
    
    // Hide tile visually (broadcast to all clients)
    this.sendEventToEveryone(TileDugEvent, {
      tileEntity: payload.tileEntity
    });
    
    // Move player downward
    const playerTransform = payload.playerEntity.getComponent(TransformComponent);
    playerTransform.worldPosition = playerTransform.worldPosition.add(
      new Vec3(0, -this.digDepthPerAction, 0)
    );
  }
}

// GroundTileComponent.ts - Attached to each ground tile
@component()
export class GroundTileComponent extends Component {
  @property()
  isDug: boolean = false;
  
  @property()
  layerType: number = 0; // 0=dirt, 1=stone, 2=clay, etc.
  
  private mesh: Maybe<MeshComponent> = null;
  private collider: Maybe<ColliderComponent> = null;
  
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    this.mesh = this.entity.getComponent(MeshComponent);
    this.collider = this.entity.getComponent(ColliderComponent);
  }
  
  @subscribe(TileDugEvent, { execution: ExecuteOn.Everywhere })
  onTileDug(payload: TileDugEventPayload) {
    if (payload.tileEntity.toString() !== this.entity.toString()) {
      return;
    }
    
    // Hide mesh and disable collision
    if (this.mesh) {
      this.mesh.isVisibleSelf = false;
    }
    if (this.collider) {
      this.collider.collisionEnabled = false;
    }
    
    this.isDug = true;
  }
}
```

---

## Summary

Shovel Up!'s digging mechanic succeeds through:
1. **Immediate, responsive input** - No delay between tap and dig
2. **Satisfying visual feedback** - Particles, holes, layer reveals
3. **Clear progression** - Visible depth changes, persistent holes
4. **Rhythmic pacing** - Cooldown creates satisfying dig rhythm

For MHS implementation, focus on:
- Grid-based ground tile system for simplicity
- Client-server architecture for authoritative ground state
- Client-side particles/VFX for responsiveness
- Clear visual feedback at every step

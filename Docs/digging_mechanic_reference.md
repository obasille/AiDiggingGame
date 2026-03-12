# Shovel Up! Digging Mechanic Reference

## Game Overview
Shovel Up! is a casual mobile digging game where players tap to dig through layers of dirt, discovering treasures and progressing deeper underground. The core loop revolves around satisfying, tactile digging that feels responsive and rewarding.

---

## 1. Dig Action Feel - Tap Timing, Feedback, Responsiveness

### Input Method
- **Single Tap to Dig**: Players tap anywhere on the screen to perform a dig action
- **No Hold Required**: Each tap is a discrete action - no charging or holding mechanics
- **Rapid Tapping Supported**: The game allows for quick successive taps, enabling players to dig rapidly
- **Tap Location Matters**: Where you tap determines where the shovel strikes, allowing for directional control

### Timing & Rhythm
- **Instant Response**: Zero perceived latency between tap and dig animation start
- **Fixed Animation Duration**: Each dig takes approximately 0.3-0.5 seconds to complete
- **Animation Canceling**: New taps can interrupt the current dig animation, allowing for fluid rapid digging
- **Rhythm-Based Feel**: The timing creates a satisfying rhythm when tapping repeatedly (tap-dig-tap-dig)

### Feedback Systems

#### Visual Feedback
- **Shovel Animation**: The shovel swings down in an arc toward the tap point
- **Impact Flash**: Brief white/yellow flash at the point of contact
- **Dirt Particle Burst**: Small dirt particles spray upward and outward from impact point
- **Screen Shake**: Subtle camera shake on impact (2-3 pixels, very brief)
- **Dig Depth Indicator**: Visual cue showing how deep the current hole is

#### Haptic Feedback
- **Impact Vibration**: Short, sharp haptic pulse on each successful dig (10-20ms)
- **Treasure Discovery**: Stronger, longer vibration when hitting a treasure or special item
- **Different Surfaces**: Slightly different haptic patterns for different dirt types (soft dirt vs. rock)

#### Audio Feedback
- **Dig Sound**: Satisfying "thunk" or "chunk" sound on each dig
- **Dirt Crumble**: Layered sound of dirt breaking and falling
- **Pitch Variation**: Slight pitch randomization (±10%) to avoid repetitive sound fatigue
- **Treasure Chime**: Special sound effect when uncovering treasures

### Responsiveness Characteristics
- **No Input Queue**: Taps during animations are processed immediately, not queued
- **Forgiving Hit Detection**: Generous tap area around the shovel's strike zone
- **Visual Anticipation**: Shovel raises slightly before the strike, telegraphing the action
- **Satisfying Weight**: Animation has a sense of weight and impact, not floaty

---

## 2. Dirt Visual Response - Disappear, Deform, Crumble

### Dirt Removal Behavior

#### Chunk-Based System
- **Voxel-Like Chunks**: Dirt is divided into discrete chunks/blocks rather than continuous terrain
- **Per-Dig Removal**: Each dig removes 1-3 chunks of dirt in the impact area
- **Circular/Spherical Pattern**: Dirt removal follows a roughly circular pattern around the tap point
- **Depth-Based Size**: Deeper digs may remove slightly larger chunks

#### Visual Destruction Sequence
1. **Pre-Impact (0.0-0.1s)**: Dirt chunks in strike zone slightly brighten or outline
2. **Impact (0.1-0.2s)**: Chunks crack with visible fracture lines
3. **Break (0.2-0.3s)**: Chunks shatter into smaller pieces
4. **Disperse (0.3-0.6s)**: Pieces fly outward and fade/shrink away
5. **Settle (0.6-1.0s)**: Remaining dirt settles slightly into the new hole

### Particle Effects

#### Dirt Spray Particles
- **Quantity**: 10-20 particles per dig
- **Direction**: Upward and outward in a cone (60-90 degree spread)
- **Color**: Brown/tan with slight color variation
- **Size**: Small (0.05-0.15 world units)
- **Lifetime**: 0.5-1.0 seconds
- **Physics**: Affected by gravity, arc naturally

#### Dust Cloud
- **Subtle Dust**: Small dust cloud appears at impact point
- **Expansion**: Expands outward for 0.3-0.5 seconds
- **Fade**: Gradually fades to transparent
- **Color**: Light brown/tan, semi-transparent

### Dirt Material Properties
- **Layered Colors**: Different dirt colors at different depths (lighter near surface, darker deeper)
- **Texture Detail**: Visible texture on dirt faces showing granular detail
- **Moisture Variation**: Deeper dirt may appear slightly darker/wetter
- **Special Layers**: Occasional rock layers, clay layers, or treasure-rich layers with different colors

### No Deformation
- **No Soft-Body Physics**: Dirt doesn't deform or compress - it's removed in discrete chunks
- **Binary State**: Each dirt chunk is either present or removed, no in-between
- **Clean Edges**: Remaining dirt has clean, defined edges (not ragged or deformed)

---

## 3. Hole Formation and Deepening

### Hole Shape and Structure

#### Initial Dig
- **Surface Entry**: First dig creates a small circular depression (1-2 chunks deep)
- **Visible Opening**: Clear visual indication that a hole has started
- **Centered on Tap**: Hole begins exactly where the player tapped

#### Progressive Deepening
- **Vertical Shaft**: Repeated digs in the same area create a vertical shaft downward
- **Consistent Width**: Hole maintains roughly consistent width as it deepens
- **Typical Width**: 2-4 chunks wide (enough for the player character to fit)
- **Depth Unlimited**: No hard limit on depth (within gameplay bounds)

### Hole Expansion Mechanics

#### Lateral Digging
- **Side Digging**: Players can tap to the sides to widen holes
- **Branch Tunnels**: Can create horizontal tunnels branching from main shaft
- **Room Creation**: Can dig out larger chambers by removing adjacent chunks

#### Smart Digging
- **Auto-Widening**: If hole gets too narrow, the game may auto-remove adjacent chunks
- **Minimum Width**: System ensures holes don't become impassably narrow
- **Smooth Walls**: Algorithm prevents single-block protrusions that look unnatural

### Depth Progression

#### Visual Depth Cues
- **Lighting Changes**: Deeper areas are slightly darker
- **Background Layers**: Parallax background layers show increasing depth
- **Depth Counter**: UI element showing current depth (e.g., "15m deep")
- **Color Gradient**: Dirt color gradually shifts with depth

#### Gameplay Depth Mechanics
- **Treasure Frequency**: More valuable treasures appear at greater depths
- **Difficulty Increase**: Deeper dirt may require more digs to break through
- **Special Layers**: Rock layers or hard-packed dirt at certain depths
- **Depth Milestones**: Special events or rewards at milestone depths (10m, 25m, 50m, etc.)

### Hole Persistence
- **Session Persistence**: Holes remain for the duration of the play session
- **No Fill-In**: Dirt doesn't regenerate or fill back in during gameplay
- **Level Reset**: New level/session starts with fresh, undigged terrain

---

## 4. Camera Behavior During Digging

### Default Camera Setup
- **Perspective**: Slightly angled top-down view (30-45 degree angle from vertical)
- **Distance**: Medium distance showing player and surrounding area (5-10 units away)
- **Orientation**: Camera looks down at the digging area

### Camera Following Behavior

#### Vertical Following (Primary)
- **Smooth Descent**: Camera smoothly follows player as they dig deeper
- **Lag Following**: Camera lags slightly behind player movement (0.2-0.5s delay)
- **Easing**: Uses smooth easing function (ease-in-out) for natural feel
- **Centering**: Keeps player character roughly centered vertically in frame

#### Horizontal Following
- **Minimal Horizontal Movement**: Camera mostly stays centered horizontally
- **Gentle Drift**: Slight horizontal drift if player moves significantly to the side
- **Snap Back**: Camera gently returns to center when player stops moving laterally

### Dynamic Camera Adjustments

#### Zoom Behavior
- **Depth-Based Zoom**: Camera may zoom out slightly as player goes deeper
- **Context Zoom**: Zooms out when large treasures or special events appear
- **Zoom Smoothing**: All zoom changes are gradual and smooth (1-2 seconds)

#### Impact Response
- **Dig Shake**: Very subtle shake on each dig (1-3 pixels, 0.1s duration)
- **Big Impact Shake**: Larger shake for special digs (rock breaking, treasure discovery)
- **Shake Direction**: Shake direction matches dig direction for added impact feel

### Camera Constraints

#### Boundaries
- **Top Boundary**: Camera won't go above ground surface level
- **Side Boundaries**: Keeps player within horizontal bounds of the play area
- **Smooth Clamping**: Boundary enforcement is smooth, not abrupt

#### Look-Ahead
- **Downward Bias**: Camera shows slightly more space below player than above
- **Anticipation**: Gives player view of upcoming dirt layers
- **Ratio**: Typically 40% above player, 60% below player in frame

### Special Camera Modes

#### Treasure Discovery
- **Focus Zoom**: Camera zooms in slightly on discovered treasure
- **Brief Pause**: Camera movement pauses for 0.5-1.0 seconds
- **Highlight**: Camera centers on treasure before returning to player

#### Level Complete
- **Zoom Out**: Camera zooms out to show entire dug path
- **Pan Up**: Pans from bottom to top showing player's journey
- **Celebration**: Holds on final position for victory screen

---

## 5. Additional Core Digging Details

### Progression Systems

#### Shovel Upgrades
- **Dig Power**: Upgrades allow removing more dirt per dig
- **Dig Speed**: Faster animation/cooldown between digs
- **Dig Radius**: Larger area of effect per dig
- **Visual Changes**: Shovel appearance changes with upgrades

#### Energy/Stamina System
- **Limited Digs**: Some versions have energy that depletes per dig
- **Recharge**: Energy regenerates over time or via consumables
- **Strategic Digging**: Encourages thoughtful digging rather than mindless tapping

### Treasure and Collectibles

#### Discovery Mechanics
- **Visual Hints**: Slight sparkle or color variation in dirt containing treasures
- **Reveal Animation**: Treasure pops out with particle effects when uncovered
- **Auto-Collect**: Treasures automatically collected when fully revealed
- **Collection Feedback**: Satisfying sound, visual effect, and UI update

#### Treasure Types
- **Coins/Currency**: Basic collectible for upgrades
- **Gems**: Premium currency
- **Artifacts**: Special collectibles for completion/achievements
- **Power-ups**: Temporary boosts (faster digging, larger radius, etc.)

### Obstacles and Challenges

#### Hard Materials
- **Rocks**: Require multiple digs to break through
- **Visual Difference**: Clearly distinct appearance (gray, textured)
- **Breaking Stages**: Show cracks/damage before breaking
- **Reward**: Often contain better treasures

#### Hazards
- **Underground Water**: May slow digging or require special tools
- **Unstable Areas**: Dirt that collapses, requiring quick digging
- **Creatures**: Underground enemies that must be avoided or defeated

### Polish and Juice

#### Animation Polish
- **Anticipation**: Shovel raises before strike
- **Follow-Through**: Shovel continues motion after impact
- **Squash and Stretch**: Subtle deformation on impact for cartoon feel
- **Secondary Motion**: Player character body moves with dig motion

#### Visual Polish
- **Lighting**: Dynamic lighting shows depth and creates atmosphere
- **Shadows**: Real-time shadows enhance depth perception
- **Ambient Particles**: Dust motes floating in deeper areas
- **Background Details**: Roots, rocks, fossils visible in dirt walls

#### Audio Polish
- **Layered Sounds**: Multiple sound layers for rich audio
- **Environmental Audio**: Ambient sounds change with depth
- **Music Integration**: Music intensity increases with depth/excitement
- **Spatial Audio**: Sounds positioned in 3D space

---

## Implementation Considerations for MHS

### Current Project State
Based on the project analysis:
- **Templates**: Basic `space.hstf` (world) and `player.hstf` (player) exist
- **Scripts**: No existing TypeScript scripts detected
- **Starting Point**: Clean slate for implementing digging mechanics

### Recommended Architecture

#### Core Systems Needed

1. **DiggingController Component** (attach to player)
   - Handles tap input detection
   - Triggers dig animations
   - Manages dig cooldown/timing
   - Emits dig events

2. **TerrainManager Component** (attach to server-owned entity)
   - Manages dirt chunk grid/voxel system
   - Handles chunk removal logic
   - Tracks hole depth and shape
   - Server-authoritative for consistency

3. **DigFeedbackController Component** (attach to player)
   - Spawns particle effects (client-side)
   - Triggers haptic feedback
   - Plays audio effects
   - Handles screen shake

4. **CameraFollowController Component** (attach to camera entity)
   - Smooth following behavior
   - Depth-based adjustments
   - Impact shake effects

#### Networking Considerations

**Client-Owned (Player)**:
- Input detection
- Visual/audio feedback
- Camera control
- VFX spawning

**Server-Owned (Terrain)**:
- Dirt chunk state
- Collision detection
- Treasure spawning
- Hole depth tracking

**Communication Pattern**:
- Player sends dig request to server via NetworkEvent
- Server validates and removes dirt chunks
- Server broadcasts chunk removal to all clients
- Clients play local feedback effects

#### Data Structures

**DirtChunk**:
```typescript
{
  position: Vec3,
  type: DirtType (normal, rock, treasure),
  health: number (digs required to break),
  isRemoved: boolean
}
```

**DigRequest**:
```typescript
{
  tapPosition: Vec3,
  playerId: string,
  timestamp: number
}
```

#### Visual Implementation

**Dirt Representation Options**:
1. **Instanced Meshes**: Use instanced cube meshes for dirt chunks (performant)
2. **Template Spawning**: Spawn dirt chunk templates (flexible but less performant)
3. **Procedural Mesh**: Generate mesh procedurally (most flexible, most complex)

**Particle Systems**:
- Dirt spray particles (upward cone)
- Dust cloud (expanding sphere)
- Treasure sparkles (when discovered)

**Animation**:
- Shovel swing animation (skeletal or transform-based)
- Chunk break animation (scale down + fade out)
- Player dig animation (body movement)

### Technical Challenges

1. **Performance**: Managing hundreds/thousands of dirt chunks efficiently
2. **Networking**: Syncing terrain state across clients without excessive bandwidth
3. **Collision**: Updating collision as chunks are removed
4. **Visual Quality**: Making chunk-based terrain look good and feel satisfying

### Recommended First Steps

1. Create basic dirt chunk grid system (server-side)
2. Implement tap-to-dig input (client-side)
3. Add simple chunk removal (networked)
4. Add basic particle effects (client-side)
5. Implement camera following (client-side)
6. Polish with audio, haptics, and animation
7. Add treasure system
8. Add progression/upgrades

---

## Key Takeaways

The digging mechanic in Shovel Up! succeeds because of:

1. **Instant Responsiveness**: Zero perceived latency between tap and action
2. **Rich Feedback**: Multiple feedback layers (visual, audio, haptic) create satisfying feel
3. **Clear Visual Communication**: Players always understand what's happening
4. **Smooth Camera**: Camera enhances rather than distracts from gameplay
5. **Progression Feel**: Visible depth progression creates sense of achievement
6. **Polish and Juice**: Small details (particles, shake, sound variation) add up to great feel

The mechanic is deceptively simple but relies on careful tuning of timing, feedback, and visual polish to feel satisfying and keep players engaged in the core loop of tapping to dig deeper.

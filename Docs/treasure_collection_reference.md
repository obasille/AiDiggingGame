# Treasure Collection Mechanic Reference - Shovel Up! Style Games

## Research Date
Generated for Shovel Up! digging game project

## Overview
This document details how treasure spawning, hiding, revealing, and collection works in casual digging games like Shovel Up!, Dig This!, and similar mobile excavation games. This research is based on common patterns in the genre and will guide implementation of the treasure system.

---

## 1. How Treasures Are Hidden Underground

### Visual Hiding Strategy
**Treasures are NOT completely invisible** - they use subtle visual hints to guide players:

#### A. Ground Surface Indicators (Most Common)
- **Sparkle/Glint Effects**: Small particle sparkles appear on the ground surface above buried treasure
  - Usually 2-4 small star/sparkle sprites that twinkle periodically
  - Subtle enough not to be overwhelming, but noticeable when scanning
  - Animation: Fade in → Hold → Fade out → Pause → Repeat (2-3 second cycle)
  - Color: Gold/yellow for coins, different colors for special treasures

- **Ground Texture Variation**: Slight color/texture difference in the dirt
  - Slightly lighter or darker patch of ground
  - Sometimes a subtle "X marks the spot" or circular pattern
  - Very subtle - requires player attention but isn't obvious

- **Mound/Bump**: Small raised area in the ground mesh
  - Barely noticeable elevation change (5-10% height difference)
  - Creates a "something's buried here" feeling
  - Often combined with sparkles

#### B. Underground Visibility (During Digging)
- **Partial Reveal**: As you dig near a treasure, you might see a tiny edge/corner
  - Top 10-20% of the treasure model becomes visible when within 1-2 dig radius
  - Creates "ooh, what's that?" moment
  - Encourages digging in that direction

- **Glow Through Dirt**: Some games show a faint glow/silhouette through the ground
  - Only visible when very close (within 1 dig distance)
  - Helps with the final "homing in" on the treasure

### Spatial Distribution
- **Random but Guided**: Treasures spawn in random locations but with rules:
  - Minimum distance from spawn point (don't spawn right at player start)
  - Minimum distance between treasures (avoid clustering)
  - Weighted toward certain depths or areas (deeper = rarer treasures)
  - Often in a grid pattern with randomization to feel organic

---

## 2. Visual Reveal When Digging at Treasure Location

### The "Pop Up" Reveal Sequence
This is the most satisfying moment in the game - it needs to feel GOOD!

#### Phase 1: Dig Impact (0.0 - 0.1 seconds)
- **Dirt Burst**: Larger/more intense dirt particle burst than normal dig
  - 2-3x more dirt chunks than regular dig
  - Slightly larger particles
  - More upward velocity (feels like "breaking through")
  
- **Screen Shake**: Very subtle camera shake (optional, mobile-friendly)
  - 2-3 pixels of shake for 0.1 seconds
  - Adds impact without being nauseating

- **Sound**: Distinct "treasure found" sound effect
  - Higher pitch than regular dig sound
  - Often includes a "ting" or "sparkle" sound layer
  - Immediate audio feedback before visual reveal

#### Phase 2: Treasure Emergence (0.1 - 0.4 seconds)
- **Pop Up Animation**: Treasure entity springs up from the ground
  - Starts at ground level (y = 0)
  - Bounces up to peak height (y = 0.5 to 1.0 units)
  - Uses ease-out curve for natural feel
  - Often includes slight rotation (spin 180-360 degrees on Y axis)
  
- **Scale Animation**: Treasure scales from small to full size
  - Starts at 0.3x scale
  - Grows to 1.2x scale (overshoot)
  - Settles back to 1.0x scale
  - Creates "boing" feeling
  
- **Particle Effects**: Burst of sparkles/stars around treasure
  - 8-12 particles radiating outward
  - Gold/yellow color matching treasure type
  - Fade out over 0.5 seconds
  - Some particles rise, some fall

#### Phase 3: Hover State (0.4+ seconds)
- **Floating Animation**: Treasure hovers in place
  - Gentle bobbing motion (up/down 0.1-0.2 units)
  - Sine wave animation, 1-2 second period
  - Continuous rotation (slow spin, 30-60 degrees/second)
  
- **Glow/Highlight**: Visual emphasis while waiting for collection
  - Rim light or glow shader
  - Pulsing brightness (subtle)
  - Makes it clear this is collectible

- **Persistent Sparkles**: Smaller sparkle particles continue
  - 1-2 sparkles every 0.5 seconds
  - Keeps treasure visually interesting
  - Draws eye if player looks away

---

## 3. Types of Treasures and Differentiation

### Common Treasure Types

#### A. Basic Currency (Coins/Gems)
**Visual Differentiation:**
- **Bronze/Copper Coins**: Small, brown/orange metallic
  - Value: 1-5 currency
  - Size: 0.3-0.5 units
  - Simple model (flat disc or small gem)
  
- **Silver Coins**: Medium, silver/white metallic
  - Value: 10-25 currency
  - Size: 0.5-0.7 units
  - Slightly more detailed model
  
- **Gold Coins**: Large, gold/yellow metallic
  - Value: 50-100 currency
  - Size: 0.7-1.0 units
  - Most detailed coin model
  - Extra sparkle effects

#### B. Special Treasures
**Visual Differentiation:**
- **Gems/Jewels**: Distinct shapes (diamond, ruby, emerald)
  - Different colors (red, blue, green, purple)
  - Faceted models that catch light
  - More intense sparkle effects
  - Higher value (100-500 currency)
  
- **Treasure Chests**: Larger, wooden/metal boxes
  - Significantly bigger (1.5-2.0 units)
  - Unique "chest opening" animation on collect
  - Contains multiple items or large currency amount
  - Rare spawn rate (1-2 per play area)
  
- **Artifacts**: Unique collectibles (crowns, statues, relics)
  - Distinct 3D models
  - Often tied to progression/achievements
  - Special collection animations
  - May unlock new areas or abilities

### Differentiation Strategies

#### Visual Hierarchy
1. **Size**: Bigger = More valuable (generally)
2. **Color**: Warm colors (gold, red) = High value, Cool colors (silver, blue) = Medium value
3. **Complexity**: More detailed models = Rarer/more valuable
4. **Effects**: More particles/glow = Higher tier

#### Audio Differentiation
- **Pitch**: Higher value = Higher pitch collection sound
- **Layers**: Rare treasures have multi-layered sounds (chime + sparkle + bass)
- **Duration**: Special treasures have longer "reward" sound effects

#### Collection Feedback Scaling
- **Common**: Simple pop, small sparkle burst
- **Uncommon**: Larger pop, medium sparkle burst, slight screen flash
- **Rare**: Big pop, large sparkle burst, screen flash, camera zoom, longer sound
- **Legendary**: Full screen effect, rainbow particles, dramatic sound, camera shake

---

## 4. Collection Feel - Animation Toward Player

### Collection Trigger
**Proximity-Based Auto-Collection** (Most Common):
- **Trigger Radius**: 1.5-2.5 units from player center
- **Automatic**: No button press needed - walk near it to collect
- **Feels Good**: Reduces friction, keeps gameplay flowing
- **Alternative**: Some games require tapping the treasure (less common for mobile)

### Collection Animation Sequence

#### Phase 1: Attraction (0.0 - 0.3 seconds)
- **Magnetic Pull**: Treasure begins moving toward player
  - Starts slow, accelerates (ease-in curve)
  - Follows curved path (arc toward player chest/center)
  - Not straight line - feels more organic
  
- **Scale Down**: Treasure shrinks as it approaches
  - From 1.0x to 0.5x scale
  - Makes it feel like it's being "absorbed"
  
- **Rotation Speed Up**: Spin accelerates
  - Creates sense of excitement/energy
  - Matches the acceleration toward player

#### Phase 2: Collection Impact (0.3 - 0.5 seconds)
- **Particle Burst at Player**: Small burst of particles at player position
  - 4-6 particles matching treasure color
  - Radiate outward then fade
  - Confirms collection visually
  
- **Flash Effect**: Brief white/gold flash
  - Screen-space effect or sprite at player
  - 0.1 second duration
  - Adds "oomph" to collection moment
  
- **Treasure Disappears**: Entity destroyed
  - Happens at the flash moment
  - Instant removal (no fade out)
  - Clean and satisfying

#### Phase 3: UI Feedback (0.5 - 1.5 seconds)
- **Currency Counter Update**: Number animates up
  - Smooth count-up animation (not instant jump)
  - Takes 0.3-0.5 seconds to reach new value
  - May show "+X" floating text near counter
  
- **Score Popup**: Floating text at collection point
  - "+10", "+50", etc.
  - Floats upward and fades out
  - Gold color for currency, special colors for rare items
  - Lasts 1.0-1.5 seconds total

### Collection Sound Design
- **Timing**: Sound plays at Phase 2 (impact moment)
- **Pitch Variation**: Slight random pitch variation (±10%) prevents repetition fatigue
- **Layering**: 
  - Base "collect" sound (short, punchy)
  - Sparkle/chime layer (adds magic feeling)
  - Optional bass layer for rare items (adds weight)

### Multiple Rapid Collections
**Chain Collection Bonus** (Optional but engaging):
- Collecting multiple treasures quickly (within 2-3 seconds) can:
  - Increase pitch of collection sound progressively
  - Add multiplier to value (1.1x, 1.2x, 1.3x, etc.)
  - Create visual "combo" indicator
  - Encourages efficient digging patterns

---

## 5. Technical Implementation Considerations

### Performance Optimization
- **Object Pooling**: Reuse treasure entities instead of spawning/destroying
  - Pre-spawn 20-30 treasure entities at start
  - Disable/enable instead of destroy/spawn
  - Significantly reduces garbage collection

- **LOD for Particles**: Reduce particle count for distant treasures
  - Full effects within 10 units
  - Reduced effects 10-20 units
  - No effects beyond 20 units

- **Batching**: Use same material for all treasures of same type
  - Allows GPU instancing
  - Reduces draw calls

### Networking Considerations (for MHS)
- **Server Authority**: Treasure spawning and collection must be server-authoritative
  - Server spawns treasures at world start
  - Server validates collection (prevents cheating)
  - Server broadcasts collection to all clients
  
- **Client Prediction**: Collection animation can start immediately on client
  - Don't wait for server confirmation for visual feedback
  - Rollback if server rejects (rare)
  
- **Treasure State Sync**: 
  - Collected treasures must be marked as collected for all players
  - Use networked property on treasure entity
  - Or remove from server entirely (preferred)

### Treasure Spawning System
- **Spawn on World Start**: Generate all treasures when world loads
  - Deterministic random (seed-based) for consistency
  - Or server-side random for variety per session
  
- **Respawn Strategy** (if applicable):
  - Timer-based respawn (30-60 seconds)
  - Or respawn when area is cleared
  - Or no respawn (finite treasures per session)

---

## 6. Current Codebase Context

### Existing Systems That Can Be Leveraged

#### PlayerDigController (scripts/player/PlayerDigController.ts)
- **Already Handles**: Dig button press, cooldown, hole spawning
- **Can Be Extended**: Add treasure detection on dig
  - Check for nearby treasures when digging
  - Trigger treasure reveal if within range
  - Spawn treasure collection VFX

#### DirtChunk System (scripts/GameplayObjects/DirtChunk.ts)
- **Already Handles**: Particle-like mesh objects with physics
- **Can Be Reused**: Treasure sparkle particles, collection particles
  - Similar velocity-based animation
  - Similar lifetime management
  - Can use same pooling approach

#### GroundHole (scripts/GameplayObjects/GroundHole.ts)
- **Already Handles**: Spawned gameplay objects
- **Pattern to Follow**: Treasure entities should follow similar structure
  - InitializeSpawn() method for runtime setup
  - Component-based architecture
  - Networked spawning

### Recommended New Components

#### TreasureSpawner Component
- **Attachment**: Server-owned entity (e.g., GameManager)
- **Purpose**: Spawn treasures at world start
- **Responsibilities**:
  - Generate spawn positions (grid + randomization)
  - Instantiate treasure templates
  - Track spawned treasures for respawn logic

#### Treasure Component
- **Attachment**: Treasure template entities
- **Purpose**: Handle treasure behavior (hover, collection)
- **Responsibilities**:
  - Hover/bob animation
  - Rotation animation
  - Collection trigger detection (proximity to player)
  - Emit collection event to server
  - Play collection VFX/SFX on client

#### TreasureCollectionManager Component
- **Attachment**: Player entity
- **Purpose**: Handle treasure collection for this player
- **Responsibilities**:
  - Subscribe to treasure collection events
  - Update player currency/score
  - Trigger UI updates
  - Play collection feedback (particles, sound, UI popup)

### Integration Points

#### Dig → Treasure Reveal Flow
1. Player presses dig button (DigButtonHUDViewModel)
2. PlayerDigController.tryDig() executes
3. **NEW**: Check for treasures within dig radius (e.g., 1.5 units)
4. **NEW**: If treasure found, trigger reveal animation on treasure entity
5. **NEW**: Treasure plays pop-up animation and enters hover state
6. Existing: Spawn ground hole and dirt chunks as normal

#### Treasure Collection Flow
1. **NEW**: Treasure component checks distance to all players each frame
2. **NEW**: When player within collection radius (1.5 units), trigger collection
3. **NEW**: Treasure sends NetworkEvent to server: "PlayerCollectedTreasure"
4. **NEW**: Server validates collection, updates player score
5. **NEW**: Server broadcasts collection to all clients
6. **NEW**: Clients play collection animation (treasure → player)
7. **NEW**: Client updates UI (currency counter, score popup)
8. **NEW**: Treasure entity destroyed on server (syncs to all clients)

---

## 7. Key Takeaways for Implementation

### Must-Have Features
1. ✅ **Visual Hints**: Sparkles on ground surface above treasures
2. ✅ **Pop-Up Reveal**: Satisfying bounce animation when treasure is dug up
3. ✅ **Hover State**: Floating/rotating treasure waiting to be collected
4. ✅ **Magnetic Collection**: Treasure flies toward player when close
5. ✅ **Particle Feedback**: Sparkles on reveal and collection
6. ✅ **Audio Feedback**: Distinct sounds for reveal and collection
7. ✅ **UI Updates**: Currency counter animation, score popups

### Nice-to-Have Features
- 🎯 Multiple treasure types with visual/value differentiation
- 🎯 Rarity tiers (common, rare, legendary) with escalating feedback
- 🎯 Chain collection bonuses for rapid collecting
- 🎯 Treasure chests with opening animations
- 🎯 Ground texture variations for treasure locations

### Critical for Feel
- **Timing**: Collection animation should be 0.3-0.5 seconds (fast but visible)
- **Easing**: Use ease-out for pop-up, ease-in for collection (feels natural)
- **Audio**: Sound is 50% of the satisfaction - don't skimp on SFX
- **Particles**: More particles = more satisfying (within performance limits)
- **Immediate Feedback**: No delays between dig and reveal, or proximity and collection

### Avoid These Mistakes
- ❌ Making treasures completely invisible (frustrating)
- ❌ Slow collection animations (kills pacing)
- ❌ Requiring button press to collect (adds friction)
- ❌ Weak visual feedback (feels unrewarding)
- ❌ Inconsistent treasure values (confuses players)

---

## 8. Reference Games for Inspiration

### Shovel Up! (Primary Reference)
- Simple, satisfying dig-and-collect loop
- Clear visual language for treasure types
- Smooth collection animations
- Mobile-optimized performance

### Dig This!
- Puzzle-focused but similar collection feel
- Good use of particle effects
- Clear audio feedback

### Gold Miner
- Classic treasure collection mechanics
- Good value differentiation (size = value)
- Satisfying "reel in" animation (similar to magnetic collection)

---

## End of Reference Document

This document should provide comprehensive guidance for implementing a treasure spawning and collection system that feels satisfying and polished. Focus on the "feel" - timing, easing, particles, and audio are what make collection rewarding.

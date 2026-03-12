# Project Summary

## Game Type
Surface Digging Game (Shovel Up! style, simplified)

## Core Loop
Dig holes in the ground → Find and collect treasures → Return to surface → Sell loot and upgrade equipment → Repeat

## Current Systems

### Player Movement
- Third-person character control using the TreasureHunter character
- Standard locomotion with joystick/WASD input (built-in PlayerPlatformComponent)
- Walk speed: 4.5 units/sec, Sprint multiplier: 1.4x
- Character can freely explore the digging area

### Camera System
- Top-down third-person camera (50° angle looking down)
- Smooth lag following (0.3-0.5s effective delay)
- Camera positioned 10 units above and 8 units behind player
- Provides good view of ground around player for future digging

### Environment
- Expanded flat ground area (5x scale) for digging gameplay
- Spawn point positioned for player entry

### Digging System
- Large "DIG" button HUD in lower-right corner of screen
- Mobile-friendly touch target (120x120 units)
- Beach/outdoor themed visual style (sandy tan, bright blue accents)
- Cooldown system: 0.4 seconds between digs to prevent spam
- Cooldown visual feedback (button dims during cooldown)
- Spawns persistent ground holes at player position when digging
- Holes are networked (visible to all players)
- Mesh-based dirt burst visual effect: Spawns 5 sandy-colored dirt chunks that fly upward and outward with randomized velocities
- Dirt chunks animate with gravity and scale down before auto-destroying after 0.6 seconds

### Treasure System
- Three treasure types with different rarities and point values:
  - Coin (common, 60% spawn rate): 10 points
  - Gem (uncommon, 30% spawn rate): 50 points
  - Golden Chalice (rare, 10% spawn rate): 200 points
- TreasureSpawner system spawns 20-30 treasures at game start
- Treasures spawn buried below ground level (-0.3 units)
- Weighted random selection ensures proper rarity distribution
- Minimum 3 unit distance between treasures to prevent overlap
- Minimum 5 unit distance from world center (avoids spawn point)
- Spawned as networked entities (visible to all players)

### Treasure Discovery and Collection
- Digging within 2 units of a buried treasure triggers reveal
- **Reveal Animation** (juicy pop-up sequence):
  - Larger dirt burst at treasure location (extra particles)
  - Treasure springs up from ground with bounce (peak at 0.8 units)
  - Scale animation: 0.3x → 1.25x → 1.0x over 0.35 seconds
  - 1.5 full rotations during pop-up
  - Sparkle particles burst outward matching treasure color
- **Hover State**: Revealed treasures float at 0.5 units, bobbing gently and rotating
- **Auto-Collection**: Walking within 1.5 units of revealed treasure triggers collection
- **Collection Animation**: 
  - Treasure accelerates toward player on curved arc path (0.35s duration)
  - Scales down from 1.0x to 0.2x as it approaches
  - Spins faster during flight
  - Particle burst at player when collected (matching treasure color)
- **Score Tracking**: TreasureCollectionManager tracks total points per player
- Treasure colors: Gold (coins), Light blue (gems), Orange-gold (chalice)

### User Interface
- Screen-space HUD attached to player entity
- Dig button with cheerful beach theme colors
- Visual cooldown indicator overlay

## Reference Game
Shovel Up! (casual digging/collecting game)

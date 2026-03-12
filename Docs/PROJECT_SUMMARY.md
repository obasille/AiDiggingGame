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

## Reference Game
Shovel Up! (casual digging/collecting game)

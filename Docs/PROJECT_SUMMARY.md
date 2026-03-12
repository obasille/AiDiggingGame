# Project Summary

## Game Type
Surface Digging Game (Shovel Up! style, simplified)

## Core Loop
Dig holes in the ground → Find and collect treasures → Return to surface → Sell loot and upgrade equipment → Repeat

## Current Systems
- **DiggingSpot**: Trigger-based detection zones where players can dig. When a player enters a DiggingSpot, the `PlayerEnteredDiggingSpot` event is fired. When a player exits, the `PlayerExitedDiggingSpot` event is fired.
- **Dig Button HUD**: A screen-space UI button that appears when the player enters a DiggingSpot and disappears when they leave. Positioned in the lower-right corner for easy thumb access on mobile devices. When tapped, it fires the `StartDigging` event to initiate digging mechanics.
- **Digging Mini Game**: A whack-a-mole style mini game that appears when the player taps the dig button. Features a 3x3 grid of tappable "dig holes" where one hole lights up at a time (glowing orange/gold) and the player must tap it within ~1 second before it disappears. After 5 successful hits, the mini game completes and fires the `DiggingComplete` event for reward systems. Includes progress tracking (e.g., "3/5 hits") and hit/miss visual feedback overlays.

## Reference Game
Shovel Up! (casual digging/collecting game)

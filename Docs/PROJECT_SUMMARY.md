# Project Summary

## Game Type
Surface Digging Game (Shovel Up! style, simplified)

## Core Loop
Dig holes in the ground → Find and collect treasures → Return to surface → Sell loot and upgrade equipment → Repeat

## Current Systems
- **DiggingSpot**: Trigger-based detection zones where players can dig. When a player enters a DiggingSpot, the `PlayerEnteredDiggingSpot` event is fired. When a player exits, the `PlayerExitedDiggingSpot` event is fired.
- **Dig Button HUD**: An interactive "Dig" button that appears when the player enters a digging spot and hides when they leave. When tapped, it fires the `StartDigging` event that other systems can listen for to initiate digging mechanics.
- **Dig Button HUD**: A screen-space UI button that appears when the player enters a DiggingSpot and disappears when they leave. Tapping the button triggers the digging action. The button is positioned in the lower-right corner for easy thumb access on mobile devices.

## Reference Game
Shovel Up! (casual digging/collecting game)

# Current Task List

## Milestone 2: Treasures & Collection

1. **context** - Research how treasure spawning and collection works in Shovel Up!.
   - Status: COMPLETE ✅
   - Output: Docs/treasure_collection_reference.md

2. **mesh_gen** - Generate treasure meshes: coins (common), gems (uncommon), golden artifact (rare).
   - Status: COMPLETE ✅
   - Coin: Models/Treasures/Coin_remeshed.glb (0.15m)
   - Gem: Models/Treasures/Gem_remeshed.glb (0.2m)
   - Golden Chalice: Models/Treasures/GoldenChalice_remeshed.glb (0.3m)

3. **scripting** - Create treasure spawning system. Treasures hidden underground, invisible until dug up. Different types with different values.
   - Status: COMPLETE ✅
   - Created: Treasure.ts, TreasureSpawner.ts
   - Templates: CoinTreasure.hstf, GemTreasure.hstf, GoldenChaliceTreasure.hstf
   - Note: Sparkle VFX hints skipped (marketplace unavailable)

4. **scripting** - Implement dig-to-collect mechanic. Detect overlap when digging, pop up animation, auto-collect, collection VFX.
   - Status: COMPLETE ✅
   - Created: TreasureEvents.ts, TreasureRevealParticle.ts, TreasureCollectionManager.ts
   - Updated: Treasure.ts, PlayerDigController.ts, player.hstf, treasure templates
   - Features: Bouncy reveal animation, hover state, curved collection path, color-coded particles

5. **scripting_verification** - Verify treasure spawning and collection work correctly.
   - Status: COMPLETE ✅
   - Fixed: Template property values were 0, treasure types were wrong
   - All systems verified working

6. **Feedback Point** - Test buried treasures and dig-to-collect loop before adding bag/inventory.
   - Status: COMPLETE ✅

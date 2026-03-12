# VFX Assets Search Report - Dirt/Dust Burst Effect

**Date:** Research completed
**Goal:** Find existing VFX assets or templates for a temporary dirt/dust burst effect for the digging mechanic

---

## Summary

**No pre-existing VFX assets or templates were found in the project.** However, the MHS engine provides a native `VfxComponent` that can be used to create visual effects programmatically or by creating a VFX template.

---

## Search Results

### 1. Asset Directory Search
- **Searched:** Entire project directory recursively
- **Found:** No `.vfx` files, no particle files, no VFX-specific assets
- **Templates Found:** Only 3 templates exist:
  - `Templates/GameplayObjects/GroundHole.hstf` (gameplay object)
  - `Templates/player.hstf` (player template)
  - `Templates/space.hstf` (scene/world template)

### 2. VFX-Related Directories
- **Checked:** `Templates/VFX`, `Templates/Effects`, `Assets` directories
- **Result:** None of these directories exist in the project

### 3. Code Analysis
Reviewed all existing scripts for VFX usage:
- **PlayerDigController.ts** - Already has placeholder for VFX:
  - Has `dirtBurstVfxTemplate` property (currently unused)
  - Has `spawnDigVfx()` method ready to spawn VFX template
  - Spawns VFX as `NetworkMode.LocalOnly` (correct for client-side effects)
- **Other scripts** - No VFX usage found

### 4. Native Components Available
The MHS engine provides:
- ✅ **`VfxPlatformComponent`** - Native component for visual effects
- This component can be imported as `VfxComponent` from `meta/worlds`

---

## Current VFX Integration Status

The digging system is **already prepared for VFX integration**:

```typescript
// From PlayerDigController.ts (lines 35-37)
/** Optional VFX template for dirt burst effect */
@property()
dirtBurstVfxTemplate: Maybe<TemplateAsset> = null;

// Spawn method already implemented (lines 217-232)
private spawnDigVfx(position: Vec3): void {
  if (!this.dirtBurstVfxTemplate) {
    return; // Gracefully handles missing VFX
  }
  
  WorldService.get().spawnTemplate({
    templateAsset: this.dirtBurstVfxTemplate,
    networkMode: NetworkMode.LocalOnly, // Client-side only
    position: position,
    rotation: Quaternion.identity,
  });
}
```

---

## Recommendations

Since no existing VFX assets were found, here are the options:

### Option 1: Create a Simple VFX Template (Recommended for Temporary Solution)
1. Create a new template: `Templates/VFX/DirtBurst.hstf`
2. Add a `VfxComponent` to the root entity
3. Configure basic particle properties (color, size, lifetime, velocity)
4. Assign this template to `PlayerDigController.dirtBurstVfxTemplate` property

### Option 2: Use Placeholder Visual (Mesh-Based)
1. Create a simple mesh-based "puff" effect using:
   - Sphere mesh with brown/tan color
   - Scale animation (grow then shrink)
   - Fade out using ColorComponent alpha
   - Auto-destroy after animation completes
2. Less realistic but provides immediate visual feedback

### Option 3: Wait for VFX Marketplace
- Current code gracefully handles missing VFX
- Game is fully playable without VFX
- Can add proper VFX assets later when marketplace is available

---

## Next Steps

To implement a temporary VFX solution:

1. **Create VFX Template:**
   - Use template tools to create `Templates/VFX/DirtBurst.hstf`
   - Add `VfxComponent` to root entity
   - Configure particle properties for dirt/dust effect

2. **Assign to Player:**
   - Open `Templates/player.hstf`
   - Find `PlayerDigController` component
   - Set `dirtBurstVfxTemplate` property to the new VFX template

3. **Test:**
   - Build assets
   - Preview world
   - Press dig button to see VFX spawn at dig location

---

## Technical Notes

### VfxComponent Import
```typescript
import { VfxComponent } from 'meta/worlds';
```

### VFX Spawning Pattern (Already Implemented)
- VFX spawned with `NetworkMode.LocalOnly` (correct - client-side only)
- Position set to dig location (ground level)
- No rotation needed for omnidirectional particle burst
- Template-based spawning allows easy iteration without code changes

### Performance Considerations
- Local-only spawning means no network overhead
- Each client renders their own VFX
- VFX should auto-destroy after effect completes (set lifetime on particles)

---

## Conclusion

**No existing VFX assets found in project.** The code is ready for VFX integration via the `dirtBurstVfxTemplate` property. A simple VFX template using the native `VfxComponent` can be created as a temporary solution until proper VFX assets are available from the marketplace.

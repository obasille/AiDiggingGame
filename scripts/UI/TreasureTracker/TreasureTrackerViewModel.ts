import { uiViewModel, UiViewModel } from 'meta/worlds';

/**
 * TreasureTrackerViewModel
 * 
 * ViewModel for the Treasure Counter HUD UI.
 * Displays the player's current treasure count.
 */
@uiViewModel()
export class TreasureTrackerViewModel extends UiViewModel {
  /**
   * The display text showing the treasure count.
   * Format: "💎 X" where X is the count.
   * Note: Emoji may not render in Noesis, using text fallback.
   */
  public treasureText: string = "0";
}

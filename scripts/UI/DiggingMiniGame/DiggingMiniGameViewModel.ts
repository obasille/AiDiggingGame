import { uiViewModel, UiViewModel, UiEvent } from 'meta/worlds';

/**
 * UiEvents for the 3x3 grid buttons (indices 0-8).
 * Declared at module level for performance (as per Horizon Studio best practices).
 */
export const diggingMiniGameButton0Event = new UiEvent('DiggingMiniGameViewModel-button0Pressed');
export const diggingMiniGameButton1Event = new UiEvent('DiggingMiniGameViewModel-button1Pressed');
export const diggingMiniGameButton2Event = new UiEvent('DiggingMiniGameViewModel-button2Pressed');
export const diggingMiniGameButton3Event = new UiEvent('DiggingMiniGameViewModel-button3Pressed');
export const diggingMiniGameButton4Event = new UiEvent('DiggingMiniGameViewModel-button4Pressed');
export const diggingMiniGameButton5Event = new UiEvent('DiggingMiniGameViewModel-button5Pressed');
export const diggingMiniGameButton6Event = new UiEvent('DiggingMiniGameViewModel-button6Pressed');
export const diggingMiniGameButton7Event = new UiEvent('DiggingMiniGameViewModel-button7Pressed');
export const diggingMiniGameButton8Event = new UiEvent('DiggingMiniGameViewModel-button8Pressed');

/**
 * DiggingMiniGameViewModel
 * 
 * ViewModel for the Digging Mini Game UI.
 * Controls visibility, button states, and progress display.
 */
@uiViewModel()
export class DiggingMiniGameViewModel extends UiViewModel {
  /**
   * Controls whether the mini game UI is visible.
   * Bound to XAML Visibility property on root panel.
   */
  public isVisible: boolean = false;

  /**
   * Progress text showing current hits (e.g., "3/5 hits").
   * Bound to XAML TextBlock.
   */
  public progressText: string = '0/5 hits';

  /**
   * Individual button active states (true = this is the target to tap).
   * Each bound to a button's highlighted/active visual state.
   */
  public button0Active: boolean = false;
  public button1Active: boolean = false;
  public button2Active: boolean = false;
  public button3Active: boolean = false;
  public button4Active: boolean = false;
  public button5Active: boolean = false;
  public button6Active: boolean = false;
  public button7Active: boolean = false;
  public button8Active: boolean = false;

  /**
   * Feedback state for UI ('hit', 'miss', or 'none').
   * Can be used to show brief visual feedback overlay.
   */
  public feedbackState: string = 'none';

  /**
   * Events exposed to XAML for command binding.
   * Each button has its own event for tap handling.
   */
  readonly events = {
    button0Pressed: diggingMiniGameButton0Event,
    button1Pressed: diggingMiniGameButton1Event,
    button2Pressed: diggingMiniGameButton2Event,
    button3Pressed: diggingMiniGameButton3Event,
    button4Pressed: diggingMiniGameButton4Event,
    button5Pressed: diggingMiniGameButton5Event,
    button6Pressed: diggingMiniGameButton6Event,
    button7Pressed: diggingMiniGameButton7Event,
    button8Pressed: diggingMiniGameButton8Event
  };

  /**
   * Updates the active button state.
   * Sets the specified button index as active and all others as inactive.
   * @param activeIndex - The index of the active button (0-8), or -1 for none active
   */
  public setActiveButton(activeIndex: number): void {
    this.button0Active = activeIndex === 0;
    this.button1Active = activeIndex === 1;
    this.button2Active = activeIndex === 2;
    this.button3Active = activeIndex === 3;
    this.button4Active = activeIndex === 4;
    this.button5Active = activeIndex === 5;
    this.button6Active = activeIndex === 6;
    this.button7Active = activeIndex === 7;
    this.button8Active = activeIndex === 8;
  }

  /**
   * Updates the progress display text.
   * @param current - Current successful hits
   * @param required - Required hits to win
   */
  public updateProgress(current: number, required: number): void {
    this.progressText = `${current}/${required} hits`;
  }
}

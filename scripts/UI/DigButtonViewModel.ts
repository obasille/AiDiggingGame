import { uiViewModel, UiViewModel, UiEvent } from 'meta/worlds';

/**
 * UiEvent for when the dig button is pressed.
 * Declared at module level for performance (as per Horizon Studio best practices).
 */
export const digButtonPressedEvent = new UiEvent('DigButtonViewModel-onDigButtonPressed');

/**
 * DigButtonViewModel
 * 
 * ViewModel for the Dig button HUD UI.
 * Controls the visibility of the dig button and handles button press events.
 */
@uiViewModel()
export class DigButtonViewModel extends UiViewModel {
  /**
   * Controls whether the dig button is visible.
   * Bound to XAML Visibility property.
   */
  public isVisible: boolean = false;

  /**
   * Events exposed to XAML for command binding.
   */
  readonly events = {
    digButtonPressed: digButtonPressedEvent
  };
}

import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  CustomUiComponent,
  PlayerService,
  NetworkingService
} from 'meta/worlds';
import { DigButtonViewModel, digButtonPressedEvent } from './DigButtonViewModel';
import { ShowDigButton, HideDigButton, ShowDigButtonPayload, HideDigButtonPayload } from './DigButtonEvents';
import { DigButtonController } from './DigButtonController';

/**
 * DigButtonUIComponent
 * 
 * Component Attachment: UI Entity in the scene (DigButtonUI entity)
 * Component Networking: Local (UI is client-side only)
 * Component Ownership: Not Networked (local UI component)
 * 
 * This component manages the Dig button HUD UI.
 * It connects the DigButtonViewModel to the CustomUiComponent and handles:
 * - Showing the button when ShowDigButton event fires
 * - Hiding the button when HideDigButton event fires
 * - Calling DigButtonController.onDigButtonPressed() when button is tapped
 */
@component()
export class DigButtonUIComponent extends Component {
  /** The ViewModel that controls the UI state */
  private viewModel = new DigButtonViewModel();

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Only run on client side (UI is client-only)
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Get the CustomUiComponent on this entity
    const uiComponent = this.entity.getComponent(CustomUiComponent);
    if (!uiComponent) {
      console.error('[DigButtonUIComponent] CustomUiComponent not found on entity');
      return;
    }

    // Connect the ViewModel to the UI
    uiComponent.dataContext = this.viewModel;

    // Button starts hidden
    this.viewModel.isVisible = false;
  }

  /**
   * Handles the ShowDigButton event.
   * Shows the dig button on the HUD.
   */
  @subscribe(ShowDigButton, { execution: ExecuteOn.Everywhere })
  onShowDigButton(payload: ShowDigButtonPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    this.viewModel.isVisible = true;
  }

  /**
   * Handles the HideDigButton event.
   * Hides the dig button on the HUD.
   */
  @subscribe(HideDigButton, { execution: ExecuteOn.Everywhere })
  onHideDigButton(payload: HideDigButtonPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    this.viewModel.isVisible = false;
  }

  /**
   * Handles the dig button press event from the UI.
   * Finds the DigButtonController on the local player and calls onDigButtonPressed().
   */
  @subscribe(digButtonPressedEvent, { execution: ExecuteOn.Everywhere })
  onDigButtonPressed() {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Get the local player entity
    const localPlayer = PlayerService.get().getLocalPlayer();
    if (!localPlayer) {
      console.error('[DigButtonUIComponent] Local player not found');
      return;
    }

    // Get the DigButtonController component on the player
    const digController = localPlayer.getComponent(DigButtonController);
    if (!digController) {
      console.error('[DigButtonUIComponent] DigButtonController not found on player');
      return;
    }

    // Call the dig button pressed method
    digController.onDigButtonPressed();
  }
}

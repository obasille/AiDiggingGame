import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  CustomUiComponent,
  NetworkingService
} from 'meta/worlds';
import {
  DiggingMiniGameViewModel,
  diggingMiniGameButton0Event,
  diggingMiniGameButton1Event,
  diggingMiniGameButton2Event,
  diggingMiniGameButton3Event,
  diggingMiniGameButton4Event,
  diggingMiniGameButton5Event,
  diggingMiniGameButton6Event,
  diggingMiniGameButton7Event,
  diggingMiniGameButton8Event
} from './DiggingMiniGameViewModel';
import {
  ShowDiggingMiniGame,
  HideDiggingMiniGame,
  ShowDiggingMiniGamePayload,
  HideDiggingMiniGamePayload,
  DiggingMiniGameButtonPressed,
  DiggingMiniGameStateUpdate,
  DiggingMiniGameStateUpdatePayload
} from './DiggingMiniGameEvents';

/**
 * DiggingMiniGameUIComponent
 * 
 * Component Attachment: UI Entity in the scene (DiggingMiniGameUI entity)
 * Component Networking: Local (UI is client-side only)
 * Component Ownership: Not Networked (local UI component)
 * 
 * This component manages the Digging Mini Game UI panel.
 * It connects the DiggingMiniGameViewModel to the CustomUiComponent and handles:
 * - Showing the panel when ShowDiggingMiniGame event fires
 * - Hiding the panel when HideDiggingMiniGame event fires
 * - Updating button states and progress when DiggingMiniGameStateUpdate fires
 * - Forwarding button press events to the DiggingMiniGameController
 */
@component()
export class DiggingMiniGameUIComponent extends Component {
  /** The ViewModel that controls the UI state */
  private viewModel = new DiggingMiniGameViewModel();

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Only run on client side (UI is client-only)
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Get the CustomUiComponent on this entity
    const uiComponent = this.entity.getComponent(CustomUiComponent);
    if (!uiComponent) {
      console.error('[DiggingMiniGameUIComponent] CustomUiComponent not found on entity');
      return;
    }

    // Connect the ViewModel to the UI
    uiComponent.dataContext = this.viewModel;

    // UI starts hidden
    this.viewModel.isVisible = false;
  }

  /**
   * Handles the ShowDiggingMiniGame event.
   * Shows the mini game panel.
   */
  @subscribe(ShowDiggingMiniGame, { execution: ExecuteOn.Everywhere })
  onShowMiniGame(payload: ShowDiggingMiniGamePayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    this.viewModel.isVisible = true;
    this.viewModel.feedbackState = 'none';
  }

  /**
   * Handles the HideDiggingMiniGame event.
   * Hides the mini game panel.
   */
  @subscribe(HideDiggingMiniGame, { execution: ExecuteOn.Everywhere })
  onHideMiniGame(payload: HideDiggingMiniGamePayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    this.viewModel.isVisible = false;
  }

  /**
   * Handles state updates from the game controller.
   * Updates the ViewModel with current game state.
   */
  @subscribe(DiggingMiniGameStateUpdate, { execution: ExecuteOn.Everywhere })
  onStateUpdate(payload: DiggingMiniGameStateUpdatePayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Update progress display
    this.viewModel.updateProgress(payload.successfulHits, payload.requiredHits);

    // Update active button state
    this.viewModel.setActiveButton(payload.activeButtonIndex);

    // Update feedback state
    this.viewModel.feedbackState = payload.lastTapFeedback;
  }

  // ============ Button Press Event Handlers ============
  // Each button fires a specific UiEvent from XAML, we convert to a single
  // DiggingMiniGameButtonPressed LocalEvent with the button index

  @subscribe(diggingMiniGameButton0Event, { execution: ExecuteOn.Everywhere })
  onButton0Pressed() {
    this.handleButtonPress(0);
  }

  @subscribe(diggingMiniGameButton1Event, { execution: ExecuteOn.Everywhere })
  onButton1Pressed() {
    this.handleButtonPress(1);
  }

  @subscribe(diggingMiniGameButton2Event, { execution: ExecuteOn.Everywhere })
  onButton2Pressed() {
    this.handleButtonPress(2);
  }

  @subscribe(diggingMiniGameButton3Event, { execution: ExecuteOn.Everywhere })
  onButton3Pressed() {
    this.handleButtonPress(3);
  }

  @subscribe(diggingMiniGameButton4Event, { execution: ExecuteOn.Everywhere })
  onButton4Pressed() {
    this.handleButtonPress(4);
  }

  @subscribe(diggingMiniGameButton5Event, { execution: ExecuteOn.Everywhere })
  onButton5Pressed() {
    this.handleButtonPress(5);
  }

  @subscribe(diggingMiniGameButton6Event, { execution: ExecuteOn.Everywhere })
  onButton6Pressed() {
    this.handleButtonPress(6);
  }

  @subscribe(diggingMiniGameButton7Event, { execution: ExecuteOn.Everywhere })
  onButton7Pressed() {
    this.handleButtonPress(7);
  }

  @subscribe(diggingMiniGameButton8Event, { execution: ExecuteOn.Everywhere })
  onButton8Pressed() {
    this.handleButtonPress(8);
  }

  /**
   * Helper method to handle button presses.
   * Sends DiggingMiniGameButtonPressed event to the controller.
   */
  private handleButtonPress(buttonIndex: number): void {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Send event to controller for processing
    this.sendLocalEvent(DiggingMiniGameButtonPressed, {
      buttonIndex: buttonIndex
    });
  }
}

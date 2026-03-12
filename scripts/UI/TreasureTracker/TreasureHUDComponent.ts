import {
  component,
  Component,
  OnEntityStartEvent,
  ExecuteOn,
  subscribe,
  CustomUiComponent,
  NetworkingService,
} from 'meta/worlds';
import { TreasureTrackerViewModel } from './TreasureTrackerViewModel';
import { TreasureCountUpdated, TreasureCountUpdatedPayload } from './TreasureTrackerEvents';

/**
 * TreasureHUDComponent
 * 
 * Component Attachment: UI Entity in the scene (TreasureTrackerHUD entity)
 * Component Networking: Local (UI is client-side only)
 * Component Ownership: Not Networked (local UI component)
 * 
 * This component manages the Treasure Counter HUD UI.
 * It connects the TreasureTrackerViewModel to the CustomUiComponent on this entity
 * and updates the display when TreasureCountUpdated LocalEvent fires.
 * 
 * Note: This component is attached to the UI entity (not the player entity).
 * It subscribes to TreasureCountUpdated events which are sent as LocalEvents
 * from TreasureTrackerComponent on the player entity.
 */
@component()
export class TreasureHUDComponent extends Component {
  /** The ViewModel that controls the UI state */
  private viewModel: TreasureTrackerViewModel | null = null;

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Only run on client side (UI is client-only)
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Get the CustomUiComponent on this entity
    const uiComponent = this.entity.getComponent(CustomUiComponent);
    if (!uiComponent) {
      console.error('[TreasureHUDComponent] CustomUiComponent not found on entity');
      return;
    }

    // Create and connect the ViewModel to the UI
    this.viewModel = new TreasureTrackerViewModel();
    uiComponent.dataContext = this.viewModel;

    // Initialize with 0 treasures
    this.viewModel.treasureText = '0';
  }

  /**
   * Handles the TreasureCountUpdated LocalEvent.
   * Updates the HUD to display the new treasure count.
   */
  @subscribe(TreasureCountUpdated, { execution: ExecuteOn.Everywhere })
  onTreasureCountUpdated(payload: TreasureCountUpdatedPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Update the ViewModel with the new count
    if (this.viewModel) {
      this.viewModel.treasureText = payload.treasureCount.toString();
    }
  }
}

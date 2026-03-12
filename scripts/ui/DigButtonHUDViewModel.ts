/**
 * DigButtonHUDViewModel - ViewModel for the dig button HUD
 * 
 * Component Attachment: Child entity of Player (DigButtonHUD entity in player.hstf)
 * Component Networking: Local (UI is client-side only)
 * Component Ownership: Not Networked (local UI state)
 * 
 * This ViewModel handles the dig button UI state and communicates with
 * the PlayerDigController via LocalEvents sent to the player entity.
 */

import {
  Component,
  component,
  subscribe,
  ExecuteOn,
  OnEntityStartEvent,
  uiViewModel,
  UiViewModel,
  UiEvent,
  CustomUiComponent,
} from 'meta/worlds';
import type { Maybe, Entity } from 'meta/worlds';

import {
  PlayerDigButtonPressed,
  PlayerDigCooldownChanged,
  PlayerDigCooldownChangedPayload,
} from '../player/PlayerDigController';

// ============================================================================
// Module-Level Events (CRITICAL: Must be outside class for performance)
// ============================================================================

/**
 * UiEvent fired when the dig button is pressed in the UI.
 * This triggers the ViewModel to send the LocalEvent to the controller.
 */
const digButtonPressedEvent = new UiEvent('DigButtonHUDViewModel-onDigButtonPressed');

// ============================================================================
// ViewModel
// ============================================================================

/**
 * ViewModel for the Dig Button HUD.
 * Exposes properties for UI binding and events for button interactions.
 */
@uiViewModel()
export class DigButtonHUDViewModel extends UiViewModel {
  // UI-bound properties (primitives only)
  public cooldownOverlayOpacity: number = 0;
  public isOnCooldown: boolean = false;
  
  // Events exposed to XAML
  readonly events = {
    digButtonPressed: digButtonPressedEvent,
  };
}

// ============================================================================
// Component
// ============================================================================

/**
 * Controller component that manages the DigButtonHUDViewModel.
 * Connects the ViewModel to the CustomUiComponent and handles events.
 * 
 * Component Attachment: Child entity of Player (DigButtonHUD entity)
 * Component Networking: Local
 * Component Ownership: Not Networked
 */
@component({
  description: 'Controls the Dig Button HUD ViewModel and handles UI events',
})
export class DigButtonHUDController extends Component {
  private viewModel = new DigButtonHUDViewModel();
  private uiComponent: Maybe<CustomUiComponent> = null;
  private playerEntity: Maybe<Entity> = null;
  private isInitialized: boolean = false;

  /**
   * Initialize the ViewModel and connect to CustomUiComponent.
   */
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart(): void {
    // Get player entity by traversing up the hierarchy
    // DigButtonHUD is a child of the Player entity
    this.playerEntity = this.entity.parent?.parent ?? null;
    
    if (!this.playerEntity) {
      console.error('DigButtonHUDController: Could not find player entity in hierarchy!');
      return;
    }

    this.uiComponent = this.entity.getComponent(CustomUiComponent);
    if (!this.uiComponent) {
      console.error('DigButtonHUDController: No CustomUiComponent found on entity!');
      return;
    }

    // Connect ViewModel to UI
    this.uiComponent.dataContext = this.viewModel;
    this.isInitialized = true;
  }

  /**
   * Handle dig button press from UI.
   * Forwards the event to the PlayerDigController via LocalEvent on the player entity.
   */
  @subscribe(digButtonPressedEvent, { execution: ExecuteOn.Everywhere })
  onDigButtonPressed(): void {
    if (!this.playerEntity) {
      return;
    }

    // Send LocalEvent to PlayerDigController on the player entity
    this.sendLocalEvent(PlayerDigButtonPressed, {}, this.playerEntity);
  }

  /**
   * Handle cooldown state changes from PlayerDigController.
   * Updates the ViewModel to reflect cooldown visual state.
   */
  @subscribe(PlayerDigCooldownChanged, { execution: ExecuteOn.Everywhere })
  onCooldownChanged(payload: PlayerDigCooldownChangedPayload): void {
    if (!this.isInitialized) {
      return;
    }

    // Update ViewModel properties for UI binding
    this.viewModel.isOnCooldown = payload.isOnCooldown;
    
    // Show overlay when on cooldown (opacity 0.5), hide when ready (opacity 0)
    this.viewModel.cooldownOverlayOpacity = payload.isOnCooldown ? 0.5 : 0;
  }
}

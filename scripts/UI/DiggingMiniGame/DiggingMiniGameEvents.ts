import { LocalEvent, type Maybe, type Entity } from 'meta/worlds';

/**
 * Payload for the ShowDiggingMiniGame event.
 * Contains the player and digging spot entities for context.
 */
export class ShowDiggingMiniGamePayload {
  /** The player entity that triggered the mini game */
  public readonly playerEntity: Maybe<Entity> = null;
  /** The digging spot entity where the mini game is occurring */
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * Payload for the HideDiggingMiniGame event.
 */
export class HideDiggingMiniGamePayload {}

/**
 * Payload for the DiggingMiniGameButtonPressed event.
 * Contains the index of the button that was pressed (0-8 for 3x3 grid).
 */
export class DiggingMiniGameButtonPressedPayload {
  /** The index of the button pressed (0-8) */
  public readonly buttonIndex: number = 0;
}

/**
 * Payload for the DiggingMiniGameStateUpdate event.
 * Contains the current game state for UI updates.
 */
export class DiggingMiniGameStateUpdatePayload {
  /** Current number of successful hits */
  public readonly successfulHits: number = 0;
  /** Required hits to win */
  public readonly requiredHits: number = 5;
  /** Currently active button index (-1 if none) */
  public readonly activeButtonIndex: number = -1;
  /** Feedback for last tap: 'hit', 'miss', or 'none' */
  public readonly lastTapFeedback: string = 'none';
}

/**
 * Payload for the DiggingComplete event.
 * Contains the player and digging spot entities for reward systems to use.
 */
export class DiggingCompletePayload {
  /** The player entity that completed the digging */
  public readonly playerEntity: Maybe<Entity> = null;
  /** The digging spot entity where digging was completed */
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * Event fired to show the digging mini game UI.
 * Fired by DiggingMiniGameController when StartDigging event is received.
 */
export const ShowDiggingMiniGame = new LocalEvent(
  'DiggingMiniGameShowEvent',
  ShowDiggingMiniGamePayload
);

/**
 * Event fired to hide the digging mini game UI.
 * Fired when game ends (success or cancellation).
 */
export const HideDiggingMiniGame = new LocalEvent(
  'DiggingMiniGameHideEvent',
  HideDiggingMiniGamePayload
);

/**
 * Event fired when a grid button is pressed in the mini game.
 * UI components fire this, controller subscribes to process the tap.
 */
export const DiggingMiniGameButtonPressed = new LocalEvent(
  'DiggingMiniGameButtonPressedEvent',
  DiggingMiniGameButtonPressedPayload
);

/**
 * Event fired to update the mini game UI state.
 * Controller fires this, UI subscribes to update display.
 */
export const DiggingMiniGameStateUpdate = new LocalEvent(
  'DiggingMiniGameStateUpdateEvent',
  DiggingMiniGameStateUpdatePayload
);

/**
 * Event fired when the player successfully completes the digging mini game.
 * Other systems (rewards, progression) can subscribe to this event.
 */
export const DiggingComplete = new LocalEvent(
  'DiggingMiniGameDiggingCompleteEvent',
  DiggingCompletePayload
);

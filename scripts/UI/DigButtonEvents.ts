import { LocalEvent, type Maybe, type Entity } from 'meta/worlds';

/**
 * Payload for the ShowDigButton event.
 * Contains the digging spot entity that triggered the show.
 */
export class ShowDigButtonPayload {
  /** The digging spot entity that the player is near */
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * Payload for the HideDigButton event.
 */
export class HideDigButtonPayload {}

/**
 * Payload for the StartDigging event.
 * Contains references to the player and digging spot.
 */
export class StartDiggingPayload {
  /** The player entity that is starting to dig */
  public readonly playerEntity: Maybe<Entity> = null;
  /** The digging spot entity where the player is digging */
  public readonly diggingSpotEntity: Maybe<Entity> = null;
}

/**
 * Event fired to show the dig button on the HUD.
 * UI components subscribe to this event to display the dig button.
 */
export const ShowDigButton = new LocalEvent(
  'DigButtonShowEvent',
  ShowDigButtonPayload
);

/**
 * Event fired to hide the dig button on the HUD.
 * UI components subscribe to this event to hide the dig button.
 */
export const HideDigButton = new LocalEvent(
  'DigButtonHideEvent',
  HideDigButtonPayload
);

/**
 * Event fired when the player taps the dig button.
 * Other systems (like the digging mechanic) can subscribe to this event
 * to react to the player starting to dig.
 */
export const StartDigging = new LocalEvent(
  'DigButtonStartDiggingEvent',
  StartDiggingPayload
);

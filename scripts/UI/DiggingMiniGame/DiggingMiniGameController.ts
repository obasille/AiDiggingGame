import {
  component,
  Component,
  OnEntityStartEvent,
  OnWorldUpdateEvent,
  OnWorldUpdateEventPayload,
  ExecuteOn,
  subscribe,
  NetworkingService,
  WorldService,
  type Maybe,
  type Entity
} from 'meta/worlds';
import {
  StartDigging,
  StartDiggingPayload,
  HideDigButton,
  ShowDigButton
} from '../DigButtonEvents';
import {
  ShowDiggingMiniGame,
  HideDiggingMiniGame,
  DiggingMiniGameButtonPressed,
  DiggingMiniGameButtonPressedPayload,
  DiggingMiniGameStateUpdate,
  DiggingComplete
} from './DiggingMiniGameEvents';

/** Duration in seconds that a target stays active before deactivating */
const TARGET_ACTIVE_DURATION = 1.0;

/** Delay in seconds before next target appears after one deactivates */
const TARGET_COOLDOWN_DURATION = 0.3;

/** Number of successful hits required to win */
const REQUIRED_HITS = 5;

/** Total number of buttons in the 3x3 grid */
const GRID_SIZE = 9;

/**
 * DiggingMiniGameController Component
 * 
 * Component Attachment: Player entity (attached to player template alongside DigButtonController)
 * Component Networking: Client-owned (attached to player)
 * Component Ownership: Client (local player owns this)
 * 
 * This component manages the whack-a-mole style digging mini game logic.
 * It listens for StartDigging event, manages game state, randomly activates targets,
 * processes player taps, and fires DiggingComplete when the player wins.
 * 
 * All logic runs on the client since this is attached to the player entity.
 * The DiggingComplete event can be used by other systems to grant rewards.
 */
@component()
export class DiggingMiniGameController extends Component {
  /** Whether the mini game is currently active */
  private isGameActive: boolean = false;

  /** Current number of successful hits */
  private successfulHits: number = 0;

  /** Index of currently active button (-1 if none) */
  private activeButtonIndex: number = -1;

  /** Time when the current target was activated */
  private targetActivatedTime: number = 0;

  /** Time when the last target was deactivated (for cooldown) */
  private targetDeactivatedTime: number = 0;

  /** Whether we're in cooldown between targets */
  private inCooldown: boolean = false;

  /** Last tap feedback for UI ('hit', 'miss', 'none') */
  private lastTapFeedback: string = 'none';

  /** The player entity playing the mini game */
  private currentPlayerEntity: Maybe<Entity> = null;

  /** The digging spot entity where the mini game was started */
  private currentDiggingSpotEntity: Maybe<Entity> = null;

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // Component initialization - nothing specific needed
  }

  /**
   * Handles the StartDigging event from DigButtonController.
   * This starts the mini game when the player taps the dig button.
   * 
   * Runs on the owning client since this component is attached to the player.
   */
  @subscribe(StartDigging, { execution: ExecuteOn.Everywhere })
  onStartDigging(payload: StartDiggingPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Don't start if game is already active
    if (this.isGameActive) {
      return;
    }

    // Store context for DiggingComplete event later
    this.currentPlayerEntity = payload.playerEntity;
    this.currentDiggingSpotEntity = payload.diggingSpotEntity;

    // Start the mini game
    this.startGame();
  }

  /**
   * Handles button press events from the UI.
   * Checks if the pressed button matches the active target.
   */
  @subscribe(DiggingMiniGameButtonPressed, { execution: ExecuteOn.Everywhere })
  onButtonPressed(payload: DiggingMiniGameButtonPressedPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Ignore if game is not active
    if (!this.isGameActive) {
      return;
    }

    // Process the tap
    this.processTap(payload.buttonIndex);
  }

  /**
   * Game update loop - handles target timing.
   * Runs every frame while game is active.
   */
  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onWorldUpdate(payload: OnWorldUpdateEventPayload) {
    // Only process on client side
    if (!NetworkingService.get().isPlayerContext()) {
      return;
    }

    // Only process if game is active
    if (!this.isGameActive) {
      return;
    }

    const currentTime = WorldService.get().getWorldTime();

    // Handle cooldown between targets
    if (this.inCooldown) {
      if (currentTime - this.targetDeactivatedTime >= TARGET_COOLDOWN_DURATION) {
        this.inCooldown = false;
        this.activateRandomTarget();
      }
      return;
    }

    // Check if active target timed out
    if (this.activeButtonIndex >= 0) {
      if (currentTime - this.targetActivatedTime >= TARGET_ACTIVE_DURATION) {
        // Target timed out - player missed
        this.deactivateTarget();
      }
    }
  }

  /**
   * Starts the mini game.
   */
  private startGame(): void {
    this.isGameActive = true;
    this.successfulHits = 0;
    this.activeButtonIndex = -1;
    this.lastTapFeedback = 'none';
    this.inCooldown = false;

    // Hide the dig button while mini game is active
    this.sendLocalEvent(HideDigButton, {});

    // Show the mini game UI
    this.sendLocalEvent(ShowDiggingMiniGame, {
      playerEntity: this.currentPlayerEntity,
      diggingSpotEntity: this.currentDiggingSpotEntity
    });

    // Send initial state update
    this.sendStateUpdate();

    // Activate the first target
    this.activateRandomTarget();
  }

  /**
   * Ends the mini game (either success or cancellation).
   */
  private endGame(success: boolean): void {
    this.isGameActive = false;
    this.activeButtonIndex = -1;

    // Hide the mini game UI
    this.sendLocalEvent(HideDiggingMiniGame, {});

    if (success) {
      // Fire DiggingComplete event for reward systems
      this.sendLocalEvent(DiggingComplete, {
        playerEntity: this.currentPlayerEntity,
        diggingSpotEntity: this.currentDiggingSpotEntity
      });
    } else {
      // Show the dig button again if cancelled/failed
      this.sendLocalEvent(ShowDigButton, {
        diggingSpotEntity: this.currentDiggingSpotEntity
      });
    }

    // Clear context
    this.currentPlayerEntity = null;
    this.currentDiggingSpotEntity = null;
  }

  /**
   * Activates a random button as the target.
   */
  private activateRandomTarget(): void {
    // Pick a random button, avoiding the last active one for variety
    let newIndex: number;
    do {
      newIndex = Math.floor(Math.random() * GRID_SIZE);
    } while (newIndex === this.activeButtonIndex && GRID_SIZE > 1);

    this.activeButtonIndex = newIndex;
    this.targetActivatedTime = WorldService.get().getWorldTime();
    this.lastTapFeedback = 'none';

    // Send state update to UI
    this.sendStateUpdate();
  }

  /**
   * Deactivates the current target (player missed or timed out).
   */
  private deactivateTarget(): void {
    this.activeButtonIndex = -1;
    this.targetDeactivatedTime = WorldService.get().getWorldTime();
    this.inCooldown = true;

    // Send state update to UI
    this.sendStateUpdate();
  }

  /**
   * Processes a tap on a button.
   */
  private processTap(buttonIndex: number): void {
    if (buttonIndex === this.activeButtonIndex) {
      // Hit!
      this.successfulHits++;
      this.lastTapFeedback = 'hit';

      // Check for win condition
      if (this.successfulHits >= REQUIRED_HITS) {
        // Send final state update before ending
        this.sendStateUpdate();
        this.endGame(true);
        return;
      }

      // Deactivate and go to cooldown for next target
      this.activeButtonIndex = -1;
      this.targetDeactivatedTime = WorldService.get().getWorldTime();
      this.inCooldown = true;
    } else {
      // Miss - just visual feedback, don't penalize
      this.lastTapFeedback = 'miss';
    }

    // Send state update to UI
    this.sendStateUpdate();
  }

  /**
   * Sends a state update event to the UI.
   */
  private sendStateUpdate(): void {
    this.sendLocalEvent(DiggingMiniGameStateUpdate, {
      successfulHits: this.successfulHits,
      requiredHits: REQUIRED_HITS,
      activeButtonIndex: this.activeButtonIndex,
      lastTapFeedback: this.lastTapFeedback
    });
  }
}

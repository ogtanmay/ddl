import Phaser from 'phaser';
import { EventBus, GAME_EVENTS, VirtualInputState } from '../EventBus';
import { AudioEngine } from '../systems/AudioEngine';
import { WorldManager } from '../systems/WorldManager';
import { Direction, PlayerActionAnim } from '../types';

export class PlayerController {
  public sprite: Phaser.Physics.Arcade.Sprite;
  private shadow: Phaser.GameObjects.Image;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
  };
  private virtualInput: VirtualInputState = {
    moveX: 0,
    moveY: 0,
    running: false,
    interactPressed: false,
  };
  private facing: Direction = 'down';
  private lockedActionUntil = 0;
  private currentLockedAnim: PlayerActionAnim | null = null;
  private controlsDisabled = false;
  private onInteractCallback: () => void;
  private unsubAnim?: () => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    facing: Direction,
    onInteract: () => void
  ) {
    this.facing = facing;
    this.onInteractCallback = onInteract;

    this.shadow = scene.add.image(x, y + 28, 'shadow_oval').setDepth(4);
    this.sprite = scene.physics.add
      .sprite(x, y, 'char_aarav', 0)
      .setDepth(10)
      .setCollideWorldBounds(true);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 20);
    body.setOffset(18, 52);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SHIFT: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        E: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        SPACE: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
    }

    this.sprite.play(`char_aarav_idle_${this.facing}`);

    this.unsubAnim = EventBus.on<PlayerActionAnim>(GAME_EVENTS.PLAYER_ANIM_ACTION, (anim) => {
      this.playActionAnim(anim, anim === 'sit' ? 2000 : 650);
    });
  }

  destroy(): void {
    this.unsubAnim?.();
    this.unsubAnim = undefined;
  }

  setVirtualInput(input: Partial<VirtualInputState>): void {
    Object.assign(this.virtualInput, input);
  }

  setControlsDisabled(disabled: boolean): void {
    this.controlsDisabled = disabled;
    if (disabled) {
      this.sprite.setVelocity(0, 0);
      this.sprite.play(`char_aarav_idle_${this.facing}`, true);
    }
  }

  playActionAnim(anim: PlayerActionAnim, durationMs = 650): void {
    this.currentLockedAnim = anim;
    this.lockedActionUntil = performance.now() + durationMs;
    this.sprite.setVelocity(0, 0);
    if (anim === 'talk' || anim === 'interact' || anim === 'farm' || anim === 'cook' || anim === 'sit') {
      this.sprite.play(`char_aarav_${anim}`, true);
    } else {
      this.sprite.play(`char_aarav_${anim}_${this.facing}`, true);
    }
  }

  update(): void {
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 30);
    this.sprite.setDepth(10 + Math.floor(this.sprite.y / 10));

    if (this.controlsDisabled) {
      this.sprite.setVelocity(0, 0);
      return;
    }

    if (
      (this.wasd && (Phaser.Input.Keyboard.JustDown(this.wasd.E) || Phaser.Input.Keyboard.JustDown(this.wasd.SPACE)))
    ) {
      this.onInteractCallback();
      return;
    }

    if (performance.now() < this.lockedActionUntil && this.currentLockedAnim) {
      this.sprite.setVelocity(0, 0);
      return;
    }

    let vx = this.virtualInput.moveX;
    let vy = this.virtualInput.moveY;

    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;
    }

    const len = Math.hypot(vx, vy);
    const isRunning = Boolean(this.wasd?.SHIFT.isDown || this.virtualInput.running);
    const speed = isRunning ? 245 : 155;

    if (len > 0.12) {
      const nx = vx / Math.max(1, len);
      const ny = vy / Math.max(1, len);
      this.sprite.setVelocity(nx * speed, ny * speed);

      if (Math.abs(nx) > Math.abs(ny)) {
        this.facing = nx < 0 ? 'left' : 'right';
      } else {
        this.facing = ny < 0 ? 'up' : 'down';
      }

      const mode = isRunning ? 'run' : 'walk';
      this.sprite.play(`char_aarav_${mode}_${this.facing}`, true);
      AudioEngine.playFootstep(isRunning);
    } else {
      this.sprite.setVelocity(0, 0);
      this.sprite.play(`char_aarav_idle_${this.facing}`, true);
    }

    const state = WorldManager.getState();
    state.playerX = Math.round(this.sprite.x);
    state.playerY = Math.round(this.sprite.y);
    state.facing = this.facing;
  }
}

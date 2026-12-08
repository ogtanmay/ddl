import Phaser from 'phaser';
import { EventBus, GAME_EVENTS, VirtualInputState } from '../EventBus';
import { NPCController } from '../controllers/NPCController';
import { PlayerController } from '../controllers/PlayerController';
import { AudioEngine } from '../systems/AudioEngine';
import { FarmingSystem } from '../systems/FarmingSystem';
import { InventorySystem } from '../systems/InventorySystem';
import { PalaceManager } from '../systems/PalaceManager';
import { QuestManager } from '../systems/QuestManager';
import { GAME_MINUTES_PER_REAL_SECOND, TimeWeatherSystem } from '../systems/TimeWeatherSystem';
import { WorldManager } from '../systems/WorldManager';
import { FarmPlotState, NpcDef, PortalDef, RegionDef } from '../types';

interface InteractCandidate {
  dist: number;
  label: string;
  actionType: string;
  execute: () => void;
}

export class WorldScene extends Phaser.Scene {
  private player?: PlayerController;
  private npcCtrl?: NPCController;
  private obstacles?: Phaser.Physics.Arcade.StaticGroup;
  private ambientOverlay?: Phaser.GameObjects.Rectangle;
  private rainEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private farmGraphics: Map<string, { base: Phaser.GameObjects.Image; plant: Phaser.GameObjects.Graphics }> = new Map();
  private collectibleSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private portalCooldownUntil = 0;
  private currentRegion?: RegionDef;
  private hudSyncAccum = 0;
  private lastPromptKey = '';
  private modalOpen = false;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.npcCtrl = new NPCController(this);
    this.buildRegion(WorldManager.getCurrentRegion());

    this.unsubscribers.push(
      EventBus.on(GAME_EVENTS.ZONE_ENTERED, () => {
        this.buildRegion(WorldManager.getCurrentRegion());
      }),
      EventBus.on(GAME_EVENTS.GAME_LOADED, () => {
        this.buildRegion(WorldManager.getCurrentRegion());
      }),
      EventBus.on(GAME_EVENTS.NEW_GAME, () => {
        this.buildRegion(WorldManager.getCurrentRegion());
      }),
      EventBus.on(GAME_EVENTS.TRIGGER_INTERACT, () => {
        this.handleInteract();
      }),
      EventBus.on(GAME_EVENTS.OPEN_MODAL, () => {
        this.modalOpen = true;
        this.player?.setControlsDisabled(true);
      }),
      EventBus.on(GAME_EVENTS.START_DIALOGUE, () => {
        this.modalOpen = true;
        this.player?.setControlsDisabled(true);
      }),
      EventBus.on(GAME_EVENTS.CLOSE_MODAL, () => {
        this.modalOpen = false;
        this.player?.setControlsDisabled(false);
        this.refreshFarmVisuals();
      }),
      EventBus.on<Partial<VirtualInputState>>('input:virtual', (v) => {
        if (v) this.player?.setVirtualInput(v);
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.player?.destroy();
      this.npcCtrl?.clear();
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
  }

  private buildRegion(region: RegionDef): void {
    this.currentRegion = region;
    this.portalCooldownUntil = performance.now() + 900;
    this.player?.destroy();
    this.npcCtrl?.clear();
    this.farmGraphics.clear();
    this.collectibleSprites.clear();

    // Clean existing display objects cleanly
    this.children.removeAll(true);
    this.physics.world.colliders.destroy();

    this.physics.world.setBounds(0, 0, region.width, region.height);
    this.cameras.main.setBounds(0, 0, region.width, region.height);

    // 1. Watercolor Ground Tile
    this.add
      .tileSprite(region.width / 2, region.height / 2, region.width, region.height, `ground_${region.groundTheme}`)
      .setDepth(0);

    // 2. Hand-painted Dirt Paths connecting portals to center
    const pathG = this.add.graphics().setDepth(1);
    const cx = region.width / 2;
    const cy = region.height / 2;
    pathG.lineStyle(46, region.isPalaceSubArea ? 0xcab08a : 0xd6bd94, 0.55);
    for (const p of region.portals) {
      pathG.lineBetween(cx, cy, p.x, p.y);
    }
    if (region.id === 'devgarh_village') {
      pathG.fillStyle(0xd9c29c, 0.55);
      pathG.fillEllipse(cx, cy, 340, 210);
    }

    // 3. River Strip if present
    if (region.hasWaterStrip) {
      const ws = region.hasWaterStrip;
      const wg = this.add.graphics().setDepth(2);
      wg.fillStyle(0x558399, 0.85);
      wg.fillRect(ws.x, ws.y, ws.width, ws.height);
      wg.fillStyle(0x7ca7ba, 0.35);
      for (let x = 40; x < ws.width; x += 120) {
        wg.fillEllipse(x, ws.y + 60 + ((x * 13) % 140), 74, 14);
      }
      // Keep Aarav from walking into deep river (leave bridge walkable!)
      const riverCollider = this.add.rectangle(ws.x + ws.width / 2, ws.y + ws.height / 2 + 30, ws.width, ws.height - 60);
      this.physics.add.existing(riverCollider, true);
      this.obstacles = this.physics.add.staticGroup();
      this.obstacles.add(riverCollider);
    } else {
      this.obstacles = this.physics.add.staticGroup();
    }

    // 4. Region Props & Collisions
    for (const prop of region.props) {
      const texKey = `prop_${prop.kind}`;
      if (this.textures.exists(texKey)) {
        const img = this.add.image(prop.x, prop.y, texKey).setDepth(10 + Math.floor(prop.y / 10));
        if (prop.label) {
          this.add
            .text(prop.x, prop.y + (prop.h ? prop.h / 2 + 12 : 44), prop.label, {
              fontFamily: '"Fraunces", Georgia, serif',
              fontSize: '12px',
              color: '#3B2C22',
              backgroundColor: 'rgba(245, 239, 226, 0.78)',
              padding: { x: 6, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(90);
        }
        if (prop.solid && this.obstacles) {
          const bw = (prop.w ?? img.width) * 0.75;
          const bh = (prop.h ?? img.height) * 0.45;
          const box = this.add.rectangle(prop.x, prop.y + (prop.h ? prop.h * 0.2 : 14), bw, bh);
          this.physics.add.existing(box, true);
          this.obstacles.add(box);
        }
      }
    }

    // 5. Portals (Signposts / Archway Markers)
    for (const portal of region.portals) {
      const pg = this.add.graphics().setDepth(5);
      pg.fillStyle(0xc85a32, 0.18);
      pg.fillRoundedRect(portal.x - portal.width / 2, portal.y - portal.height / 2, portal.width, portal.height, 12);
      pg.lineStyle(1.5, 0x8c5e3c, 0.55);
      pg.strokeRoundedRect(portal.x - portal.width / 2, portal.y - portal.height / 2, portal.width, portal.height, 12);

      this.add
        .text(portal.x, portal.y, portal.label, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#2B1E16',
          backgroundColor: 'rgba(245, 239, 226, 0.88)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(95);
    }

    // 6. Interactive Spots (Beds, Kitchen, Tea Stall, Puzzles, Inscriptions, Easels)
    for (const spot of region.interactives) {
      const ring = this.add.graphics().setDepth(6);
      ring.lineStyle(2, 0xd99b26, 0.85);
      ring.strokeCircle(spot.x, spot.y, 18);
      ring.fillStyle(0xf5efe2, 0.65);
      ring.fillCircle(spot.x, spot.y, 10);

      this.add
        .text(spot.x, spot.y - 26, spot.label, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '11px',
          color: '#4A3525',
          backgroundColor: 'rgba(245, 239, 226, 0.88)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(92);
    }

    // 7. Collectibles
    const state = WorldManager.getState();
    for (const col of region.collectibles) {
      if (state.collectedIds.includes(col.id)) continue;
      const itemDef = InventorySystem.getItemDef(col.itemId);
      const container = this.add.container(col.x, col.y).setDepth(15);
      const glow = this.add.image(0, 0, 'spark_gold').setScale(1.8);
      const dot = this.add.circle(0, 0, 8, Phaser.Display.Color.HexStringToColor(itemDef?.iconColor ?? '#D99B26').color);
      dot.setStrokeStyle(1.8, 0x2b1e16);
      const lbl = this.add
        .text(0, -18, col.label, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '10px',
          color: '#2B1E16',
          backgroundColor: 'rgba(245,239,226,0.86)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5);
      container.add([glow, dot, lbl]);
      this.tweens.add({
        targets: glow,
        scale: 2.3,
        alpha: 0.55,
        duration: 1100,
        yoyo: true,
        repeat: -1,
      });
      this.collectibleSprites.set(col.id, container);
    }

    // 8. Farm Plots (Farmlands)
    if (region.id === 'farmlands') {
      for (const plot of state.farmPlots) {
        const base = this.add.image(plot.x, plot.y, 'plot_untilled').setDepth(4);
        const plant = this.add.graphics().setDepth(12);
        this.farmGraphics.set(plot.id, { base, plant });
      }
      this.refreshFarmVisuals();
    }

    // 9. Spawn Aarav & Scheduled NPCs
    this.player = new PlayerController(this, state.playerX, state.playerY, state.facing, () =>
      this.handleInteract()
    );
    if (this.obstacles) {
      this.physics.add.collider(this.player.sprite, this.obstacles);
    }

    this.npcCtrl?.spawnForZone(region.id);
    if (this.npcCtrl) {
      for (const ent of this.npcCtrl.getEntities()) {
        this.physics.add.collider(this.player.sprite, ent.sprite);
      }
    }

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    // 10. Day/Night Watercolor Atmospheric Overlay
    this.ambientOverlay = this.add
      .rectangle(0, 0, 2400, 1600, 0xfff3d6, 0.04)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(500);

    // 11. Monsoon Rain Emitter
    this.rainEmitter = this.add
      .particles(0, 0, 'rain_drop', {
        x: { min: 0, max: region.width },
        y: { min: -40, max: region.height - 80 },
        lifespan: 700,
        speedY: { min: 360, max: 520 },
        speedX: { min: -70, max: -40 },
        quantity: 6,
        frequency: 45,
        scale: 1,
        emitting: false,
      })
      .setDepth(480);

    this.updateAtmosphereVisuals();
  }

  private refreshFarmVisuals(): void {
    const state = WorldManager.getState();
    for (const plot of state.farmPlots) {
      const entry = this.farmGraphics.get(plot.id);
      if (!entry) continue;
      entry.base.setTexture(
        !plot.tilled ? 'plot_untilled' : plot.watered ? 'plot_watered' : 'plot_tilled'
      );
      entry.plant.clear();
      if (!plot.cropId) continue;

      const crop = FarmingSystem.getCrop(plot.cropId);
      const color = Phaser.Display.Color.HexStringToColor(crop?.tintColor ?? '#4E7A58').color;

      if (plot.stage === 0) {
        entry.plant.fillStyle(0xd9b882, 1);
        for (const dx of [-12, 0, 12]) {
          entry.plant.fillCircle(plot.x + dx, plot.y, 2.5);
        }
      } else if (plot.stage === 1) {
        entry.plant.fillStyle(0x6fa35b, 1);
        for (const dx of [-12, 0, 12]) {
          entry.plant.fillEllipse(plot.x + dx, plot.y - 4, 6, 10);
        }
      } else if (plot.stage === 2) {
        entry.plant.fillStyle(0x4e7a58, 1);
        for (const dx of [-14, 0, 14]) {
          entry.plant.fillCircle(plot.x + dx, plot.y - 6, 9);
        }
      } else if (plot.stage === 3) {
        entry.plant.fillStyle(0x4e7a58, 1);
        for (const dx of [-14, 0, 14]) {
          entry.plant.fillCircle(plot.x + dx, plot.y - 6, 10);
        }
        entry.plant.fillStyle(color, 1);
        for (const dx of [-14, 0, 14]) {
          entry.plant.fillCircle(plot.x + dx, plot.y - 11, 5.5);
        }
      }
    }
  }

  private updateAtmosphereVisuals(): void {
    const state = WorldManager.getState();
    const isInterior =
      state.currentZone === 'aarav_home' || this.currentRegion?.isPalaceSubArea;
    if (this.ambientOverlay) {
      const tint = TimeWeatherSystem.getAmbientTint(state.minuteOfDay, state.weather);
      this.ambientOverlay.setFillStyle(
        tint.color,
        isInterior ? Math.min(0.18, tint.alpha * 0.5) : tint.alpha
      );
    }
    if (this.rainEmitter) {
      const shouldRain = state.weather === 'Rain' && !isInterior;
      if (shouldRain && !this.rainEmitter.emitting) {
        this.rainEmitter.start();
      } else if (!shouldRain && this.rainEmitter.emitting) {
        this.rainEmitter.stop();
      }
    }
  }

  private findNearestCandidate(): InteractCandidate | null {
    if (!this.player || !this.currentRegion) return null;
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    const state = WorldManager.getState();
    const candidates: InteractCandidate[] = [];

    // 1. NPCs
    for (const ent of this.npcCtrl?.getEntities() ?? []) {
      const d = Math.hypot(ent.sprite.x - px, ent.sprite.y - py);
      if (d <= 74) {
        candidates.push({
          dist: d,
          label: `Talk to ${ent.def.name}`,
          actionType: 'talk',
          execute: () => this.interactWithNpc(ent.def),
        });
      }
    }

    // 2. Collectibles
    for (const col of this.currentRegion.collectibles) {
      if (state.collectedIds.includes(col.id)) continue;
      const d = Math.hypot(col.x - px, col.y - py);
      if (d <= 62) {
        candidates.push({
          dist: d,
          label: `Collect ${col.label}`,
          actionType: 'collect',
          execute: () => {
            state.collectedIds.push(col.id);
            InventorySystem.addItem(state, col.itemId, col.quantity);
            QuestManager.recordEvent(state, 'collect', col.itemId, col.quantity);
            if (col.itemId === 'relic_palace_key') {
              state.storyFlags.palace_gate_open = true;
            }
            this.collectibleSprites.get(col.id)?.destroy();
            this.collectibleSprites.delete(col.id);
            this.player?.playActionAnim('interact', 500);
            AudioEngine.playChime();
            EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
              message: `Collected ${col.quantity}× ${col.label}`,
              tone: 'success',
            });
            WorldManager.notify();
          },
        });
      }
    }

    // 3. Farm Plots
    if (this.currentRegion.id === 'farmlands') {
      for (const plot of state.farmPlots) {
        const d = Math.hypot(plot.x - px, plot.y - py);
        if (d <= 58) {
          let label = 'Till Soil';
          if (plot.cropId && plot.stage === 3) {
            label = `Harvest ${FarmingSystem.getCrop(plot.cropId)?.name ?? 'Crop'}`;
          } else if (plot.tilled && !plot.watered) {
            label = 'Water Plot';
          } else if (plot.tilled && !plot.cropId) {
            label = 'Plant Seed';
          } else if (plot.cropId) {
            const c = FarmingSystem.getCrop(plot.cropId);
            const pct = c ? Math.min(99, Math.round((plot.growthMinutes / c.growthMinutes) * 100)) : 0;
            label = `${c?.name ?? 'Crop'} (${pct}% grown)`;
          }
          candidates.push({
            dist: d,
            label,
            actionType: 'farm',
            execute: () => this.interactWithPlot(plot),
          });
        }
      }
    }

    // 4. Interactive Spots
    for (const spot of this.currentRegion.interactives) {
      const d = Math.hypot(spot.x - px, spot.y - py);
      if (d <= 72) {
        candidates.push({
          dist: d,
          label: spot.label,
          actionType: spot.kind,
          execute: () => this.interactWithSpot(spot.kind, spot.dataId),
        });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates[0];
  }

  private interactWithNpc(npc: NpcDef): void {
    AudioEngine.playClick();
    this.player?.playActionAnim('talk', 700);
    EventBus.emit(GAME_EVENTS.START_DIALOGUE, { npcId: npc.id });
  }

  private interactWithPlot(plot: FarmPlotState): void {
    const state = WorldManager.getState();
    this.player?.playActionAnim('farm', 600);
    AudioEngine.playClick();

    if (!plot.tilled) {
      const res = FarmingSystem.tillPlot(plot);
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.message, tone: 'neutral' });
    } else if (plot.cropId && plot.stage === 3) {
      const res = FarmingSystem.harvestPlot(state, plot);
      AudioEngine.playChime();
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.message, tone: 'success' });
    } else if (!plot.cropId) {
      // Plant first available seasonal seed in Aarav's satchel
      const seasonalSeed = state.inventory.find((slot) => {
        const crop = FarmingSystem.getAllCrops().find((c) => c.seedItemId === slot.itemId);
        return crop && crop.seasons.includes(state.season) && slot.quantity > 0;
      });
      if (!seasonalSeed) {
        EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
          message: `No ${state.season} seeds in bag! Buy seeds from Lata at Village Market.`,
          tone: 'warning',
        });
      } else {
        const res = FarmingSystem.plantSeed(state, plot, seasonalSeed.itemId);
        EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.message, tone: res.ok ? 'success' : 'warning' });
      }
    } else if (!plot.watered) {
      const res = FarmingSystem.waterPlot(state, plot);
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.message, tone: 'neutral' });
    } else {
      const crop = FarmingSystem.getCrop(plot.cropId);
      const pct = crop ? Math.min(99, Math.round((plot.growthMinutes / crop.growthMinutes) * 100)) : 0;
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `${crop?.name ?? 'Crop'} is growing steadily (${pct}%).`,
        tone: 'neutral',
      });
    }

    this.refreshFarmVisuals();
    WorldManager.notify();
  }

  private interactWithSpot(kind: string, dataId?: string): void {
    const state = WorldManager.getState();
    AudioEngine.playClick();

    if (kind === 'bed') {
      this.player?.playActionAnim('sit', 1100);
      TimeWeatherSystem.skipToNextMorning(state);
      FarmingSystem.advanceGrowth(state, 360);
      WorldManager.notify();
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Slept peacefully until 6:00 AM · Day ${state.day} (${state.season}, ${state.weather})`,
        tone: 'story',
      });
      return;
    }

    if (kind === 'bench') {
      this.player?.playActionAnim('sit', 1200);
      TimeWeatherSystem.skipHours(state, 2);
      FarmingSystem.advanceGrowth(state, 120);
      WorldManager.notify();
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Rested peacefully (+2 hours -> ${TimeWeatherSystem.formatClock(state.minuteOfDay)})`,
        tone: 'neutral',
      });
      return;
    }

    if (kind === 'kitchen') {
      this.player?.playActionAnim('cook', 600);
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'cooking' });
      return;
    }

    if (kind === 'tea_stall') {
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'tea_shop' });
      return;
    }

    if (kind === 'market_stall') {
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'shop' });
      return;
    }

    if (kind === 'easel') {
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'painting' });
      return;
    }

    if (kind === 'puzzle' && dataId) {
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'palace_puzzle', dataId });
      return;
    }

    if (kind === 'inscription' && dataId) {
      PalaceManager.readInscription(state, dataId);
      WorldManager.notify();
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'inscription', dataId });
      return;
    }

    if (kind === 'well') {
      state.energy = Math.min(100, state.energy + 12);
      this.player?.playActionAnim('interact', 500);
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: 'Drank cool well water (+12 Energy).',
        tone: 'neutral',
      });
      WorldManager.notify();
      return;
    }

    if (kind === 'notice_board') {
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Devgarh Notice: Season is ${state.season}. Chapter ${state.chapter} events active at the Market & Palace.`,
        tone: 'story',
      });
      return;
    }

    if (kind === 'shrine') {
      AudioEngine.playTempleBell(0.16);
      state.energy = Math.min(100, state.energy + 15);
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: 'A calm bell chimes through the old temple courtyard.',
        tone: 'story',
      });
      WorldManager.notify();
    }
  }

  private handleInteract(): void {
    if (this.modalOpen) return;
    const cand = this.findNearestCandidate();
    if (cand) {
      cand.execute();
    }
  }

  private checkPortals(): void {
    if (!this.player || !this.currentRegion) return;
    if (performance.now() < this.portalCooldownUntil) return;

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    const state = WorldManager.getState();

    for (const portal of this.currentRegion.portals) {
      const halfW = portal.width / 2;
      const halfH = portal.height / 2;
      if (Math.abs(px - portal.x) <= halfW && Math.abs(py - portal.y) <= halfH) {
        if (portal.requiredFlag && !state.storyFlags[portal.requiredFlag]) {
          // Auto-unlock palace gate if Aarav already collected the Brass Lotus Key
          if (
            portal.requiredFlag === 'palace_gate_open' &&
            InventorySystem.hasItem(state, 'relic_palace_key', 1)
          ) {
            state.storyFlags.palace_gate_open = true;
            AudioEngine.playChime();
            EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
              message: 'Unlocked the Royal Courtyard Gate with the Brass Lotus Key!',
              tone: 'story',
            });
          } else {
            this.portalCooldownUntil = performance.now() + 1800;
            EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
              message: portal.lockedMessage ?? 'This passage is currently locked.',
              tone: 'warning',
            });
            return;
          }
        }

        this.tryEnterPortal(portal);
        return;
      }
    }
  }

  private tryEnterPortal(portal: PortalDef): void {
    this.portalCooldownUntil = performance.now() + 1000;
    AudioEngine.playClick();
    WorldManager.changeZone(portal.targetZone, portal.spawnX, portal.spawnY);
  }

  update(_time: number, deltaMs: number): void {
    const deltaSec = Math.min(0.1, deltaMs / 1000);
    if (!this.modalOpen) {
      this.player?.update();
      if (this.currentRegion) {
        this.npcCtrl?.update(deltaSec, this.currentRegion.id);
      }
      this.checkPortals();
      WorldManager.tickSimulation(deltaSec, GAME_MINUTES_PER_REAL_SECOND);
      this.updateAtmosphereVisuals();

      this.hudSyncAccum += deltaSec;
      if (this.hudSyncAccum >= 0.4) {
        this.hudSyncAccum = 0;
        this.refreshFarmVisuals();
        WorldManager.notify();
      }
    }

    const cand = this.modalOpen ? null : this.findNearestCandidate();
    const key = cand ? `${cand.actionType}:${cand.label}` : 'none';
    if (key !== this.lastPromptKey) {
      this.lastPromptKey = key;
      EventBus.emit(GAME_EVENTS.CONTEXT_PROMPT, {
        visible: Boolean(cand),
        label: cand?.label ?? '',
        actionType: cand?.actionType ?? '',
      });
    }
  }
}

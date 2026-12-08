import Phaser from 'phaser';
import { RelationshipManager } from '../systems/RelationshipManager';
import { TimeWeatherSystem } from '../systems/TimeWeatherSystem';
import { WorldManager } from '../systems/WorldManager';
import { NpcDef, ZoneId } from '../types';

export interface ActiveNpcEntity {
  def: NpcDef;
  sprite: Phaser.Physics.Arcade.Sprite;
  shadow: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  targetX: number;
  targetY: number;
  wanderTimer: number;
}

export class NPCController {
  private scene: Phaser.Scene;
  private entities: ActiveNpcEntity[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawnForZone(zoneId: ZoneId): void {
    this.clear();
    const state = WorldManager.getState();
    const period = TimeWeatherSystem.getTimePeriod(state.minuteOfDay);

    for (const npc of RelationshipManager.getAllNpcs()) {
      const sched = npc.schedule[period];
      if (sched.zone !== zoneId) continue;

      const key = `char_${npc.id}`;
      const shadow = this.scene.add.image(sched.x, sched.y + 30, 'shadow_oval').setDepth(4);
      const sprite = this.scene.physics.add
        .sprite(sched.x, sched.y, key, 0)
        .setDepth(10 + Math.floor(sched.y / 10))
        .setImmovable(true);

      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setSize(28, 20);
      body.setOffset(18, 52);

      sprite.play(`${key}_idle_down`);

      const label = this.scene.add
        .text(sched.x, sched.y - 50, npc.name, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '12px',
          color: '#2B1E16',
          backgroundColor: 'rgba(245, 239, 226, 0.85)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(100);

      this.entities.push({
        def: npc,
        sprite,
        shadow,
        label,
        targetX: sched.x,
        targetY: sched.y,
        wanderTimer: 2 + Math.random() * 4,
      });
    }
  }

  getEntities(): ActiveNpcEntity[] {
    return this.entities;
  }

  update(deltaSec: number, zoneId: ZoneId): void {
    const state = WorldManager.getState();
    const period = TimeWeatherSystem.getTimePeriod(state.minuteOfDay);

    // Check if an NPC just arrived or departed due to schedule change
    const activeIds = new Set(this.entities.map((e) => e.def.id));
    const shouldBeHere = RelationshipManager.getAllNpcs().filter(
      (n) => n.schedule[period].zone === zoneId
    );
    if (
      shouldBeHere.length !== this.entities.length ||
      shouldBeHere.some((n) => !activeIds.has(n.id))
    ) {
      this.spawnForZone(zoneId);
      return;
    }

    for (const ent of this.entities) {
      const sched = ent.def.schedule[period];
      ent.wanderTimer -= deltaSec;
      if (ent.wanderTimer <= 0) {
        ent.wanderTimer = 3.5 + Math.random() * 4;
        ent.targetX = sched.x + (Math.random() - 0.5) * 64;
        ent.targetY = sched.y + (Math.random() - 0.5) * 44;
      }

      const dx = ent.targetX - ent.sprite.x;
      const dy = ent.targetY - ent.sprite.y;
      const dist = Math.hypot(dx, dy);
      const key = `char_${ent.def.id}`;

      if (dist > 6) {
        const vx = (dx / dist) * 42;
        const vy = (dy / dist) * 42;
        ent.sprite.setVelocity(vx, vy);
        const dir =
          Math.abs(dx) > Math.abs(dy)
            ? dx < 0
              ? 'left'
              : 'right'
            : dy < 0
              ? 'up'
              : 'down';
        ent.sprite.play(`${key}_walk_${dir}`, true);
      } else {
        ent.sprite.setVelocity(0, 0);
        ent.sprite.play(`${key}_idle_down`, true);
      }

      ent.sprite.setDepth(10 + Math.floor(ent.sprite.y / 10));
      ent.shadow.setPosition(ent.sprite.x, ent.sprite.y + 30);
      ent.label.setPosition(ent.sprite.x, ent.sprite.y - 50);
    }
  }

  clear(): void {
    for (const ent of this.entities) {
      ent.sprite.destroy();
      ent.shadow.destroy();
      ent.label.destroy();
    }
    this.entities = [];
  }
}

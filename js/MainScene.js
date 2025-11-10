// js/MainScene.js

import { Player } from './Player.js';
import { HornetMelee } from './HornetMelee.js';
import { ItemHoneyShard } from './ItemHoneyShard.js'; 

export class MainScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainScene' });
        
        window.GDD_CONFIG = {
            MAX_MOVE_SPEED: 10 * 32,
            MAX_FALL_SPEED: 15 * 32,
            HORIZONTAL_DECELERATION: 1500,
            HORIZONTAL_ACCELERATION: 1000,
            
            FLIGHT_THRUST: 1200,
            WORLD_GRAVITY: 800,

            MAX_FLIGHT_SPEED: 8 * 32
        };
    }

    preload() {
        // ... (код preload залишається без змін) ...
        let graphics = this.make.graphics();

        graphics.fillStyle(0x00ff00); // Зелений (гравець)
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('player_placeholder', 64, 64);
        graphics.clear(); 

        graphics.fillStyle(0x808080); // Сірий (стіна)
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('wall_placeholder', 64, 64);
        graphics.clear(); 
        
        graphics.fillStyle(0xff0000, 0.5); // Червоний (хітбокс списа)
        graphics.fillRect(0, 0, 96, 32);
        graphics.generateTexture('spear_hitbox', 96, 32);
        graphics.clear(); 

        graphics.fillStyle(0x0000ff, 0.5); // Синій (хітбокс AOE)
        graphics.fillCircle(64, 64, 64); 
        graphics.generateTexture('aoe_hitbox', 128, 128);
        graphics.clear(); 

        graphics.fillStyle(0xffff00); // Жовтий (шершень)
        graphics.fillRect(0, 0, 40, 40);
        graphics.generateTexture('hornet_placeholder', 40, 40);
        graphics.clear(); 

        graphics.fillStyle(0xffa500); // Помаранчевий (мед)
        graphics.fillRect(0, 0, 32, 32);
        graphics.generateTexture('honey_shard_placeholder', 32, 32);
        graphics.clear();

        graphics.destroy(); 
    }

    create() {
        this.physics.world.setBounds(0, 0, 800, 600); 
        this.physics.world.gravity.y = GDD_CONFIG.WORLD_GRAVITY;

        this.input.mouse.disableContextMenu();

        this.worldSolid = this.physics.add.staticGroup();
        // ... (код створення стін залишається без змін) ...
        this.worldSolid.create(400, 580, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(10, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(790, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(400, 10, 'wall_placeholder').setScale(12.5, 1).refreshBody();

        this.player = new Player(this, 400, 300);
        this.physics.add.collider(this.player, this.worldSolid);
        
        this.hornet = new HornetMelee(this, 100, 100, this.player);
        this.physics.add.collider(this.hornet, this.worldSolid);
        this.physics.add.collider(this.player, this.hornet, this.handlePlayerEnemyCollision, null, this);
        
        this.physics.add.overlap(this.player.spearHitbox, this.hornet, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.hornet, this.handlePlayerAttackEnemyOverlap, null, this);

        // --- ОНОВЛЕНО: Група для медових осколків ---
        this.honeyShards = this.physics.add.group({
            allowGravity: false, // <-- ДОДАЙТЕ ЦЕЙ РЯДОК
            runChildUpdate: false 
        });
        // ------------------------------------------

        this.physics.add.overlap(this.player, this.honeyShards, this.handlePlayerCollectHoneyShard, null, this);

        // ... (код UI залишається без змін) ...
        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle);
        this.add.text(580, 40, 'W / A / D: Рух', uiTextStyle);
        this.add.text(580, 60, 'ЛКМ: Атака Списом', uiTextStyle);
        this.add.text(580, 80, 'ПКМ: Атака AOE', uiTextStyle);
        
        this.playerHpText = this.add.text(20, 20, `HP: ${this.player.stats.hp}`, uiTextStyle);
        this.playerStateText = this.add.text(20, 50, `State: ${this.player.playerState}`, uiTextStyle);
        this.hornetHpText = this.add.text(20, 100, `Hornet HP: ${this.hornet.stats.hp}`, uiTextStyle);
        this.hornetStateText = this.add.text(20, 130, `Hornet State: ${this.hornet.state}`, uiTextStyle);
    }

    update(time, delta) {
        // ... (код update залишається без змін) ...
        this.player.update(time, delta);
        this.hornet.update(time, delta);

        this.playerHpText.setText(`HP: ${this.player.stats.hp}`);
        this.playerStateText.setText(`State: ${this.player.playerState}`);
        this.hornetHpText.setText(`Hornet HP: ${this.hornet.stats.hp}`);
        this.hornetStateText.setText(`Hornet State: ${this.hornet.state}`);
    }

    handlePlayerEnemyCollision(player, hornet) {
        // ... (код handlePlayerEnemyCollision залишається без змін) ...
        if (hornet.state !== 'ATTACK' && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(hornet.stats.damage);
        }
    }

    handlePlayerAttackEnemyOverlap(projectile, enemy) {
        // ... (код handlePlayerAttackEnemyOverlap залишається без змін) ...
        if (projectile.body.enable && enemy.name === 'ENEMY' && enemy.state !== 'HURT' && enemy.state !== 'DEAD') {
            let damage = 0;
            if (projectile === this.player.spearHitbox) {
                damage = this.player.spearDamage;
            } else if (projectile === this.player.aoeHitbox) {
                damage = this.player.aoeDamage;
            }
            
            if (damage > 0) {
                enemy.takeDamage(damage);
                projectile.body.setEnable(false);
                projectile.setVisible(false);
            }
        }
    }

    handlePlayerCollectHoneyShard(player, honeyShard) {
        // ... (код handlePlayerCollectHoneyShard залишається без змін) ...
        player.collectItem(honeyShard);
    }
}
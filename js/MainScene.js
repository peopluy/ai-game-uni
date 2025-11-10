// js/MainScene.js

import { Player } from './Player.js';
import { HornetMelee } from './HornetMelee.js';
import { ItemHoneyShard } from './ItemHoneyShard.js';
import { HornetRanged } from './HornetRanged.js';
import { EnemyProjectile } from './EnemyProjectile.js';
import { HornetFast } from './HornetFast.js';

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
        
        this.gameOver = false;
    }

    preload() {
        let graphics = this.make.graphics();

        graphics.fillStyle(0x00ff00); 
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('player_placeholder', 64, 64);
        graphics.clear(); 

        graphics.fillStyle(0x808080); 
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('wall_placeholder', 64, 64);
        graphics.clear(); 
        
        graphics.fillStyle(0xff0000, 0.5); 
        graphics.fillRect(0, 0, 96, 32);
        graphics.generateTexture('spear_hitbox', 96, 32);
        graphics.clear(); 

        graphics.fillStyle(0x0000ff, 0.5); 
        graphics.fillCircle(64, 64, 64); 
        graphics.generateTexture('aoe_hitbox', 128, 128);
        graphics.clear(); 

        graphics.fillStyle(0xffff00); 
        graphics.fillRect(0, 0, 40, 40);
        graphics.generateTexture('hornet_placeholder', 40, 40);
        graphics.clear(); 

        graphics.fillStyle(0xffa500); 
        graphics.fillRect(0, 0, 32, 32);
        graphics.generateTexture('honey_shard_placeholder', 32, 32);
        graphics.clear();

        graphics.fillStyle(0x8b008b); 
        graphics.fillRect(0, 0, 40, 40);
        graphics.generateTexture('hornet_ranged_placeholder', 40, 40);
        graphics.clear();

        graphics.fillStyle(0x800000); 
        graphics.fillCircle(10, 10, 10);
        graphics.generateTexture('enemy_projectile_placeholder', 20, 20);
        graphics.clear();

        graphics.fillStyle(0x008000); 
        graphics.fillRect(0, 0, 40, 40);
        graphics.generateTexture('hornet_fast_placeholder', 40, 40);
        graphics.clear();

        graphics.destroy(); 
    }

    create() {
        this.gameOver = false;

        this.physics.world.setBounds(0, 0, 800, 600); 
        this.physics.world.gravity.y = GDD_CONFIG.WORLD_GRAVITY;

        this.input.mouse.disableContextMenu();

        // Слухач клавіші "ESC" для паузи
        // GDD Таблиця 6.1: GAMEPLAY -> (Input.Pause) -> PAUSE
        this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        // Створення стін
        this.worldSolid = this.physics.add.staticGroup();
        this.worldSolid.create(400, 580, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(10, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(790, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(400, 10, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(400, 300, 'wall_placeholder').setScale(2, 2).refreshBody(); 
        this.worldSolid.create(200, 400, 'wall_placeholder').setScale(1, 3).refreshBody(); 
        this.worldSolid.create(600, 200, 'wall_placeholder').setScale(1, 3).refreshBody(); 

        // Створення гравця
        this.player = new Player(this, 400, 300);
        this.physics.add.collider(this.player, this.worldSolid);
        
        // Створення групи ворогів
        this.enemies = this.physics.add.group({
            allowGravity: false 
        });
        
        this.hornet = new HornetMelee(this, 100, 100, this.player);
        this.enemies.add(this.hornet);

        this.hornetRanged = new HornetRanged(this, 700, 100, this.player);
        this.enemies.add(this.hornetRanged);

        this.hornetFast = new HornetFast(this, 400, 500, this.player); 
        this.enemies.add(this.hornetFast);
        
        // Колізії ворогів
        this.physics.add.collider(this.enemies, this.worldSolid);
        this.physics.add.collider(this.player, this.enemies, this.handlePlayerEnemyCollision, null, this);
        
        // Колізії атак
        this.physics.add.overlap(this.player.spearHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);

        // Створення групи меду
        this.honeyShards = this.physics.add.group({
            allowGravity: false,
            runChildUpdate: false 
        });
        this.physics.add.overlap(this.player, this.honeyShards, this.handlePlayerCollectHoneyShard, null, this);

        // Створення групи снарядів
        this.enemyProjectiles = this.physics.add.group({
            runChildUpdate: false,
            allowGravity: false 
        });
        this.physics.add.overlap(this.player, this.enemyProjectiles, this.handlePlayerProjectileOverlap, null, this);
        
        // Створення UI
        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle);
        this.add.text(580, 40, 'W / A / D: Рух', uiTextStyle);
        this.add.text(580, 60, 'ЛКМ: Атака Списом', uiTextStyle);
        this.add.text(580, 80, 'ПКМ: Атака AOE', uiTextStyle);
        
        this.playerHpText = this.add.text(20, 20, `HP: ${this.player.stats.hp}`, uiTextStyle);
        this.playerStateText = this.add.text(20, 50, `State: ${this.player.playerState}`, uiTextStyle);
        this.hornetHpText = this.add.text(20, 100, `Melee Hornet HP: ${this.hornet.stats.hp}`, uiTextStyle);
        this.hornetStateText = this.add.text(20, 130, `Melee Hornet State: ${this.hornet.state}`, uiTextStyle);
        this.hornetRangedHpText = this.add.text(20, 160, `Ranged Hornet HP: ${this.hornetRanged.stats.hp}`, uiTextStyle);
        this.hornetRangedStateText = this.add.text(20, 190, `Ranged Hornet State: ${this.hornetRanged.state}`, uiTextStyle);
        this.hornetFastHpText = this.add.text(20, 220, `Fast Hornet HP: ${this.hornetFast.stats.hp}`, uiTextStyle);
        this.hornetFastStateText = this.add.text(20, 250, `Fast Hornet State: ${this.hornetFast.state}`, uiTextStyle);
    }

    update(time, delta) {
        if (this.gameOver) {
            return;
        }

        // Перевірка паузи
        if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
            this.scene.pause();
            this.scene.launch('PauseScene');
            return;
        }

        // Оновлення гравця
        this.player.update(time, delta);
        
        // Оновлення ворогів
        this.enemies.children.each(function(enemy) {
            if (enemy && !enemy.isDead && enemy.update) { 
                enemy.update(time, delta);
            }
        });

        // Перевірка Game Over
        if (this.player.isDead && !this.gameOver) {
            this.gameOver = true;
            this.scene.pause();
            this.scene.launch('GameOverScene');
            return;
        }
        
        // Оновлення UI
        this.playerHpText.setText(`HP: ${this.player.stats.hp}`);
        this.playerStateText.setText(`State: ${this.player.playerState}`);
        this.hornetHpText.setText(`Melee Hornet HP: ${this.hornet.stats.hp}`);
        this.hornetStateText.setText(`Melee Hornet State: ${this.hornet.state}`);
        this.hornetRangedHpText.setText(`Ranged Hornet HP: ${this.hornetRanged.stats.hp}`);
        this.hornetRangedStateText.setText(`Ranged Hornet State: ${this.hornetRanged.state}`);
        
        if (this.hornetFast && !this.hornetFast.isDead) {
            this.hornetFastHpText.setText(`Fast Hornet HP: ${this.hornetFast.stats.hp}`);
            this.hornetFastStateText.setText(`Fast Hornet State: ${this.hornetFast.state}`);
        } else {
            this.hornetFastHpText.setText(`Fast Hornet HP: DEAD`);
            this.hornetFastStateText.setText(`Fast Hornet State: DEAD`);
        }
    }

    // --- Обробники зіткнень ---

    handlePlayerEnemyCollision(player, enemy) {
        if (!player.isDead && player.invulnerableTimer <= 0) {
            if (enemy.name === 'ENEMY_RANGED') {
                return;
            }
            if (enemy.name === 'ENEMY_FAST' && enemy.state !== 'RETREAT' && enemy.state !== 'PATROL') {
                player.takeDamage(enemy.stats.damage);
            } 
            else if (enemy.name === 'ENEMY' && enemy.state !== 'ATTACK') {
                 player.takeDamage(enemy.stats.damage);
            }
        }
    }

    handlePlayerAttackEnemyOverlap(projectile, enemy) {
        if (projectile.body.enable && !enemy.isDead && enemy.state !== 'HURT') {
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
        player.collectItem(honeyShard);
    }

    handlePlayerProjectileOverlap(player, projectile) {
        if (!player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(projectile.damage);
            projectile.destroy(); 
            console.log("Player hit by enemy projectile!");
        }
    }
}
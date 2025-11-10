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

        this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        this.worldSolid = this.physics.add.staticGroup();
        this.worldSolid.create(400, 580, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(10, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(790, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(400, 10, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(400, 300, 'wall_placeholder').setScale(2, 2).refreshBody(); 
        this.worldSolid.create(200, 400, 'wall_placeholder').setScale(1, 3).refreshBody(); 
        this.worldSolid.create(600, 200, 'wall_placeholder').setScale(1, 3).refreshBody(); 

        this.player = new Player(this, 400, 300);
        this.physics.add.collider(this.player, this.worldSolid);
        
        this.enemies = this.physics.add.group({
            allowGravity: false 
        });
        
        this.hornet = new HornetMelee(this, 100, 100, this.player);
        this.enemies.add(this.hornet);

        this.hornetRanged = new HornetRanged(this, 700, 100, this.player);
        this.enemies.add(this.hornetRanged);

        this.hornetFast = new HornetFast(this, 400, 500, this.player); 
        this.enemies.add(this.hornetFast);
        
        this.physics.add.collider(this.enemies, this.worldSolid);
        this.physics.add.collider(this.player, this.enemies, this.handlePlayerEnemyCollision, null, this);
        
        this.physics.add.overlap(this.player.spearHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);

        this.honeyShards = this.physics.add.group({
            allowGravity: false,
            runChildUpdate: false 
        });
        this.physics.add.overlap(this.player, this.honeyShards, this.handlePlayerCollectHoneyShard, null, this);

        this.enemyProjectiles = this.physics.add.group({
            runChildUpdate: false,
            allowGravity: false 
        });
        this.physics.add.overlap(this.player, this.enemyProjectiles, this.handlePlayerProjectileOverlap, null, this);
        
        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle);
        this.add.text(580, 40, 'W / A / D: Рух', uiTextStyle);
        this.add.text(580, 60, 'ЛКМ: Атака Списом', uiTextStyle);
        this.add.text(580, 80, 'ПКМ: Атака AOE', uiTextStyle);
        
        // --- HUD Елементи ---
        // Смужка здоров'я гравця (фон)
        this.healthBarBg = this.add.graphics();
        this.healthBarBg.fillStyle(0x333333, 1);
        this.healthBarBg.fillRect(20, 20, 150, 20); // x, y, width, height
        this.healthBarBg.setScrollFactor(0); // Залишаємо на місці на екрані

        // Смужка здоров'я гравця (заповнення)
        this.healthBar = this.add.graphics();
        this.healthBar.fillStyle(0x00ff00, 1);
        this.healthBar.fillRect(20, 20, 150, 20);
        this.healthBar.setScrollFactor(0); // Залишаємо на місці на екрані

        this.playerHpText = this.add.text(25, 23, '', { fontSize: '14px', fill: '#000000' }).setScrollFactor(0); // Текст всередині смужки
        this.playerStateText = this.add.text(20, 50, `State: ${this.player.playerState}`, uiTextStyle).setScrollFactor(0);

        // Індикатор спец-атаки (AOE)
        this.aoeCooldownBarBg = this.add.graphics();
        this.aoeCooldownBarBg.fillStyle(0x333333, 1);
        this.aoeCooldownBarBg.fillRect(20, 80, 150, 15); // x, y, width, height
        this.aoeCooldownBarBg.setScrollFactor(0);

        this.aoeCooldownBar = this.add.graphics();
        this.aoeCooldownBar.fillStyle(0x0000ff, 1); // Синій колір для AOE
        this.aoeCooldownBar.fillRect(20, 80, 150, 15);
        this.aoeCooldownBar.setScrollFactor(0);

        this.aoeCooldownText = this.add.text(25, 81, 'AOE Ready', { fontSize: '12px', fill: '#ffffff' }).setScrollFactor(0);
        // -------------------
        
        // Видаляємо старі текстові індикатори HP ворогів, якщо вони були
        if (this.hornetHpText) this.hornetHpText.destroy();
        if (this.hornetStateText) this.hornetStateText.destroy();
        if (this.hornetRangedHpText) this.hornetRangedHpText.destroy();
        if (this.hornetRangedStateText) this.hornetRangedStateText.destroy();
        if (this.hornetFastHpText) this.hornetFastHpText.destroy();
        if (this.hornetFastStateText) this.hornetFastStateText.destroy();
    }

    update(time, delta) {
        if (this.gameOver) {
            return;
        }

        if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
            this.scene.pause();
            this.scene.launch('PauseScene');
            return;
        }

        this.player.update(time, delta);
        this.enemies.children.each(function(enemy) {
            if (enemy && !enemy.isDead && enemy.update) { 
                enemy.update(time, delta);
            }
        });

        if (this.player.isDead && !this.gameOver) {
            this.gameOver = true;
            this.scene.pause();
            this.scene.launch('GameOverScene');
            return;
        }
        
        // --- ОНОВЛЕННЯ HUD ---
        // Оновлення смужки здоров'я гравця
        const healthPercentage = this.player.stats.hp / this.player.stats.maxHp;
        this.healthBar.clear();
        this.healthBar.fillStyle(0x00ff00, 1);
        this.healthBar.fillRect(20, 20, 150 * healthPercentage, 20);
        this.playerHpText.setText(`HP: ${this.player.stats.hp}/${this.player.stats.maxHp}`);
        this.playerStateText.setText(`State: ${this.player.playerState}`);

        // Оновлення індикатора перезарядки AOE
        const aoeCooldownPercentage = this.player.aoeCooldownTimer / this.player.stats.aoeCooldown;
        this.aoeCooldownBar.clear();
        if (aoeCooldownPercentage > 0) {
            this.aoeCooldownBar.fillStyle(0x0000ff, 1);
            this.aoeCooldownBar.fillRect(20, 80, 150 * (1 - aoeCooldownPercentage), 15);
            this.aoeCooldownText.setText(`AOE Cooldown: ${Math.ceil(this.player.aoeCooldownTimer / 1000)}s`);
        } else {
            this.aoeCooldownBar.fillStyle(0x0000ff, 1);
            this.aoeCooldownBar.fillRect(20, 80, 150, 15); // Повна смужка, коли готово
            this.aoeCooldownText.setText('AOE READY');
        }
        // --------------------

        // Видаляємо оновлення текстових індикаторів ворогів, оскільки ми їх видалили.
        // Цей код більше не потрібен:
        // this.hornetHpText.setText(`Melee Hornet HP: ${this.hornet.stats.hp}`);
        // this.hornetStateText.setText(`Melee Hornet State: ${this.hornet.state}`);
        // if (this.hornetRanged && !this.hornetRanged.isDead) { ... }
        // if (this.hornetFast && !this.hornetFast.isDead) { ... }
    }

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
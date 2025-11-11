// js/Level1Scene.js

import { Player } from './Player.js';
import { HornetMelee } from './HornetMelee.js';
import { HornetRanged } from './HornetRanged.js';
import { HornetFast } from './HornetFast.js';
import { ItemHoneyShard } from './ItemHoneyShard.js';
import { EnemyProjectile } from './EnemyProjectile.js';
import { Checkpoint } from './Checkpoint.js';

export class Level1Scene extends Phaser.Scene {
    constructor() {
        super({ key: 'Level1Scene' });
        this.gameOver = false;
        this.lastCheckpointX = null;
        this.lastCheckpointY = null;
        this.startingHp = null; // <--- ДОДАНО
    }

    init(data) {
        console.log('Level1Scene init data:', data);
        const isNewGame = data && data.newGame === true;

        // --- ОНОВЛЕНО: Логіка HP ---
        if (isNewGame && data.playerHp !== undefined) {
            this.startingHp = data.playerHp; // HP з попереднього рівня (якщо передано)
            console.log(`Setting starting HP to: ${this.startingHp}`);
        } else {
            this.startingHp = null; // Почне з 100 (нова гра або retry)
        }
        // -------------------------
        
        if (isNewGame) {
            console.log('Detected new game: clearing checkpoints.');
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            this.lastCheckpointX = null;
            this.lastCheckpointY = null;
            // startingHp зберігається, якщо передано з MainMenu (хоча в поточному MainMenuScene не передається)
        } else {
            console.log('Detected resume/retry: attempting to load checkpoint.');
            this.lastCheckpointX = parseFloat(localStorage.getItem('lastCheckpointX')) || null;
            this.lastCheckpointY = parseFloat(localStorage.getItem('lastCheckpointY')) || null;
            this.startingHp = null; // Retry (зі смертю) завжди починається зі 100 HP, ігноруючи попереднє
        }
    }

    preload() {
        // --- Завантаження ассетів (пріоритетно, щоб уникнути подвійного завантаження) ---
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
        graphics.fillStyle(0x0000ff, 0.7); 
        graphics.fillRect(0, 0, 64, 128); 
        graphics.generateTexture('checkpoint_placeholder', 64, 128);
        graphics.clear();
        graphics.fillStyle(0x00ff00, 0.7);
        graphics.fillRect(0, 0, 64, 128); 
        graphics.generateTexture('level_exit_placeholder', 64, 128);
        graphics.clear();
        graphics.destroy(); 
    }

    create() {
        this.gameOver = false;
        this.exitMessage = null; 
        this.physics.world.setBounds(0, 0, window.GDD_CONFIG.width, window.GDD_CONFIG.height); 
        this.physics.world.gravity.y = window.GDD_CONFIG.WORLD_GRAVITY;
        this.input.mouse.disableContextMenu();
        this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        this.worldSolid = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group({
            allowGravity: false 
        });
        this.checkpoints = this.physics.add.staticGroup();
        this.levelExits = this.physics.add.staticGroup();

        let playerStartX = this.lastCheckpointX !== null ? this.lastCheckpointX : 150;
        let playerStartY = this.lastCheckpointY !== null ? this.lastCheckpointY - 50 : 800; 
        
        // --- ОНОВЛЕНО: Передаємо startingHp ---
        this.player = new Player(this, playerStartX, playerStartY, this.startingHp); 
        this.physics.add.collider(this.player, this.worldSolid);

        // [Зона 1: Безпека]
        this.worldSolid.create(200, 950, 'wall_placeholder').setScale(10, 1).refreshBody();
        this.worldSolid.create(10, 850, 'wall_placeholder').setScale(1, 10).refreshBody();

        const checkpoint1 = new Checkpoint(this, 150, 900, 1);
        this.checkpoints.add(checkpoint1);

        // Платформи в небі
        this.worldSolid.create(400, 750, 'wall_placeholder').setScale(4, 1).refreshBody(); 
        this.worldSolid.create(600, 600, 'wall_placeholder').setScale(3, 1).refreshBody(); 
        this.worldSolid.create(850, 450, 'wall_placeholder').setScale(5, 1).refreshBody(); 

        // [Зона 2: Перша Загроза]
        this.worldSolid.create(700, 900, 'wall_placeholder').setScale(8, 1).refreshBody(); 
        const hornet1 = new HornetMelee(this, 700, 800, this.player);
        this.enemies.add(hornet1);
        
        // [Зона 4: Друга Загроза]
        this.worldSolid.create(1300, 850, 'wall_placeholder').setScale(10, 1).refreshBody(); 
        const hornet2 = new HornetMelee(this, 1250, 750, this.player);
        const hornet3 = new HornetMelee(this, 1350, 750, this.player);
        this.enemies.add(hornet2);
        this.enemies.add(hornet3);
        
        this.worldSolid.create(1600, 700, 'wall_placeholder').setScale(3, 1).refreshBody();

        // [Зона 5: Комплексна Загроза]
        this.worldSolid.create(1800, 750, 'wall_placeholder').setScale(5, 1).refreshBody(); 
        const hornetRanged1 = new HornetRanged(this, 1800, 650, this.player);
        this.enemies.add(hornetRanged1);
        
        // Вихід з рівня
        const levelExit = this.add.sprite(1850, 650, 'level_exit_placeholder').setAlpha(0.5);
        this.levelExits.add(levelExit);
        
        this.honeyShards = this.physics.add.group({
            allowGravity: false,
            runChildUpdate: false 
        });
        this.enemyProjectiles = this.physics.add.group({
            runChildUpdate: false,
            allowGravity: false 
        });

        // --- ОБРОБКА КОЛІЗІЙ ---
        this.physics.add.collider(this.enemies, this.worldSolid);
        this.physics.add.collider(this.player, this.enemies, this.handlePlayerEnemyCollision, null, this);
        this.physics.add.overlap(this.player.spearHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.enemies, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player, this.honeyShards, this.handlePlayerCollectHoneyShard, null, this);
        this.physics.add.overlap(this.player, this.enemyProjectiles, this.handlePlayerProjectileOverlap, null, this);
        this.physics.add.overlap(this.player, this.checkpoints, this.handlePlayerCheckpointOverlap, null, this);
        this.physics.add.overlap(this.player, this.levelExits, this.handleLevelExit, null, this);

        // --- Камера та HUD ---
        this.cameras.main.setBounds(0, 0, window.GDD_CONFIG.width, window.GDD_CONFIG.height);
        this.cameras.main.startFollow(this.player, true, 0.05, 0.05);

        this.healthBarBg = this.add.graphics().setScrollFactor(0);
        this.healthBarBg.fillStyle(0x333333, 1);
        this.healthBarBg.fillRect(20, 20, 150, 20);
        this.healthBar = this.add.graphics().setScrollFactor(0);
        this.healthBar.fillStyle(0x00ff00, 1);
        this.healthBar.fillRect(20, 20, 150, 20);
        this.playerHpText = this.add.text(25, 23, '', { fontSize: '14px', fill: '#000000' }).setScrollFactor(0);
        this.playerStateText = this.add.text(20, 50, `State: ${this.player.playerState}`, { fontSize: '18px', fill: '#ffffff' }).setScrollFactor(0);
        this.aoeCooldownBarBg = this.add.graphics().setScrollFactor(0);
        this.aoeCooldownBarBg.fillStyle(0x333333, 1);
        this.aoeCooldownBarBg.fillRect(20, 80, 150, 15);
        this.aoeCooldownBar = this.add.graphics().setScrollFactor(0);
        this.aoeCooldownBar.fillStyle(0x0000ff, 1);
        this.aoeCooldownBar.fillRect(20, 80, 150, 15);
        this.aoeCooldownText = this.add.text(25, 81, 'AOE Ready', { fontSize: '12px', fill: '#ffffff' }).setScrollFactor(0);
        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle).setScrollFactor(0);
        this.add.text(580, 40, 'W / A / D: Рух', uiTextStyle).setScrollFactor(0);
        this.add.text(580, 60, 'ЛКМ: Атака Списом', uiTextStyle).setScrollFactor(0);
        this.add.text(580, 80, 'ПКМ: Атака AOE', uiTextStyle).setScrollFactor(0);

        this.events.on('checkpointActivated', (id, x, y) => {
            localStorage.setItem('lastCheckpointX', x);
            localStorage.setItem('lastCheckpointY', y);
            console.log(`Saved checkpoint: ${id} at (${x}, ${y})`);
        }, this);
    }

    update(time, delta) {
        if (this.gameOver) {
            return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
            this.scene.pause();
            this.scene.launch('PauseScene', { fromScene: this.scene.key });
            return;
        }
        this.player.update(time, delta);
        if (this.enemies) {
            this.enemies.children.each(function(enemy) {
                if (enemy && enemy.active && enemy.update) { // Перевіряємо .active
                    enemy.update(time, delta);
                }
            });
        }
        if (this.player.isDead && !this.gameOver) {
            this.gameOver = true;
            this.scene.pause();
            this.scene.launch('GameOverScene', { fromScene: this.scene.key });
            return;
        }
        const healthPercentage = this.player.stats.hp / this.player.stats.maxHp;
        this.healthBar.clear();
        this.healthBar.fillStyle(0x00ff00, 1);
        this.healthBar.fillRect(20, 20, 150 * healthPercentage, 20);
        this.playerHpText.setText(`HP: ${this.player.stats.hp}/${this.player.stats.maxHp}`);
        this.playerStateText.setText(`State: ${this.player.playerState}`);
        const aoeCooldownPercentage = this.player.aoeCooldownTimer / this.player.stats.aoeCooldown;
        this.aoeCooldownBar.clear();
        if (aoeCooldownPercentage > 0) {
            this.aoeCooldownBar.fillStyle(0x0000ff, 1);
            this.aoeCooldownBar.fillRect(20, 80, 150 * (1 - aoeCooldownPercentage), 15);
            this.aoeCooldownText.setText(`AOE Cooldown: ${Math.ceil(this.player.aoeCooldownTimer / 1000)}s`);
        } else {
            this.aoeCooldownBar.fillStyle(0x0000ff, 1);
            this.aoeCooldownBar.fillRect(20, 80, 150, 15);
            this.aoeCooldownText.setText('AOE READY');
        }
    }

    // --- ОНОВЛЕНО: handleLevelExit ---
    handleLevelExit(player, exit) {
        if (!this.player.isDead) {
            const remainingEnemies = this.enemies.getLength(); 
            
            if (remainingEnemies === 0) {
                console.log("Level 1 Complete! Starting Level 2...");
                // Передаємо поточне HP гравця
                this.scene.start('Level2Scene', { newGame: true, playerHp: this.player.stats.hp });
            } else {
                console.log(`Cannot exit Level 1, ${remainingEnemies} enemies are still alive!`);
                if (!this.exitMessage) {
                    this.exitMessage = this.add.text(this.cameras.main.width / 2, this.cameras.main.height - 50, `Defeat all ${remainingEnemies} enemies to exit!`, { fontSize: '24px', fill: '#ff0000' }).setOrigin(0.5).setScrollFactor(0);
                    this.time.delayedCall(2000, () => {
                        this.exitMessage.destroy();
                        this.exitMessage = null;
                    });
                }
            }
        }
    }
    // ------------------------------------
    
    handlePlayerCheckpointOverlap(player, checkpoint) {
        checkpoint.activate();
    }
    handlePlayerEnemyCollision(player, enemy) {
        if (!player.isDead && player.invulnerableTimer <= 0) {
            // Уникаємо нанесення шкоди від RANGED ворога при колізії (тільки від його снарядів)
            if (enemy.name === 'ENEMY_RANGED') {
                return; 
            }
            if (enemy.name === 'ENEMY_FAST' && enemy.state !== 'RETREAT' && enemy.state !== 'PATROL') {
                player.takeDamage(enemy.stats.damage);
            } 
            else if (enemy.name === 'ENEMY' && enemy.state !== 'ATTACK') { // Загальний ближній ворог
                 player.takeDamage(enemy.stats.damage);
            }
        }
    }
    handlePlayerAttackEnemyOverlap(projectile, enemy) {
        if (projectile.body.enable && enemy.active && enemy.state !== 'HURT') { // Додаємо перевірку enemy.active
            let damage = 0;
            if (projectile === this.player.spearHitbox) {
                damage = this.player.spearDamage;
            } else if (projectile === this.player.aoeHitbox) {
                damage = this.player.aoeDamage;
            }
            if (damage > 0) {
                enemy.takeDamage(damage);
                projectile.body.setEnable(false); // Вимикаємо хітбокс після успішного влучання
                projectile.setVisible(false);
            }
        }
    }
    handlePlayerCollectHoneyShard(player, honeyShard) {
        player.collectItem(honeyShard);
    }
    handlePlayerProjectileOverlap(player, projectile) {
        // Перевіряємо, чи снаряд активний і чи гравець не мертвий та не неуразливий
        if (projectile.active && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(projectile.damage);
            projectile.destroy(); // Знищуємо снаряд після влучання
            console.log("Player hit by enemy projectile! Projectile destroyed.");
        }
    }
}
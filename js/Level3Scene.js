// js/Level3Scene.js

import { Player } from './Player.js';
import { HornetMelee } from './HornetMelee.js';
import { HornetRanged } from './HornetRanged.js';
import { HornetFast } from './HornetFast.js';
import { ItemHoneyShard } from './ItemHoneyShard.js';
import { EnemyProjectile } from './EnemyProjectile.js';
import { Checkpoint } from './Checkpoint.js';

export class Level3Scene extends Phaser.Scene {
    constructor() {
        super({ key: 'Level3Scene' });
        this.gameOver = false;
        this.lastCheckpointX = null;
        this.lastCheckpointY = null;
        this.startingHp = null;
    }

    init(data) {
        console.log('Level3Scene init data:', data);
        const isNewGame = data && data.newGame === true;
        
        if (isNewGame && data.playerHp !== undefined) {
            this.startingHp = data.playerHp; 
            console.log(`Setting starting HP to: ${this.startingHp}`);
        } else {
            this.startingHp = null; 
        }

        if (isNewGame) {
            console.log('New game/level detected: clearing old checkpoints.');
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            this.lastCheckpointX = null;
            this.lastCheckpointY = null;
        } else {
            console.log('Detected resume/retry: attempting to load checkpoint.');
            this.lastCheckpointX = parseFloat(localStorage.getItem('lastCheckpointX')) || null;
            this.lastCheckpointY = parseFloat(localStorage.getItem('lastCheckpointY')) || null;
            this.startingHp = null; 
        }
    }

    preload() {
        // --- ДОДАНО: Завантаження фону для Level 3 ---
        // Використовуємо те ж зображення, що й для Level 2.
        this.load.image('background_lvl3', 'assets/lvl2-3.png');
        // ---------------------------------------------
    }

    create() {
        console.log("Level 3 Create method started!");
        this.gameOver = false;
        this.exitMessage = null; 
        this.physics.world.setBounds(0, 0, window.GDD_CONFIG.width, window.GDD_CONFIG.height); 
        this.physics.world.gravity.y = window.GDD_CONFIG.WORLD_GRAVITY;
        this.input.mouse.disableContextMenu();
        this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        // --- ДОДАНО: Встановлення фону для Level 3 ---
        this.add.image(0, 0, 'background_lvl3')
            .setOrigin(0, 0)
            .setScrollFactor(1)
            .setDisplaySize(window.GDD_CONFIG.width, window.GDD_CONFIG.height);
        // -------------------------------------------

        this.worldSolid = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group({
            allowGravity: false 
        });
        this.checkpoints = this.physics.add.staticGroup();
        this.levelExits = this.physics.add.staticGroup(); 

        let playerStartX = this.lastCheckpointX !== null ? this.lastCheckpointX : 150;
        let playerStartY = this.lastCheckpointY !== null ? this.lastCheckpointY - 50 : 800; 
        
        this.player = new Player(this, playerStartX, playerStartY, this.startingHp); 
        this.physics.add.collider(this.player, this.worldSolid);
        
        // --- ДИЗАЙН РІВНЯ 3 ---
        this.worldSolid.create(200, 950, 'wall_placeholder').setScale(10, 1).refreshBody(); 
        this.worldSolid.create(10, 850, 'wall_placeholder').setScale(1, 10).refreshBody(); 
        const checkpointL3_1 = new Checkpoint(this, 150, 900, 1);
        this.checkpoints.add(checkpointL3_1);

        this.worldSolid.create(500, 800, 'wall_placeholder').setScale(5, 1).refreshBody();
        const hornetMelee1 = new HornetMelee(this, 600, 700, this.player);
        this.enemies.add(hornetMelee1);

        this.worldSolid.create(800, 650, 'wall_placeholder').setScale(4, 1).refreshBody();
        const hornetRanged1 = new HornetRanged(this, 800, 550, this.player);
        this.enemies.add(hornetRanged1);

        this.worldSolid.create(1100, 500, 'wall_placeholder').setScale(3, 1).refreshBody();
        const hornetMelee2 = new HornetMelee(this, 1100, 400, this.player);
        this.enemies.add(hornetMelee2);

        this.worldSolid.create(1500, 950, 'wall_placeholder').setScale(15, 1).refreshBody(); 
        const hornetFast1 = new HornetFast(this, 1300, 850, this.player);
        const hornetFast2 = new HornetFast(this, 1700, 850, this.player);
        this.enemies.add(hornetFast1);
        this.enemies.add(hornetFast2);
        
        // Вихід з рівня 3
        this.worldSolid.create(1800, 800, 'wall_placeholder').setScale(5, 1).refreshBody(); 
        const levelExit = this.add.sprite(1800, 700, 'level_exit_placeholder').setAlpha(0.5);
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
            const remainingEnemies = this.enemies.getLength(); // Кількість АКТИВНИХ ворогів

            if (remainingEnemies === 0) {
                console.log("Level 3 Complete! Starting Level 4...");
                this.scene.start('Level4Scene', { newGame: true, playerHp: this.player.stats.hp });
            } else {
                console.log(`Cannot exit Level 3, ${remainingEnemies} enemies are still alive!`);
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
    // --------------------------------
    
    handlePlayerCheckpointOverlap(player, checkpoint) {
        checkpoint.activate();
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
        if (projectile.body.enable && enemy.active && enemy.state !== 'HURT') {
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
        // Перевіряємо, чи снаряд активний і чи гравець не мертвий та не неуразливий
        if (projectile.active && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(projectile.damage);
            projectile.destroy(); // Знищуємо снаряд після влучання
            console.log("Player hit by enemy projectile! Projectile destroyed.");
        }
    }
}
// js/BossLevelScene.js

import { Player } from './Player.js';
import { BossHornet } from './BossHornet.js';
import { ItemHoneyShard } from './ItemHoneyShard.js';
import { EnemyProjectile } from './EnemyProjectile.js';
import { Checkpoint } from './Checkpoint.js';

export class BossLevelScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BossLevelScene' });
        this.gameOver = false;
        this.bossDefeated = false;
        this.lastCheckpointX = null;
        this.lastCheckpointY = null;
        this.startingHp = null; 
    }

    init(data) {
        console.log('BossLevelScene init data:', data);
        const isNewGame = data && data.newGame === true;
        
        if (isNewGame && data.playerHp !== undefined) {
            this.startingHp = data.playerHp; 
        } else {
            this.startingHp = null; 
        }

        if (isNewGame) {
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            this.lastCheckpointX = null;
            this.lastCheckpointY = null;
        } else {
            this.lastCheckpointX = parseFloat(localStorage.getItem('lastCheckpointX')) || null;
            this.lastCheckpointY = parseFloat(localStorage.getItem('lastCheckpointY')) || null;
            this.startingHp = null; 
        }
    }

    preload() {
        this.load.image('background_lvl5', 'assets/lvl5.png');
    }

    create() {
        this.gameOver = false;
        this.bossDefeated = false;
        this.gameOverHandled = false;
        this.exitMessage = null; 
        this.physics.world.setBounds(0, 0, window.GDD_CONFIG.width, window.GDD_CONFIG.height); 
        this.physics.world.gravity.y = window.GDD_CONFIG.WORLD_GRAVITY;
        this.input.mouse.disableContextMenu();
        this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        this.add.image(0, 0, 'background_lvl5').setOrigin(0, 0).setScrollFactor(1).setDisplaySize(window.GDD_CONFIG.width, window.GDD_CONFIG.height);

        this.worldSolid = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group({ allowGravity: false });
        this.checkpoints = this.physics.add.staticGroup();
        this.levelExits = this.physics.add.staticGroup(); 

        const arenaWidth = 1600;
        const arenaHeight = 800;
        const arenaX = (window.GDD_CONFIG.width - arenaWidth) / 2; 
        const arenaY = (window.GDD_CONFIG.height - arenaHeight) / 2;

        this.worldSolid.create(arenaX + arenaWidth / 2, arenaY + arenaHeight, 'wall_placeholder').setScale(arenaWidth / 64, 1).refreshBody(); 
        this.worldSolid.create(arenaX, arenaY + arenaHeight / 2, 'wall_placeholder').setScale(1, arenaHeight / 64).refreshBody(); 
        this.worldSolid.create(arenaX + arenaWidth, arenaY + arenaHeight / 2, 'wall_placeholder').setScale(1, arenaHeight / 64).refreshBody(); 
        this.worldSolid.create(arenaX + arenaWidth / 2, arenaY, 'wall_placeholder').setScale(arenaWidth / 64, 1).refreshBody(); 
        
        this.worldSolid.create(arenaX + 300, arenaY + 600, 'wall_placeholder').setScale(4, 1).refreshBody();
        this.worldSolid.create(arenaX + arenaWidth - 300, arenaY + 600, 'wall_placeholder').setScale(4, 1).refreshBody();
        this.worldSolid.create(arenaX + arenaWidth / 2, arenaY + 400, 'wall_placeholder').setScale(6, 1).refreshBody();

        let playerStartX = this.lastCheckpointX !== null ? this.lastCheckpointX : arenaX + 150;
        let playerStartY = this.lastCheckpointY !== null ? this.lastCheckpointY - 50 : (arenaY + arenaHeight) - 100; 
        
        this.player = new Player(this, playerStartX, playerStartY, this.startingHp); 
        this.physics.add.collider(this.player, this.worldSolid);

        const bossArenaCenter = { x: arenaX + arenaWidth / 2, y: arenaY + 300 };
        this.boss = new BossHornet(this, bossArenaCenter.x, bossArenaCenter.y, this.player);
        this.enemies.add(this.boss); 

        const checkpointBoss = new Checkpoint(this, arenaX + 150, (arenaY + arenaHeight) - 100, 1);
        this.checkpoints.add(checkpointBoss);
        
        const levelExit = this.add.sprite(arenaX + arenaWidth - 150, (arenaY + arenaHeight) - 100, 'level_exit_placeholder').setAlpha(0.5);
        this.levelExits.add(levelExit);
        
        this.honeyShards = this.physics.add.group({ allowGravity: false, runChildUpdate: false });
        this.enemyProjectiles = this.physics.add.group({ runChildUpdate: false, allowGravity: false });

        this.physics.add.collider(this.enemies, this.worldSolid);
        this.physics.add.collider(this.player, this.enemies, this.handlePlayerEnemyCollision, null, this);
        
        this.physics.add.overlap(this.player.spearHitbox, this.boss, this.handlePlayerAttackBossOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.boss, this.handlePlayerAttackBossOverlap, null, this);
        this.physics.add.overlap(this.player.finalStingHitbox, this.boss, this.handlePlayerAttackBossOverlap, null, this); 
        
        this.physics.add.overlap(this.player, this.boss.meleeAttackHitbox, this.handlePlayerBossMeleeOverlap, null, this);
        this.physics.add.overlap(this.player, this.enemyProjectiles, this.handlePlayerProjectileOverlap, null, this);

        this.physics.add.overlap(this.player, this.honeyShards, this.handlePlayerCollectHoneyShard, null, this);
        this.physics.add.overlap(this.player, this.checkpoints, this.handlePlayerCheckpointOverlap, null, this);
        this.physics.add.overlap(this.player, this.levelExits, this.handleLevelExit, null, this);

        this.cameras.main.setBounds(0, 0, window.GDD_CONFIG.width, window.GDD_CONFIG.height);
        this.cameras.main.startFollow(this.player, true, 0.05, 0.05);

        // HUD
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
        this.add.text(580, 100, 'C: Жертовний Удар', uiTextStyle).setScrollFactor(0); 

        this.bossHealthBarBg = this.add.graphics().setScrollFactor(0);
        this.bossHealthBarBg.fillStyle(0x333333, 1);
        this.bossHealthBarBg.fillRect(window.GDD_CONFIG.width / 2 - 150, 20, 300, 25);
        this.bossHealthBar = this.add.graphics().setScrollFactor(0);
        this.bossHealthBar.fillStyle(0xff0000, 1);
        this.bossHealthBar.fillRect(window.GDD_CONFIG.width / 2 - 150, 20, 300, 25);
        this.bossHpText = this.add.text(window.GDD_CONFIG.width / 2, 20, 'BOSS HP:', { fontSize: '18px', fill: '#ffffff' }).setOrigin(0.5, 0).setScrollFactor(0);
        this.finalStingHint = this.add.text(window.GDD_CONFIG.width / 2, 60, 'Press [C] for FINAL STING!', { fontSize: '24px', fill: '#00ffff' }).setOrigin(0.5).setScrollFactor(0).setVisible(false); 

        this.events.on('checkpointActivated', (id, x, y) => {
            localStorage.setItem('lastCheckpointX', x);
            localStorage.setItem('lastCheckpointY', y);
        }, this);

        this.events.on('bossDead', () => {
            this.bossDefeated = true;
        }, this);
        this.events.on('bossHpChanged', this.updateBossHpText, this);
        this.events.on('bossPhase3Started', () => this.finalStingHint.setVisible(true), this); 
        this.events.on('bossDefeatedByFinalSting', () => {
            this.finalStingHint.setVisible(false); 
        }, this);
        this.events.on('gameOver', this.handleGameOver, this);
        this.events.on('playerHpChanged', this.updatePlayerHpText, this);
    }

    update(time, delta) {
        if (this.gameOver) return;
        
        if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
            this.scene.pause();
            this.scene.launch('PauseScene', { fromScene: this.scene.key });
            return;
        }
        this.player.update(time, delta);
        
        if (this.boss && this.boss.active) {
            this.boss.update(time, delta);
        }

        // Не обробляємо смерть тут, чекаємо на подію 'gameOver', щоб перевірити умову перемоги
        // ...

        // Оновлення HUD (скорочено, бо без змін)
        this.updatePlayerHpText(this.player.stats.hp, this.player.stats.maxHp);
        // ... (решта коду HUD) ...
        if (this.boss && this.boss.active && !this.boss.isDead) {
            this.updateBossHpText(this.boss.stats.hp, this.boss.stats.maxHp);
        } else if (this.bossDefeated) {
            this.bossHealthBarBg.setVisible(false);
            this.bossHealthBar.setVisible(false);
            this.bossHpText.setVisible(false);
            this.finalStingHint.setVisible(false); 
        }
        
        if (this.player.canPerformFinalSting && this.boss.isVulnerableToSpear && !this.player.isPerformingFinalSting) {
            this.finalStingHint.setVisible(true);
        } else {
            this.finalStingHint.setVisible(false);
        }
    }

    handleLevelExit(player, exit) {
       // На рівні боса немає стандартного виходу
    }
    
    handlePlayerCheckpointOverlap(player, checkpoint) {
        checkpoint.activate();
    }

    handlePlayerEnemyCollision(player, enemy) {
        return; 
    }

    handlePlayerAttackBossOverlap(playerHitbox, boss) {
        if (!playerHitbox.body.enable || !boss.active) return;

        let damage = 0;
        let isSpearAttack = false;
        let isFinalStingAttack = false;

        if (playerHitbox.name === 'PLAYER_SPEAR_ATTACK') {
            damage = playerHitbox.parentPlayer.spearDamage;
            isSpearAttack = true;
        } else if (playerHitbox.name === 'PLAYER_AOE_ATTACK') {
            damage = playerHitbox.parentPlayer.aoeDamage;
            isSpearAttack = false; 
        } else if (playerHitbox.name === 'PLAYER_FINAL_STING') {
            damage = playerHitbox.parentPlayer.finalStingDamage;
            isSpearAttack = true; 
            isFinalStingAttack = true;
        }

        if (damage > 0) {
            boss.takeDamage(damage, isSpearAttack, isFinalStingAttack); 
            playerHitbox.body.setEnable(false);
            playerHitbox.setVisible(false);
        }
    }

    handlePlayerBossMeleeOverlap(player, bossMeleeHitbox) {
        if (bossMeleeHitbox.body.enable && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(bossMeleeHitbox.damage); 
        }
    }

    handlePlayerCollectHoneyShard(player, honeyShard) {
        player.collectItem(honeyShard);
    }

    handlePlayerProjectileOverlap(player, projectile) {
        if (projectile.active && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(projectile.damage);
            projectile.destroy(); 
        }
    }

    updatePlayerHpText(currentHp, maxHp) {
        if (this.playerHpText) this.playerHpText.setText(`HP: ${currentHp}/${maxHp}`);
    }

    updateBossHpText(currentHp, maxHp) {
        if (this.bossHpText) { 
            this.bossHpText.setText(`BOSS HP: ${currentHp}/${maxHp}`);
            if (currentHp <= 0) this.bossHpText.setText('BOSS HP: DEAD');
        }
    }
    
    // --- ВИПРАВЛЕНО: Логіка завершення ---
    handleGameOver() {
        if (this.gameOverHandled) return; 
        this.gameOverHandled = true;
        
        if (this.bossDefeated) {
            // Перемога (гравець помер, але бос теж)
            console.log("Sacrifice Complete! WIN!");
            this.scene.stop(this.scene.key);
            this.scene.start('WinScene');
        } else {
            // Звичайна поразка
            console.log("Game Over!");
            this.scene.stop(this.scene.key);
            this.scene.start('GameOverScene', { fromScene: this.scene.key });
        }
    }
}
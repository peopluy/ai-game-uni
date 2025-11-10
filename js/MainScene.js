// js/MainScene.js

import { Player } from './Player.js';
import { HornetMelee } from './HornetMelee.js';

export class MainScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainScene' });
        
        window.GDD_CONFIG = {
            MAX_MOVE_SPEED: 10 * 32, // px/s (320)
            MAX_FALL_SPEED: 15 * 32, // px/s (480)
            HORIZONTAL_DECELERATION: 1500, // Значення для setDragX (px/s^2)
            HORIZONTAL_ACCELERATION: 1000, // Значення для setAccelerationX (px/s^2)
            
            FLIGHT_THRUST: 1200, // Збільшено, щоб літав вгору
            WORLD_GRAVITY: 800, // Phaser's gravity (px/s^2)

            MAX_FLIGHT_SPEED: 8 * 32 // px/s (256)
        };
    }

    preload() {
        let graphics = this.make.graphics();

        graphics.fillStyle(0x00ff00); // Зелений
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('player_placeholder', 64, 64);
        graphics.clear(); 

        graphics.fillStyle(0x808080); // Сірий
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('wall_placeholder', 64, 64);
        graphics.clear(); 
        
        graphics.fillStyle(0xff0000, 0.5); // Червоний (напівпрозорий)
        graphics.fillRect(0, 0, 96, 32);
        graphics.generateTexture('spear_hitbox', 96, 32);
        graphics.clear(); 

        graphics.fillStyle(0x0000ff, 0.5); // Синій (напівпрозорий)
        graphics.fillCircle(64, 64, 64); 
        graphics.generateTexture('aoe_hitbox', 128, 128);
        graphics.clear(); 

        graphics.fillStyle(0xffff00); // Жовтий
        graphics.fillRect(0, 0, 40, 40);
        graphics.generateTexture('hornet_placeholder', 40, 40);
        graphics.clear(); 

        graphics.destroy(); 
    }

    create() {
        this.physics.world.setBounds(0, 0, 800, 600); 
        this.physics.world.gravity.y = GDD_CONFIG.WORLD_GRAVITY;

        this.input.mouse.disableContextMenu();

        this.worldSolid = this.physics.add.staticGroup();
        this.worldSolid.create(400, 580, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(10, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(790, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(400, 10, 'wall_placeholder').setScale(12.5, 1).refreshBody();

        this.player = new Player(this, 400, 300);
        this.physics.add.collider(this.player, this.worldSolid);
        
        this.hornet = new HornetMelee(this, 100, 100, this.player);
        this.physics.add.collider(this.hornet, this.worldSolid);
        // --- ОНОВЛЕНО: Тепер викликаємо takeDamage гравця при зіткненні ---
        // Але тільки якщо ворог не в стані 'ATTACK' (щоб уникнути подвійного урону)
        this.physics.add.collider(this.player, this.hornet, this.handlePlayerEnemyCollision, null, this);
        // -----------------------------------------------------------------
        
        this.physics.add.overlap(this.player.spearHitbox, this.hornet, this.handlePlayerAttackEnemyOverlap, null, this);
        this.physics.add.overlap(this.player.aoeHitbox, this.hornet, this.handlePlayerAttackEnemyOverlap, null, this);


        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle);
        this.add.text(580, 40, 'W / A / D: Рух', uiTextStyle);
        this.add.text(580, 60, 'ЛКМ: Атака Списом', uiTextStyle);
        this.add.text(580, 80, 'ПКМ: Атака AOE', uiTextStyle);
        
        // --- ОНОВЛЕНО: Відображення HP гравця ---
        this.playerHpText = this.add.text(20, 20, `HP: ${this.player.stats.hp}`, uiTextStyle);
        this.playerStateText = this.add.text(20, 50, `State: ${this.player.playerState}`, uiTextStyle);
        this.hornetHpText = this.add.text(20, 100, `Hornet HP: ${this.hornet.stats.hp}`, uiTextStyle);
        this.hornetStateText = this.add.text(20, 130, `Hornet State: ${this.hornet.state}`, uiTextStyle);
    }

    update(time, delta) {
        this.player.update(time, delta); // Передаємо time, delta
        this.hornet.update(time, delta);

        this.playerHpText.setText(`HP: ${this.player.stats.hp}`); // Оновлення HP гравця
        this.playerStateText.setText(`State: ${this.player.playerState}`);
        this.hornetHpText.setText(`Hornet HP: ${this.hornet.stats.hp}`);
        this.hornetStateText.setText(`Hornet State: ${this.hornet.state}`);
    }

    // --- ОНОВЛЕНО: handlePlayerEnemyCollision ---
    handlePlayerEnemyCollision(player, hornet) {
        // Якщо ворог не в стані ATTACK, інакше він атакує через свій метод
        // Це запобігає подвійному урону від зіткнення + методу атаки
        if (hornet.state !== 'ATTACK' && !player.isDead && player.invulnerableTimer <= 0) {
            player.takeDamage(hornet.stats.damage);
        }
    }
    // ------------------------------------------

    handlePlayerAttackEnemyOverlap(projectile, enemy) {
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
}
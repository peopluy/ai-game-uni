// js/HornetRanged.js

import { EnemyProjectile } from './EnemyProjectile.js';
import { ItemHoneyShard } from './ItemHoneyShard.js';

export class HornetRanged extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_ranged_placeholder');
        this.scene = scene;
        this.player = player;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        this.stats = {
            hp: 20, 
            maxHp: 20,
            moveSpeed: 100,
            damage: 10, 
            sightRange: 20 * 32, 
            attackRange: 15 * 32, 
            hurtDuration: 600,
            attackCooldown: 1500
        };

        this.isDead = false;
        this.hurtTimer = 0;
        this.attackCooldownTimer = 0;

        this.state = 'PATROL'; 

        this.body.setCollideWorldBounds(true);
        this.name = 'ENEMY_RANGED';
    }

    update(time, delta) {
        if (this.isDead || !this.active) return; 

        if (this.state === 'HURT') {
            this.setVisible(!this.visible); 
        } else {
            this.setVisible(true); 
        }

        if (this.attackCooldownTimer > 0) {
            this.attackCooldownTimer -= delta;
        }

        switch (this.state) {
            case 'PATROL':
                this.body.setVelocity(0, 0);
                if (this.getDistanceToPlayer() < this.stats.sightRange) {
                    this.setState('CHASE');
                }
                break;

            case 'CHASE':
                const distance = this.getDistanceToPlayer();
                if (distance > this.stats.sightRange) {
                    this.setState('PATROL');
                    return;
                }

                if (distance < this.stats.attackRange && this.hasLineOfSight()) {
                    this.setState('ATTACK');
                    return;
                }

                const dir = this.getDirectionToPlayer();
                this.body.setVelocity(dir.x * this.stats.moveSpeed, dir.y * this.stats.moveSpeed);
                break;

            case 'ATTACK':
                this.body.setVelocity(0, 0);
                const currentDistance = this.getDistanceToPlayer();

                if (currentDistance > this.stats.attackRange || !this.hasLineOfSight()) {
                    this.setState('CHASE');
                    return;
                }

                if (this.attackCooldownTimer <= 0) {
                    // --- ВИПРАВЛЕНО: Змінено на shootSingleProjectile() ---
                    this.shootSingleProjectile(this.stats.damage); 
                    // --------------------------------------------------
                    this.attackCooldownTimer = this.stats.attackCooldown;
                }
                break;

            case 'HURT':
                this.body.setVelocity(0, 0);
                this.hurtTimer -= delta;
                if (this.hurtTimer <= 0) {
                    this.clearTint(); 
                    this.setState('CHASE');
                }
                break;

            case 'DEAD':
                this.body.setVelocity(0,0);
                break;
        }
    }

    setState(newState) {
        if (this.state === newState) return;

        this.state = newState;
        switch (newState) {
            case 'PATROL':
                this.setTint(0x00ffff);
                break;
            case 'CHASE':
                this.setTint(0x00ced1);
                break;
            case 'ATTACK':
                this.setTint(0x4b0082);
                break;
            case 'HURT':
                this.setTint(0xff00ff); 
                this.hurtTimer = this.stats.hurtDuration;
                break;
            case 'DEAD':
                this.setTint(0x333333);
                this.isDead = true;
                this.body.setEnable(false);
                this.onDeathDropItems();
                
                this.setActive(false);
                this.setVisible(false);
                this.scene.time.delayedCall(500, () => {
                    this.destroy();
                });
                break;
        }
    }

    takeDamage(amount) {
        if (this.isDead || this.state === 'HURT') { 
            return;
        }

        this.stats.hp -= amount;
        console.log(`Ranged Hornet took ${amount} damage, HP is now ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.setState('DEAD');
        } else {
            this.setState('HURT');
        }
    }

    getDistanceToPlayer() {
        if (!this.player || !this.player.body || !this.player.active) return Infinity;
        return Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
    }

    getDirectionToPlayer() {
        if (!this.player || !this.player.body || !this.player.active) return { x: 0, y: 0 };
        const angle = Phaser.Math.Angle.Between(this.x, this.y, this.player.x, this.player.y);
        return { x: Math.cos(angle), y: Math.sin(angle) };
    }

    hasLineOfSight() {
        if (!this.player || !this.player.body || !this.player.active) return false;

        const line = new Phaser.Geom.Line(this.x, this.y, this.player.x, this.player.y);
        const obstacles = this.scene.worldSolid.getChildren();

        for (const obstacle of obstacles) {
            const rect = obstacle.getBounds(); 
            if (Phaser.Geom.Intersects.LineToRectangle(line, rect)) {
                return false;
            }
        }
        return true;
    }

    shootSingleProjectile(damage, angleOffset = 0) {
        const projectile = new EnemyProjectile(this.scene, this.x, this.y);
        if (projectile) {
            this.scene.enemyProjectiles.add(projectile);
            
            const targetAngle = Phaser.Math.Angle.Between(this.x, this.y, this.player.x, this.player.y) + Phaser.Math.DEG_TO_RAD * angleOffset;
            const targetX = this.x + Math.cos(targetAngle) * 500; 
            const targetY = this.y + Math.sin(targetAngle) * 500; 

            projectile.fire(targetX, targetY, damage); 
        }
    }
    
    // Цей метод performRangedAttack є частиною логіки боса, але був скопійований сюди помилково.
    // Він не використовується у звичайних HornetRanged і може бути видалений.
    // Проте, оскільки він не викликається, він не спричинить помилок.
    // Я залишаю його як було, щоб мінімізувати зміни, які не стосуються виправлення.
    performRangedAttack() {
        if (this.isDead || !this.player.active) return;
        
        const rangedDamage = this.stats.damage; // HornetRanged завжди використовує свою базову шкоду

        // Для звичайних HornetRanged завжди стріляємо 3 снаряди
        for (let i = -1; i <= 1; i++) {
            const angleOffset = i * 15; 
            this.shootSingleProjectile(rangedDamage, angleOffset);
        }
    }

    onDeathDropItems() {
        const dropTable = [
            { item: ItemHoneyShard, weight: 80 },
            { item: null, weight: 20 }           
        ];

        const totalWeight = dropTable.reduce((sum, entry) => sum + entry.weight, 0);
        const randomRoll = Phaser.Math.Between(0, totalWeight - 1);

        let currentWeight = 0;
        for (const entry of dropTable) {
            currentWeight += entry.weight;
            if (randomRoll < currentWeight) {
                if (entry.item) {
                    const droppedItem = new entry.item(this.scene, this.x, this.y);
                    this.scene.honeyShards.add(droppedItem);
                    console.log(`Ranged Hornet dropped a ${droppedItem.name}!`);
                } else {
                    console.log("Ranged Hornet dropped nothing.");
                }
                return;
            }
        }
    }
}
// js/HornetFast.js

import { ItemHoneyShard } from './ItemHoneyShard.js'; 

export class HornetFast extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_fast_placeholder'); 
        this.scene = scene;
        this.player = player;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        this.stats = {
            hp: 25, 
            maxHp: 25,
            moveSpeed: 150, 
            dashSpeed: 300,
            damage: 20,    
            sightRange: 12 * 32, 
            attackRange: 1.5 * 32, 
            dashDuration: 500,
            retreatDuration: 1000, 
            dashCooldown: 2000, 
            hurtDuration: 600,
            deathDuration: 1000 // Додано: тривалість "смерті" перед повним видаленням
        };

        this.isDead = false;
        this.hurtTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashTimer = 0;
        this.retreatTimer = 0;
        this.deathTimer = 0; // Додано: таймер смерті

        this.state = 'PATROL'; 

        this.body.setCollideWorldBounds(true);
        this.name = 'ENEMY_FAST'; 
    }

    update(time, delta) {
        if (this.isDead) {
            // Оновлення таймера смерті
            if (this.deathTimer > 0) {
                this.deathTimer -= delta;
                if (this.deathTimer <= 0) {
                    this.destroy(); // Повне знищення об'єкта
                }
            }
            return; // Перестаємо оновлювати логіку, якщо ворог мертвий
        }

        if (this.state === 'HURT') {
            this.setVisible(!this.visible); 
        } else {
            this.setVisible(true); 
        }

        if (this.dashCooldownTimer > 0) {
            this.dashCooldownTimer -= delta;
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

                if (distance < this.stats.attackRange && this.dashCooldownTimer <= 0) {
                    this.setState('DASH'); 
                    return;
                }

                const dir = this.getDirectionToPlayer();
                this.body.setVelocity(dir.x * this.stats.moveSpeed, dir.y * this.stats.moveSpeed);
                break;

            case 'DASH':
                this.dashTimer -= delta;
                if (this.dashTimer <= 0) {
                    this.setState('RETREAT'); 
                    return;
                }
                const dashDir = this.getDirectionToPlayer();
                this.body.setVelocity(dashDir.x * this.stats.dashSpeed, dashDir.y * this.stats.dashSpeed);
                break;

            case 'RETREAT':
                this.retreatTimer -= delta;
                if (this.retreatTimer <= 0) {
                    this.setState('CHASE'); 
                    return;
                }
                const retreatDir = this.getDirectionToPlayer();
                this.body.setVelocity(-retreatDir.x * this.stats.moveSpeed, -retreatDir.y * this.stats.moveSpeed);
                break;

            case 'HURT':
                this.body.setVelocity(0, 0);
                this.hurtTimer -= delta;
                if (this.hurtTimer <= 0) {
                    this.setState('CHASE');
                }
                break;

            case 'DEAD':
                this.body.setVelocity(0,0);
                // Тут логіка вже не потрібна, таймер смерті обробляється на початку update()
                break;
        }
    }

    setState(newState) {
        if (this.state === newState) return;

        this.state = newState;
        switch (newState) {
            case 'PATROL':
                this.setTint(0x00ff00); 
                break;
            case 'CHASE':
                this.setTint(0x32cd32); 
                break;
            case 'DASH':
                this.setTint(0x006400); 
                this.dashTimer = this.stats.dashDuration;
                this.dashCooldownTimer = this.stats.dashCooldown;
                break;
            case 'RETREAT':
                this.setTint(0x6b8e23); 
                this.retreatTimer = this.stats.retreatDuration;
                break;
            case 'HURT':
                this.setTint(0xff00ff);
                this.hurtTimer = this.stats.hurtDuration;
                break;
            case 'DEAD':
                this.setTint(0x333333);
                this.isDead = true;
                this.body.setEnable(false);
                this.setVisible(false);
                this.onDeathDropItems();
                this.deathTimer = this.stats.deathDuration; // Запускаємо таймер смерті
                break;
        }
    }

    // ... (решта методів: takeDamage, getDistanceToPlayer, getDirectionToPlayer, onDeathDropItems - без змін) ...
    takeDamage(amount) {
        if (this.isDead || this.state === 'HURT') { 
            return;
        }

        this.stats.hp -= amount;
        console.log(`Fast Hornet took ${amount} damage, HP is now ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.setState('DEAD');
        } else {
            this.setState('HURT');
        }
    }

    getDistanceToPlayer() {
        if (!this.player || !this.player.body) return Infinity;
        return Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
    }

    getDirectionToPlayer() {
        if (!this.player || !this.player.body) return { x: 0, y: 0 };
        const angle = Phaser.Math.Angle.Between(this.x, this.y, this.player.x, this.player.y);
        return { x: Math.cos(angle), y: Math.sin(angle) };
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
                    console.log(`Fast Hornet dropped a ${droppedItem.name}!`);
                } else {
                    console.log("Fast Hornet dropped nothing.");
                }
                return;
            }
        }
    }
}
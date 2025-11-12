// js/HornetFast.js

import { ItemHoneyShard } from './ItemHoneyShard.js'; 

export class HornetFast extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_fast_sheet');
        this.scene = scene;
        this.player = player;
        this.name = 'ENEMY_FAST';
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        
        // --- ВИПРАВЛЕНО: Корекція тіла для 128x128 ---
        const bodySize = 40; // Швидкий шершень має бути меншим, ніж інші
        const offset = (128 - bodySize) / 2; 
        this.body.setSize(bodySize, bodySize);
        this.body.setOffset(offset, offset);
        // -------------------------------------------

        this.play('hornet_fast_fly');

        this.stats = {
            hp: 25, 
            maxHp: 25,
            damage: 20, 
            moveSpeed: 200, 
            dashSpeed: 400, 
            retreatSpeed: 150, 
            sightRange: 18 * 32, 
            attackRange: 2 * 32, 
            dashCooldown: 3000, 
            dashDuration: 500, 
            retreatDuration: 1000, 
            hurtDuration: 300 
        };

        this.isDead = false;
        this.state = 'PATROL'; 
        this.hurtTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashTimer = 0;
        this.retreatTimer = 0;
        this.deathTimer = 0; 

        this.body.setCollideWorldBounds(true);
        this.startX = x;
        this.patrolDirection = 1;
        this.patrolDistance = 100;
    }

    update(time, delta) {
        if (this.isDead || !this.active) return;

        // Поворот спрайта до гравця
        if (this.player.x < this.x) {
            this.setFlipX(true);
        } else {
            this.setFlipX(false);
        }

        if (this.state === 'HURT') {
            this.setVisible(!this.visible); // Мигання при отриманні урону
        } else {
            this.setVisible(true); // Завжди видимий в інших станах
        }

        // Оновлення таймерів
        if (this.dashCooldownTimer > 0) {
            this.dashCooldownTimer -= delta;
        }
        if (this.dashTimer > 0) {
            this.dashTimer -= delta;
        }
        if (this.retreatTimer > 0) {
            this.retreatTimer -= delta;
        }
        if (this.hurtTimer > 0) {
            this.hurtTimer -= delta;
        }


        switch (this.state) {
            case 'PATROL':
                this.body.setVelocityX(this.stats.moveSpeed * this.patrolDirection);
                // Простий патруль: змінюємо напрямок, якщо досягнули певної відстані від стартової точки
                if (Math.abs(this.x - this.startX) >= this.patrolDistance) {
                    this.patrolDirection *= -1;
                    this.startX = this.x; // Скидаємо стартову точку для нової дистанції
                }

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
                    this.setState('DASH_ATTACK');
                    return;
                }

                const dir = this.getDirectionToPlayer();
                this.body.setVelocity(dir.x * this.stats.moveSpeed, dir.y * this.stats.moveSpeed);
                break;

            case 'DASH_ATTACK':
                if (this.dashTimer <= 0) { // Якщо даш ще не почався або закінчився
                    this.body.setVelocity(0, 0); // Зупиняємося перед дашем
                    
                    const dashDirection = this.getDirectionToPlayer();
                    this.body.setVelocity(dashDirection.x * this.stats.dashSpeed, dashDirection.y * this.stats.dashSpeed);
                    this.dashTimer = this.stats.dashDuration;
                    this.dashCooldownTimer = this.stats.dashCooldown;
                } else if (this.dashTimer <= delta) { // Даш закінчується в цьому кадрі
                    this.body.setVelocity(0, 0);
                    this.setState('RETREAT');
                }
                break;

            case 'RETREAT':
                if (this.retreatTimer <= 0) { // Початок відступу
                    const awayDirection = this.getDirectionToPlayer();
                    this.body.setVelocity(-awayDirection.x * this.stats.retreatSpeed, -awayDirection.y * this.stats.retreatSpeed);
                    this.retreatTimer = this.stats.retreatDuration;
                } else if (this.retreatTimer <= delta) { // Відступ закінчується
                    this.body.setVelocity(0, 0);
                    this.setState('CHASE');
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
                break;
            case 'CHASE':
                this.clearTint(); // Якщо переслідуємо, не блимаємо і не затінені
                break;
            case 'DASH_ATTACK':
                // Можна додати візуальний ефект підготовки до дашу
                break;
            case 'RETREAT':
                // Можна додати візуальний ефект відступу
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
        console.log(`Fast Hornet took ${amount} damage, HP is now ${this.stats.hp}`);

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
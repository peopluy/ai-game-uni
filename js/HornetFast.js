// js/HornetFast.js

import { ItemHoneyShard } from './ItemHoneyShard.js'; // Для здобичі

export class HornetFast extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_fast_placeholder');
        this.scene = scene;
        this.player = player;
        this.name = 'ENEMY_FAST';
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        // --- ОНОВЛЕНО СТАТИСТИКУ ---
        this.stats = {
            hp: 25, // Було 1 (GDD 4.1)
            maxHp: 25,
            damage: 20, // GDD 4.1 (вищий урон)
            moveSpeed: 200, // Швидкість переслідування (GDD 4.1)
            dashSpeed: 300, // Швидкість ривка
            retreatSpeed: 120, // Швидкість відступу
            sightRange: 12 * 32, // GDD 4.1
            attackRange: 2 * 32, // GDD 4.1
            dashCooldown: 5000, // Кулдаун ривка (GDD 4.4 - 5.0s)
            dashDuration: 500, // Тривалість ривка (припущення)
            retreatDuration: 1000, // Тривалість відступу
            hurtDuration: 300 // GDD 4.2 (використовуємо 0.3с)
        };
        // -------------------------

        this.isDead = false;
        this.state = 'PATROL'; // GDD 4.4
        this.hurtTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashTimer = 0;
        this.retreatTimer = 0;
        this.deathTimer = 0; // Для затримки destroy()

        this.body.setCollideWorldBounds(true);
    }

    takeDamage(amount) {
        if (this.isDead || this.state === 'HURT') return;

        this.stats.hp -= amount;
        console.log(`${this.name} took ${amount} damage. HP: ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.isDead = true;
            this.state = 'DEAD';
            this.onDeath();
        } else {
            // Стан HURT (GDD 4.2)
            this.setTint(0xff0000);
            this.state = 'HURT';
            this.hurtTimer = this.stats.hurtDuration;
            this.body.setVelocity(0, 0); // Зупиняємося при отриманні урону
        }
    }

    onDeath() {
        this.setTint(0x333333);
        this.body.stop();
        this.body.setEnable(false);
        this.setActive(false); // <--- ВАЖЛИВО
        this.setVisible(false); // <--- ВАЖЛИВО

        // Логіка випадіння меду (GDD 3.1)
        const dropTable = [
            { item: ItemHoneyShard, weight: 70 },
            { item: null, weight: 30 }           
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
                }
                break;
            }
        }

        this.scene.time.delayedCall(500, () => { 
            this.destroy(); 
            console.log(`${this.name} destroyed.`);
        });
    }


    update(time, delta) {
        if (this.isDead || !this.active) {
            return;
        }

        // --- FSM (GDD 4.4) ---

        if (this.state === 'HURT') {
            this.hurtTimer -= delta;
            if (this.hurtTimer <= 0) {
                this.clearTint();
                this.state = 'CHASE'; // Повертаємося до переслідування
            }
            return; // Не робимо нічого іншого в стані HURT
        }
        
        if (this.dashCooldownTimer > 0) {
            this.dashCooldownTimer -= delta;
        }

        const distanceToPlayer = this.getDistanceToPlayer();

        switch (this.state) {
            case 'PATROL': // GDD 4.4
                this.body.setVelocity(0, 0); // (Або додати логіку патрулювання)
                if (distanceToPlayer < this.stats.sightRange) {
                    this.state = 'CHASE';
                }
                break;

            case 'CHASE': // GDD 4.4 (ENGAGE_DASH)
                // Переслідуємо гравця
                const dir = this.getDirectionToPlayer();
                this.body.setVelocity(dir.x * this.stats.moveSpeed, dir.y * this.stats.moveSpeed);

                // Якщо ми досить близько і кулдаун готовий, атакуємо
                if (distanceToPlayer < this.stats.attackRange && this.dashCooldownTimer <= 0) {
                    this.state = 'DASH'; // DASH - це наша АТАКА
                    this.dashTimer = this.stats.dashDuration;
                    this.dashCooldownTimer = this.stats.dashCooldown; // GDD 4.4 - 5.0s
                }
                break;

            case 'DASH': // GDD 4.4 (ATTACK)
                // Ривок до гравця. Урон наноситься в handlePlayerEnemyCollision
                const dashDir = this.getDirectionToPlayer();
                this.body.setVelocity(dashDir.x * this.stats.dashSpeed, dashDir.y * this.stats.dashSpeed);

                this.dashTimer -= delta;
                if (this.dashTimer <= 0) {
                    this.state = 'RETREAT'; // GDD 4.4: Event.AttackFinished -> RETREAT
                    this.retreatTimer = this.stats.retreatDuration;
                }
                break;

            case 'RETREAT': // GDD 4.4
                this.retreatTimer -= delta;
                
                // Відступаємо від гравця
                const retreatDir = this.getDirectionToPlayer();
                this.body.setVelocity(-retreatDir.x * this.stats.retreatSpeed, -retreatDir.y * this.stats.retreatSpeed);

                if (this.retreatTimer <= 0) {
                    this.state = 'CHASE'; // Повертаємося до переслідування
                }
                
                // Якщо гравець вийшов з поля зору під час відступу
                if (distanceToPlayer > this.stats.sightRange) {
                    this.state = 'PATROL'; // GDD 4.4
                }
                break;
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
}
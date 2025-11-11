// js/HornetMelee.js

// Імпортуємо, оскільки onDeath() створює мед
import { ItemHoneyShard } from './ItemHoneyShard.js';

export class HornetMelee extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_placeholder');
        this.scene = scene;
        this.player = player;
        this.name = 'ENEMY';
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.body.setAllowGravity(false); 

        // Статистика (залишаємо ту, що ви надали)
        this.stats = {
            hp: 30, 
            maxHp: 30,
            damage: 15, 
            speed: 80, // (Ваше значення)
            attackRange: 50, 
            detectionRange: 350, 
            attackCooldown: 1000,
            hurtDuration: 200
        };

        this.isDead = false;
        this.state = 'PATROL'; 
        this.attackTimer = 0;

        this.patrolDirection = 1;
        this.patrolDistance = 100;
        this.startX = x;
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
            this.setTint(0xff0000); 
            this.state = 'HURT';
            this.scene.time.delayedCall(this.stats.hurtDuration, () => {
                if (!this.isDead) {
                    this.clearTint(); 
                    this.state = 'CHASE'; 
                }
            });
        }
    }

    onDeath() {
        this.setTint(0x333333); 
        this.body.stop();
        this.body.setEnable(false);
        this.setActive(false); 
        this.setVisible(false); 

        // Логіка випадіння меду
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
        if (this.state === 'HURT') {
            this.body.setVelocity(0, 0); 
            return;
        }

        if (this.attackTimer > 0) {
            this.attackTimer -= delta;
        }

        const distanceToPlayer = this.getDistanceToPlayer(); // Використовуємо нову функцію

        if (distanceToPlayer < this.stats.attackRange && this.attackTimer <= 0) {
            this.state = 'ATTACK';
            this.attackPlayer();
        } else if (distanceToPlayer < this.stats.detectionRange) {
            this.state = 'CHASE';
            this.chasePlayer();
        } else {
            this.state = 'PATROL';
            this.patrol();
        }
    }

    patrol() {
        if (this.x >= this.startX + this.patrolDistance) {
            this.patrolDirection = -1;
        } else if (this.x <= this.startX - this.patrolDistance) {
            this.patrolDirection = 1;
        }
        this.body.setVelocityX(this.stats.speed * this.patrolDirection * 0.7); // Трохи повільніше
        this.body.setVelocityY(0); // Переконуємося, що він не рухається по Y
    }

    // --- ОНОВЛЕНО: chasePlayer() ---
    chasePlayer() {
        // Отримуємо нормалізований вектор напрямку (довжиною 1)
        const dir = this.getDirectionToPlayer();
        // Застосовуємо швидкість до цього напрямку
        this.body.setVelocity(dir.x * this.stats.speed, dir.y * this.stats.speed);
    }
    // ----------------------------

    attackPlayer() {
        if (this.attackTimer <= 0) {
            this.attackTimer = this.stats.attackCooldown;
            console.log(`HornetMelee in attack state!`);
        }
    }

    // --- ДОДАНО: getDistanceToPlayer() та getDirectionToPlayer() ---
    getDistanceToPlayer() {
        if (!this.player || !this.player.body || !this.player.active) return Infinity;
        return Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
    }

    getDirectionToPlayer() {
        if (!this.player || !this.player.body || !this.player.active) return { x: 0, y: 0 };
        // Знаходимо кут до гравця
        const angle = Phaser.Math.Angle.Between(this.x, this.y, this.player.x, this.player.y);
        // Повертаємо X та Y компоненти цього кута (вони завжди будуть в сумі давати 1)
        return { x: Math.cos(angle), y: Math.sin(angle) };
    }
    // ---------------------------------------------------------
}
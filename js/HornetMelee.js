// js/HornetMelee.js

import { ItemHoneyShard } from './ItemHoneyShard.js'; // Імпортуємо новий клас

export class HornetMelee extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_placeholder');
        this.scene = scene;
        this.player = player;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        this.stats = {
            hp: 30,
            maxHp: 30,
            moveSpeed: 100,
            damage: 15,
            sightRange: 10 * 32,
            attackRange: 1.5 * 32,
            hurtDuration: 600, 
            attackCooldown: 1000
        };

        this.isDead = false;
        this.hurtTimer = 0;
        this.attackTimer = 0;
        this.attackCooldownTimer = 0;
        this.attackDuration = 500;

        this.state = 'PATROL';

        this.body.setCollideWorldBounds(true);
        this.name = 'ENEMY'; 
    }

    update(time, delta) {
        if (this.isDead) return;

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
                if (distance < this.stats.attackRange) {
                    this.setState('ATTACK');
                    return;
                }

                const dir = this.getDirectionToPlayer();
                this.body.setVelocity(dir.x * this.stats.moveSpeed, dir.y * this.stats.moveSpeed);
                break;

            case 'ATTACK':
                this.body.setVelocity(0, 0);
                if (this.attackCooldownTimer <= 0) {
                    this.attackPlayer();
                    this.attackCooldownTimer = this.stats.attackCooldown;
                }
                this.attackTimer -= delta;
                if (this.attackTimer <= 0) {
                    this.setState('CHASE');
                }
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
                break;
        }
    }

    setState(newState) {
        if (this.state === newState) return;

        this.state = newState;
        switch (newState) {
            case 'PATROL':
                this.setTint(0xffff00);
                break;
            case 'CHASE':
                this.setTint(0xffa500);
                break;
            case 'ATTACK':
                this.setTint(0xff0000);
                this.attackTimer = this.stats.attackDuration;
                if (this.attackCooldownTimer <= 0) {
                     this.attackPlayer();
                     this.attackCooldownTimer = this.stats.attackCooldown;
                }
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
                // --- ДОДАНО: Виклик системи здобичі ---
                this.onDeathDropItems();
                // ------------------------------------
                break;
        }
    }

    takeDamage(amount) {
        if (this.isDead || this.state === 'HURT') { 
            return;
        }

        this.stats.hp -= amount;
        console.log(`Hornet took ${amount} damage, HP is now ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.setState('DEAD');
        } else {
            this.setState('HURT');
        }
    }

    attackPlayer() {
        if (this.player && !this.player.isDead && this.player.invulnerableTimer <= 0) {
            this.player.takeDamage(this.stats.damage);
            console.log("Hornet attacked player!");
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

    // --- ДОДАНО: Метод для випадіння предметів при смерті ---
    onDeathDropItems() {
        // Таблиця 3.1: Зважена таблиця випадіння
        const dropTable = [
            { item: ItemHoneyShard, weight: 80 }, // 80% шанс на мед
            { item: null, weight: 20 }           // 20% шанс нічого
        ];

        const totalWeight = dropTable.reduce((sum, entry) => sum + entry.weight, 0);
        const randomRoll = Phaser.Math.Between(0, totalWeight - 1); // Випадкове число від 0 до (загальна вага - 1)

        let currentWeight = 0;
        for (const entry of dropTable) {
            currentWeight += entry.weight;
            if (randomRoll < currentWeight) {
                if (entry.item) {
                    // Створюємо предмет у позиції ворога
                    // Зверніть увагу: ми передаємо this.scene, щоб ItemHoneyShard мав доступ до сцени
                    const droppedItem = new entry.item(this.scene, this.x, this.y);
                    // Додаємо предмет до групи предметів у сцені
                    this.scene.honeyShards.add(droppedItem);
                    console.log(`Hornet dropped a ${droppedItem.name}!`);
                } else {
                    console.log("Hornet dropped nothing.");
                }
                return; // Предмет випав, виходимо
            }
        }
    }
    // ----------------------------------------------------
}
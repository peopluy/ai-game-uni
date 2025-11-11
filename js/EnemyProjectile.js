// js/EnemyProjectile.js

export class EnemyProjectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture) {
        // Конструктор тепер приймає лише текстуру
        super(scene, x, y, texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.body.setCollideWorldBounds(true);
        this.body.onWorldBounds = true; // Спрацьовує при виході за межі
        this.name = 'ENEMY_PROJECTILE';

        this.speed = 300; // Швидкість снаряда (можете змінити)
        this.damage = 0;  // Урон буде встановлено при пострілі

        // Обробник виходу за межі світу
        this.scene.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === this) {
                this.destroy();
            }
        });
    }

    /**
     * Запускає снаряд у бік цілі та встановлює його урон.
     * @param {number} targetX - X-координата цілі
     * @param {number} targetY - Y-координата цілі
     * @param {number} damage - Кількість урону
     */
    fire(targetX, targetY, damage) {
        this.damage = damage; // Встановлюємо урон
        const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
        this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);
    }
}
// js/EnemyProjectile.js

export class EnemyProjectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, targetX, targetY, damage) {
        super(scene, x, y, 'enemy_projectile_placeholder');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        // --- ВИПРАВЛЕНО: Додано setAllowGravity(false) ---
        this.body.setAllowGravity(false); // Снаряди не падають під дією гравітації
        // ------------------------------------------------

        this.body.setCollideWorldBounds(true);
        this.body.onWorldBounds = true;
        this.setOrigin(0.5);
        this.name = 'ENEMY_PROJECTILE';
        this.damage = damage;

        this.speed = 200;

        const angle = Phaser.Math.Angle.Between(x, y, targetX, targetY);
        this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);

        this.body.world.on('worldbounds', (body) => {
            if (body.gameObject === this) {
                this.destroy();
            }
        });
    }
}
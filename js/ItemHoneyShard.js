// js/ItemHoneyShard.js

export class ItemHoneyShard extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'honey_shard_placeholder');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        // --- ОНОВЛЕНО: Фізичні властивості медового осколка ---
        this.body.setAllowGravity(false); // Мед не падає під дією гравітації
        this.body.setImmovable(true);    // Мед залишається на місці і не рухається від зіткнень
        this.body.setCollideWorldBounds(true); // Мед залишається в межах світу
        // ---------------------------------------------------

        this.body.setCircle(16); 
        this.setOrigin(0.5); 
        this.name = 'ITEM_HONEY_SHARD'; 

        this.stats = {
            healingAmount: 10
        };
    }
}
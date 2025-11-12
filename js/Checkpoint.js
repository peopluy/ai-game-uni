// js/Checkpoint.js

export class Checkpoint extends Phaser.GameObjects.Sprite {
    constructor(scene, x, y, id) {
        super(scene, x, y, 'checkpoint_placeholder');
        this.scene = scene;
        this.id = id;
        this.activated = false;

        this.scene.add.existing(this);
        this.scene.physics.world.enable(this);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);

        // --- ДОДАНО: Робіть чекпоїнт невидимим за замовчуванням ---
        this.setVisible(false);
        // --------------------------------------------------------

        // Якщо чекпоїнт вже був збережений, він має бути неактивним
        const savedCheckpointX = parseFloat(localStorage.getItem('lastCheckpointX'));
        const savedCheckpointY = parseFloat(localStorage.getItem('lastCheckpointY'));
        if (savedCheckpointX === x && savedCheckpointY === y) {
            this.activated = true;
            console.log(`Checkpoint ${this.id} at (${x}, ${y}) was already active.`);
            // Можливо, тут можна змінити його вигляд на "активний"
            // this.setTint(0x00ff00); 
        }
    }

    activate() {
        if (!this.activated) {
            this.activated = true;
            this.scene.events.emit('checkpointActivated', this.id, this.x, this.y);
            console.log(`Checkpoint ${this.id} activated!`);
            // Можливо, тут можна додати візуальний або звуковий ефект
            // this.setTint(0x00ff00); // Зелений відтінок для активного чекпоїнту (якщо буде видимий)
        }
    }
}
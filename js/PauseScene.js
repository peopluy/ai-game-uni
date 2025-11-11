// js/PauseScene.js

export class PauseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PauseScene' });
    }

    // --- ДОДАНО МЕТОД INIT ---
    init(data) {
        this.fromScene = data.fromScene || 'Level1Scene';
        console.log(`PauseScene loaded from: ${this.fromScene}`);
    }
    // ------------------------

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 0.7)
            .setScrollFactor(0);

        const textStyle = { 
            fontSize: '48px', 
            fill: '#ffffff', 
            fontFamily: 'Arial',
            align: 'center'
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 150, 'PAUSED', textStyle)
            .setOrigin(0.5)
            .setScrollFactor(0);

        // Кнопка Resume
        const resumeButton = this.add.text(cameraWidth / 2, cameraHeight / 2 - 50, 'Resume', { ...textStyle, fontSize: '36px', fill: '#00ff00' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        resumeButton.on('pointerdown', () => this.resumeGame());

        // Кнопка Restart Level (Очищує чекпойнт)
        const restartButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 20, 'Restart Level', { ...textStyle, fontSize: '36px', fill: '#ffff00' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        restartButton.on('pointerdown', () => {
            // --- ОНОВЛЕНО ---
            this.scene.stop(this.fromScene);
            this.scene.stop();
            this.scene.start(this.fromScene, { newGame: true });
            // ----------------
        });

        // Кнопка Quit to Menu (Очищує чекпойнт)
        const quitButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 90, 'Quit to Menu', { ...textStyle, fontSize: '36px', fill: '#ff0000' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        quitButton.on('pointerdown', () => {
            // --- ОНОВЛЕНО ---
            this.scene.stop(this.fromScene); 
            this.scene.stop();
            this.scene.start('MainMenuScene'); // MainMenuScene завжди запускає newGame: true
            // ----------------
        });

        this.input.keyboard.on('keydown-ESC', this.resumeGame, this);
    }
    
    resumeGame() {
        this.scene.stop(); 
        // --- ОНОВЛЕНО ---
        this.scene.resume(this.fromScene); // Відновлюємо правильну сцену
        // ----------------
    }
}
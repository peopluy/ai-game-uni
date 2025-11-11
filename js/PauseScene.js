// js/PauseScene.js

export class PauseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PauseScene' });
    }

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
            // --- ВИПРАВЛЕННЯ: ОЧИЩУЄМО ЧЕКПОЙНТ ---
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            // ------------------------------------
            this.scene.stop('Level1Scene');
            this.scene.stop();
            this.scene.start('Level1Scene');
        });

        // Кнопка Quit to Menu (Очищує чекпойнт)
        const quitButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 90, 'Quit to Menu', { ...textStyle, fontSize: '36px', fill: '#ff0000' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        quitButton.on('pointerdown', () => {
            // --- ВИПРАВЛЕННЯ: ОЧИЩУЄМО ЧЕКПОЙНТ ---
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            // ------------------------------------
            this.scene.stop('Level1Scene'); 
            this.scene.stop();
            this.scene.start('MainMenuScene'); 
        });

        this.add.text(cameraWidth / 2, cameraHeight - 50, 'Натисніть ESC для паузи/продовження', { fontSize: '18px', fill: '#cccccc' })
            .setOrigin(0.5)
            .setScrollFactor(0);
    }
    
    resumeGame() {
        this.scene.stop(); 
        this.scene.resume('Level1Scene'); 
    }
}
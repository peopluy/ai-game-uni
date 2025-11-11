// js/GameOverScene.js

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 0.8)
            .setScrollFactor(0);

        const textStyle = { 
            fontSize: '64px', 
            fill: '#ff0000',
            fontFamily: 'Arial',
            align: 'center'
        };
        const buttonStyle = { 
            fontSize: '48px', 
            fill: '#ffffff',
            fontFamily: 'Arial',
            align: 'center'
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 150, 'GAME OVER', textStyle)
            .setOrigin(0.5)
            .setScrollFactor(0);

        // 1. "Retry (Checkpoint)" -> НЕ ОЧИЩУЄ
        const retryButton = this.add.text(cameraWidth / 2, cameraHeight / 2, 'Retry (Checkpoint)', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        retryButton.on('pointerdown', () => {
            // НЕ ОЧИЩУЄМО. Просто перезапускаємо сцену.
            this.scene.stop('Level1Scene'); 
            this.scene.stop();              
            this.scene.start('Level1Scene'); 
        });
        retryButton.on('pointerover', () => retryButton.setStyle({ fill: '#ffff00' }));
        retryButton.on('pointerout', () => retryButton.setStyle({ fill: '#ffffff' }));

        // 2. "Restart Game" -> ОЧИЩУЄ
        const restartButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 80, 'Restart Game', buttonStyle)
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
        restartButton.on('pointerover', () => restartButton.setStyle({ fill: '#ffff00' }));
        restartButton.on('pointerout', () => restartButton.setStyle({ fill: '#ffffff' }));

        // 3. "Quit to Menu" -> ОЧИЩУЄ
        const quitButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 160, 'Quit to Menu', { ...buttonStyle, fontSize: '36px', fill: '#cccccc' })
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
        quitButton.on('pointerover', () => quitButton.setStyle({ fill: '#ffffff' }));
        quitButton.on('pointerout', () => quitButton.setStyle({ fill: '#cccccc' }));
    }
}
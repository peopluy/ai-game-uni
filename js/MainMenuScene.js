// js/MainMenuScene.js

export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        // Зупиняємо всі інші сцени
        if (this.scene.isActive('Level1Scene')) {
            this.scene.stop('Level1Scene');
        }
        if (this.scene.isActive('PauseScene')) {
            this.scene.stop('PauseScene');
        }
        if (this.scene.isActive('GameOverScene')) {
            this.scene.stop('GameOverScene');
        }

        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 1)
            .setScrollFactor(0);

        const titleStyle = { 
            fontSize: '96px', 
            fill: '#ffd700', 
            fontFamily: 'Arial Black',
            align: 'center'
        };
        const buttonStyle = { 
            fontSize: '48px', 
            fill: '#ffffff', 
            fontFamily: 'Arial',
            align: 'center'
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 200, 'Queen\'s Sting', titleStyle)
            .setOrigin(0.5)
            .setScrollFactor(0);

        const startGameButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 50, 'Start Game', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);

        startGameButton.on('pointerdown', () => {
            // --- ВИПРАВЛЕННЯ: ЗАВЖДИ ОЧИЩУЄМО ЧЕКПОЙНТ ПРИ СТАРТІ З МЕНЮ ---
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            // -----------------------------------------------------------
            this.scene.start('Level1Scene');
        });
        startGameButton.on('pointerover', () => startGameButton.setStyle({ fill: '#ffff00' }));
        startGameButton.on('pointerout', () => startGameButton.setStyle({ fill: '#ffffff' }));

        const optionsButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 150, 'Options', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        optionsButton.on('pointerdown', () => {
            console.log("Options button clicked (not implemented yet)");
        });
        optionsButton.on('pointerover', () => optionsButton.setStyle({ fill: '#ffff00' }));
        optionsButton.on('pointerout', () => optionsButton.setStyle({ fill: '#ffffff' }));

        this.add.text(cameraWidth / 2, cameraHeight - 50, 'v0.1.0', { fontSize: '18px', fill: '#cccccc' })
            .setOrigin(0.5)
            .setScrollFactor(0);
    }
}
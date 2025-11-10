// js/PauseScene.js

export class PauseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PauseScene' });
    }

    create() {
        // Створюємо напівпрозорий фон, щоб показати, що гра на паузі
        this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7);
        this.add.text(400, 200, 'PAUSED', { fontSize: '48px', fill: '#ffffff' }).setOrigin(0.5);

        // Кнопка "Resume"
        // GDD Таблиця 6.1: PAUSE -> (Input.Resume) -> GAMEPLAY
        const resumeButton = this.add.text(400, 300, 'Resume', { fontSize: '32px', fill: '#0f0' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
        
        resumeButton.on('pointerdown', () => this.resumeGame());

        // Кнопка "Quit to Menu"
        // GDD Таблиця 6.1: PAUSE -> (Input.QuitToMenu) -> MAIN_MENU
        const quitButton = this.add.text(400, 400, 'Quit to Menu', { fontSize: '32px', fill: '#f00' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
            
        quitButton.on('pointerdown', () => {
            this.scene.stop('MainScene'); // Повністю зупиняємо ігрову сцену
            this.scene.start('MainMenuScene'); // Повертаємося в головне меню
        });

        // Додаємо слухача клавіші 'ESC' для виходу з паузи
        // GDD Таблиця 6.1: PAUSE -> (Input.Resume) -> GAMEPLAY
        this.input.keyboard.on('keydown-ESC', this.resumeGame, this);
    }
    
    resumeGame() {
        this.scene.stop(); // Зупиняємо цю сцену (PauseScene)
        this.scene.resume('MainScene'); // Відновлюємо MainScene
    }
}
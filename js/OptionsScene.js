// js/OptionsScene.js

export class OptionsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'OptionsScene' });
    }

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        // Фон (темний)
        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x222222);

        // Заголовок
        this.add.text(cameraWidth / 2, 150, 'OPTIONS', {
            fontSize: '64px',
            fill: '#ffd700',
            fontFamily: 'Arial Black'
        }).setOrigin(0.5);

        // --- Слайдер гучності ---
        this.add.text(cameraWidth / 2, cameraHeight / 2 - 50, 'Music Volume', {
            fontSize: '32px',
            fill: '#ffffff'
        }).setOrigin(0.5);

        // Параметри слайдера
        const sliderWidth = 400;
        const sliderHeight = 20;
        const sliderX = cameraWidth / 2 - sliderWidth / 2;
        const sliderY = cameraHeight / 2 + 20;

        // Малюємо лінію слайдера (фон)
        const sliderBar = this.add.graphics();
        sliderBar.fillStyle(0x888888, 1);
        sliderBar.fillRect(sliderX, sliderY, sliderWidth, sliderHeight);

        // Отримуємо поточну гучність (0.0 - 1.0)
        const currentVolume = this.sound.volume;

        // Створюємо повзунок (ручку)
        const sliderHandle = this.add.circle(
            sliderX + (sliderWidth * currentVolume), // Позиція залежить від гучності
            sliderY + sliderHeight / 2, 
            20, 
            0x00ff00
        ).setInteractive({ useHandCursor: true, draggable: true });

        // Логіка перетягування
        this.input.on('drag', (pointer, gameObject, dragX, dragY) => {
            // Обмежуємо рух повзунка межами лінії
            if (dragX < sliderX) dragX = sliderX;
            if (dragX > sliderX + sliderWidth) dragX = sliderX + sliderWidth;

            gameObject.x = dragX;

            // Розраховуємо нову гучність (від 0 до 1)
            const newVolume = (dragX - sliderX) / sliderWidth;
            
            // Застосовуємо гучність глобально
            this.sound.setVolume(newVolume);
        });
        // -------------------------

        // Кнопка "Назад"
        const backButton = this.add.text(cameraWidth / 2, cameraHeight - 150, 'Back to Menu', {
            fontSize: '40px',
            fill: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        backButton.on('pointerdown', () => {
            this.scene.start('MainMenuScene');
        });
        
        backButton.on('pointerover', () => backButton.setStyle({ fill: '#ff0000' }));
        backButton.on('pointerout', () => backButton.setStyle({ fill: '#ffffff' }));
    }
}
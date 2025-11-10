// game.js

/**
 * Переклад значень GDD (Таблиця 2.1) у пікселі Phaser.
 * Припущення: 1 "одиниця" GDD = 100 пікселів.
 * Godot 'GravityScale' 2.5 * базова гравітація (980) ~= 2500.
 * Ми встановимо світову гравітацію Phaser на 2500.
 */
const GDD_CONFIG = {
    PPM: 100, // Pixels Per Meter (Наше припущення)
    WORLD_GRAVITY: 2500, // (GDD GravityScale 2.5 * 1000) - сильна гравітація для відчуття "ваги"
    
    // Параметри гравця з Таблиці 2.1 (перемножені на PPM)
    FLIGHT_THRUST: 40.0 * 100,      // 4000 (Прискорення вгору)
    MAX_FALL_SPEED: 15.0 * 100,     // 1500 (Макс. швидкість падіння)
    MAX_FLIGHT_SPEED: 8.0 * 100,    // 800 (Макс. швидкість підйому)
    MAX_MOVE_SPEED: 10.0 * 100,     // 1000 (Макс. горизонтальна швидкість)
    HORIZONTAL_ACCELERATION: 20.0 * 100, // 2000
    HORIZONTAL_DECELERATION: 30.0 * 100  // 3000 (Використовується як 'drag')
};

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1d212d',
    physics: {
        default: 'arcade',
        arcade: {
            // Встановлюємо гравітацію з нашого GDD
            gravity: { y: GDD_CONFIG.WORLD_GRAVITY },
            debug: true // Показує фізичні тіла та вектори (дуже корисно)
        }
    },
    
    // --- ОСТАТОЧНЕ ВИПРАВЛЕННЯ ---
    // Ми передаємо сам клас MainScene (визначений у MainScene.js)
    // у конфігурацію гри.
    scene: MainScene
};

const game = new Phaser.Game(config);
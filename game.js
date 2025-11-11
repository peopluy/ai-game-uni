// game.js

// --- Експортуємо GDD_CONFIG для використання в інших модулях ---
export const GDD_CONFIG = {
    MAX_MOVE_SPEED: 10 * 32,
    MAX_FALL_SPEED: 15 * 32,
    HORIZONTAL_DECELERATION: 1500,
    HORIZONTAL_ACCELERATION: 1000,
    FLIGHT_THRUST: 1200,
    WORLD_GRAVITY: 800,
    MAX_FLIGHT_SPEED: 8 * 32
};

// Додаємо ширину та висоту в GDD_CONFIG для легкого доступу в сценах
GDD_CONFIG.width = 1920; 
GDD_CONFIG.height = 1080; 

// Робимо GDD_CONFIG доступним глобально для всіх класів
// Цей рядок може бути тут, якщо ми хочемо мати доступ до GDD_CONFIG без імпорту в деяких місцях,
// але для чистоти краще завжди імпортувати. Для нашої структури можна залишити.
window.GDD_CONFIG = GDD_CONFIG;

// --- Імпортуємо всі сцени, які використовує гра ---
import { MainMenuScene } from './js/MainMenuScene.js';
import { Level1Scene } from './js/Level1Scene.js'; // Імпортуємо нову сцену
import { PauseScene } from './js/PauseScene.js';
import { GameOverScene } from './js/GameOverScene.js';

const config = {
    type: Phaser.AUTO,
    width: GDD_CONFIG.width, 
    height: GDD_CONFIG.height, 
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: true
        }
    },
    // Включаємо Level1Scene і прибираємо MainScene зі списку, оскільки вона більше не буде використовуватись для гри
    scene: [MainMenuScene, Level1Scene, PauseScene, GameOverScene] 
};

const game = new Phaser.Game(config);
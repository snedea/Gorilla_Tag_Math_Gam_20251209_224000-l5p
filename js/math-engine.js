/**
 * Math Engine Module
 * Generates and validates math problems for the game
 *
 * @module math-engine
 */

/**
 * Difficulty configurations
 * @type {Object.<string, DifficultyConfig>}
 */
const DIFFICULTY_CONFIG = {
    easy: {
        range: [1, 10],
        operations: ['+', '-'],
        timeLimit: 15,
        multiplier: 1
    },
    medium: {
        range: [1, 20],
        operations: ['+', '-', '*'],
        timeLimit: 12,
        multiplier: 2
    },
    hard: {
        range: [1, 50],
        operations: ['+', '-', '*', '/'],
        timeLimit: 10,
        multiplier: 3
    }
};

/**
 * Operator display symbols
 */
const OPERATOR_SYMBOLS = {
    '+': '+',
    '-': '−',  // Unicode minus sign
    '*': '×',
    '/': '÷'
};

/**
 * Generate a unique ID
 * @returns {string}
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Generate a random integer within a range (inclusive)
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Get difficulty configuration
 * @param {string} difficulty - 'easy' | 'medium' | 'hard'
 * @returns {DifficultyConfig}
 */
export function getDifficultyConfig(difficulty) {
    return DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.easy;
}

/**
 * Generate a math problem
 * @param {string} difficulty - 'easy' | 'medium' | 'hard'
 * @param {string[]} [allowedOperations] - Override allowed operations
 * @returns {Problem}
 */
export function generateProblem(difficulty, allowedOperations) {
    const config = getDifficultyConfig(difficulty);
    const [min, max] = config.range;

    // Use provided operations or default from config
    const operations = allowedOperations && allowedOperations.length > 0
        ? allowedOperations
        : config.operations;

    // Select random operation
    const operator = operations[randomInt(0, operations.length - 1)];

    // Generate operands based on operator
    let num1, num2, answer;

    switch (operator) {
        case '+':
            num1 = randomInt(min, max);
            num2 = randomInt(min, max);
            answer = num1 + num2;
            break;

        case '-':
            // Ensure positive result: num1 >= num2
            num1 = randomInt(min, max);
            num2 = randomInt(min, num1);
            answer = num1 - num2;
            break;

        case '*':
            // Keep multiplication manageable
            const maxMult = Math.min(max, 12); // Cap at 12 for multiplication
            num1 = randomInt(min, maxMult);
            num2 = randomInt(min, maxMult);
            answer = num1 * num2;
            break;

        case '/':
            // Generate division with whole number result
            // Start with the answer and a divisor, then calculate dividend
            num2 = randomInt(Math.max(1, min), Math.min(10, max)); // Divisor (1-10)
            answer = randomInt(min, Math.min(10, max)); // Quotient
            num1 = num2 * answer; // Dividend
            break;

        default:
            // Fallback to addition
            num1 = randomInt(min, max);
            num2 = randomInt(min, max);
            answer = num1 + num2;
    }

    // Build question string with display symbols
    const displayOp = OPERATOR_SYMBOLS[operator] || operator;
    const question = `${num1} ${displayOp} ${num2} = ?`;

    return {
        id: generateId(),
        question,
        answer,
        operands: [num1, num2],
        operator,
        difficulty
    };
}

/**
 * Check if an answer is correct
 * @param {Problem} problem - The problem to check
 * @param {number} userAnswer - The user's answer
 * @returns {boolean}
 */
export function checkAnswer(problem, userAnswer) {
    // Parse to handle string input
    const parsedAnswer = typeof userAnswer === 'string'
        ? parseInt(userAnswer, 10)
        : userAnswer;

    return parsedAnswer === problem.answer;
}

/**
 * Calculate score for a correct answer
 * @param {string} difficulty - The difficulty level
 * @param {number} streak - Current streak count
 * @param {number} timeRemaining - Seconds remaining on timer
 * @returns {number}
 */
export function calculateScore(difficulty, streak, timeRemaining) {
    const config = getDifficultyConfig(difficulty);

    // Base points: 10 × difficulty_multiplier
    const basePoints = 10 * config.multiplier;

    // Streak bonus: streak_count × 5
    const streakBonus = streak * 5;

    // Time bonus: seconds_remaining × 2
    const timeBonus = Math.max(0, timeRemaining) * 2;

    return basePoints + streakBonus + timeBonus;
}

/**
 * Map operation names to operator symbols
 * @param {string[]} operationNames - Array of operation names (add, subtract, multiply, divide)
 * @returns {string[]} - Array of operator symbols
 */
export function mapOperationsToSymbols(operationNames) {
    const mapping = {
        'add': '+',
        'subtract': '-',
        'multiply': '*',
        'divide': '/'
    };

    return operationNames
        .map(name => mapping[name])
        .filter(op => op !== undefined);
}

/**
 * @typedef {Object} Problem
 * @property {string} id - Unique identifier
 * @property {string} question - Display string (e.g., "7 + 5 = ?")
 * @property {number} answer - Correct answer
 * @property {number[]} operands - [num1, num2]
 * @property {string} operator - '+' | '-' | '*' | '/'
 * @property {string} difficulty - 'easy' | 'medium' | 'hard'
 */

/**
 * @typedef {Object} DifficultyConfig
 * @property {number[]} range - [min, max] for operands
 * @property {string[]} operations - Allowed operators
 * @property {number} timeLimit - Seconds per problem
 * @property {number} multiplier - Score multiplier
 */

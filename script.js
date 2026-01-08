// Игровая логика Крестики-нолики

class TicTacToe {
    constructor() {
        this.board = Array(9).fill(null);
        this.playerSymbol = '♡';
        this.computerSymbol = '✦';
        this.currentTurn = 'player';
        this.gameOver = false;
        this.winningCombinations = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], // Горизонтали
            [0, 3, 6], [1, 4, 7], [2, 5, 8], // Вертикали
            [0, 4, 8], [2, 4, 6]              // Диагонали
        ];

        this.initElements();
        this.bindEvents();
    }

    initElements() {
        this.cells = document.querySelectorAll('.cell');
        this.statusEl = document.getElementById('status');
        this.restartBtn = document.getElementById('restartBtn');
        this.winModal = document.getElementById('winModal');
        this.loseModal = document.getElementById('loseModal');
        this.drawModal = document.getElementById('drawModal');
        this.promoCodeEl = document.getElementById('promoCode');
        this.copyBtn = document.getElementById('copyBtn');
        this.winPlayAgain = document.getElementById('winPlayAgain');
        this.losePlayAgain = document.getElementById('losePlayAgain');
        this.drawPlayAgain = document.getElementById('drawPlayAgain');
    }

    bindEvents() {
        this.cells.forEach(cell => {
            cell.addEventListener('click', () => this.handleCellClick(cell));
        });

        this.restartBtn.addEventListener('click', () => this.resetGame());
        this.winPlayAgain.addEventListener('click', () => this.playAgain('win'));
        this.losePlayAgain.addEventListener('click', () => this.playAgain('lose'));
        this.drawPlayAgain.addEventListener('click', () => this.playAgain('draw'));
        this.copyBtn.addEventListener('click', () => this.copyPromoCode());
    }

    handleCellClick(cell) {
        const index = parseInt(cell.dataset.index);

        if (this.board[index] || this.gameOver || this.currentTurn !== 'player') {
            return;
        }

        this.makeMove(index, 'player');

        if (!this.gameOver) {
            this.currentTurn = 'computer';
            this.updateStatus('Компьютер думает... 🤔');
            
            // Задержка для компьютера
            setTimeout(() => {
                this.computerMove();
            }, 800);
        }
    }

    makeMove(index, player) {
        const symbol = player === 'player' ? this.playerSymbol : this.computerSymbol;
        this.board[index] = player;
        
        const cell = this.cells[index];
        cell.textContent = symbol;
        cell.classList.add('taken', player);

        const winner = this.checkWinner();
        if (winner) {
            this.handleGameEnd(winner);
        } else if (this.board.every(cell => cell !== null)) {
            this.handleGameEnd('draw');
        }
    }

    computerMove() {
        if (this.gameOver) return;

        const move = this.getBestMove();
        this.makeMove(move, 'computer');

        if (!this.gameOver) {
            this.currentTurn = 'player';
            this.updateStatus('Ваш ход, милая! 💫');
        }
    }

    getBestMove() {
        const available = this.board.map((val, idx) => val === null ? idx : null).filter(v => v !== null);
        
        // Компьютер поддаётся - в 70% случаев делает случайный ход
        if (Math.random() < 0.7) {
            // Случайный ход - не блокируем, не выигрываем
            return available[Math.floor(Math.random() * available.length)];
        }

        // В 30% случаев играет нормально:
        
        // Проверяем, может ли компьютер выиграть
        const winMove = this.findWinningMove('computer');
        if (winMove !== -1) return winMove;

        // Блокируем победу игрока
        const blockMove = this.findWinningMove('player');
        if (blockMove !== -1) return blockMove;

        // Занимаем центр
        if (this.board[4] === null) return 4;

        // Занимаем любую свободную клетку
        return available[Math.floor(Math.random() * available.length)];
    }

    findWinningMove(player) {
        for (const combo of this.winningCombinations) {
            const [a, b, c] = combo;
            const cells = [this.board[a], this.board[b], this.board[c]];
            const playerCount = cells.filter(c => c === player).length;
            const emptyCount = cells.filter(c => c === null).length;

            if (playerCount === 2 && emptyCount === 1) {
                if (this.board[a] === null) return a;
                if (this.board[b] === null) return b;
                if (this.board[c] === null) return c;
            }
        }
        return -1;
    }

    checkWinner() {
        for (const combo of this.winningCombinations) {
            const [a, b, c] = combo;
            if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
                this.highlightWinningCells(combo);
                return this.board[a];
            }
        }
        return null;
    }

    highlightWinningCells(combo) {
        combo.forEach(index => {
            this.cells[index].classList.add('winning');
        });
    }

    async handleGameEnd(result) {
        this.gameOver = true;

        if (result === 'player') {
            const promoCode = this.generatePromoCode();
            this.promoCodeEl.textContent = promoCode;
            
            await this.sendToTelegram(`Победа! Промокод выдан: ${promoCode}`);
            
            setTimeout(() => {
                this.showModal('win');
                this.createConfetti();
            }, 500);
            
            this.updateStatus('Поздравляем с победой! 🎉');
        } else if (result === 'computer') {
            await this.sendToTelegram('Проигрыш');
            
            setTimeout(() => {
                this.showModal('lose');
            }, 500);
            
            this.updateStatus('Компьютер победил 😔');
        } else {
            setTimeout(() => {
                this.showModal('draw');
            }, 500);
            
            this.updateStatus('Ничья! 🤝');
        }
    }

    generatePromoCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 5; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    async sendToTelegram(message) {
        try {
            const response = await fetch('/api/telegram', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message })
            });

            const data = await response.json();
            
            if (data.success) {
                console.log('Сообщение отправлено в Telegram:', message);
            } else {
                throw new Error(data.error || 'Ошибка отправки');
            }
        } catch (error) {
            console.error('Ошибка отправки в Telegram:', error);
        }
    }

    showModal(type) {
        if (type === 'win') {
            this.winModal.classList.add('active');
        } else if (type === 'lose') {
            this.loseModal.classList.add('active');
        } else {
            this.drawModal.classList.add('active');
        }
    }

    hideModals() {
        this.winModal.classList.remove('active');
        this.loseModal.classList.remove('active');
        this.drawModal.classList.remove('active');
    }

    playAgain(modalType) {
        this.hideModals();
        this.resetGame();
    }

    resetGame() {
        this.board = Array(9).fill(null);
        this.currentTurn = 'player';
        this.gameOver = false;

        this.cells.forEach(cell => {
            cell.textContent = '';
            cell.classList.remove('taken', 'player', 'computer', 'winning');
        });

        this.updateStatus('Ваш ход, милая! 💫');
        this.copyBtn.classList.remove('copied');
        this.copyBtn.innerHTML = '<span>📋</span> Скопировать';
    }

    updateStatus(message) {
        this.statusEl.textContent = message;
    }

    async copyPromoCode() {
        const code = this.promoCodeEl.textContent;
        
        try {
            await navigator.clipboard.writeText(code);
            this.copyBtn.classList.add('copied');
            this.copyBtn.innerHTML = '<span>✓</span> Скопировано!';
            
            setTimeout(() => {
                this.copyBtn.classList.remove('copied');
                this.copyBtn.innerHTML = '<span>📋</span> Скопировать';
            }, 2000);
        } catch (err) {
            console.error('Ошибка копирования:', err);
        }
    }

    createConfetti() {
        const colors = ['#e8b4bc', '#d4a5a5', '#c9b1d4', '#f5d5cb', '#9a7aa0'];
        
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + 'vw';
                confetti.style.top = '-10px';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
                confetti.style.width = Math.random() * 10 + 5 + 'px';
                confetti.style.height = Math.random() * 10 + 5 + 'px';
                
                document.body.appendChild(confetti);
                
                setTimeout(() => {
                    confetti.remove();
                }, 3000);
            }, i * 50);
        }
    }
}

// Инициализация игры при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new TicTacToe();
});

class TicTacToeAI {
    constructor() {
        this.board = Array(9).fill('');
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.gameMode = 'pvp'; // 'pvp' or 'ai'
        this.scores = { X: 0, O: 0, AI: 0 };
        this.moveHistory = [];
        this.stats = {
            gamesPlayed: 0,
            winStreak: 0,
            bestStreak: 0,
            lastWinner: null
        };
        this.achievements = {
            firstWin: false,
            streak3: false,
            streak5: false,
            streak10: false,
            aiBeater: false,
            perfectGame: false,
            comeback: false,
            quickWin: false
        };
        this.soundEnabled = true;
        
        this.winningCombinations = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
            [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
            [0, 4, 8], [2, 4, 6] // Diagonals
        ];
        
        this.initializeGame();
    }
    
    initializeGame() {
        this.cells = document.querySelectorAll('.cell');
        this.currentPlayerElement = document.getElementById('currentPlayer');
        this.gameStatusElement = document.getElementById('gameStatus');
        this.scoreXElement = document.getElementById('scoreX');
        this.scoreOElement = document.getElementById('scoreO');
        this.scoreAIElement = document.getElementById('scoreAI');
        this.aiScoreItem = document.getElementById('aiScoreItem');
        this.resetBtn = document.getElementById('resetBtn');
        this.clearScoreBtn = document.getElementById('clearScoreBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.aiThinking = document.getElementById('aiThinking');
        this.soundToggle = document.getElementById('soundToggle');
        this.gamesPlayedElement = document.getElementById('gamesPlayed');
        this.winStreakElement = document.getElementById('winStreak');
        this.bestStreakElement = document.getElementById('bestStreak');
        this.achievementList = document.getElementById('achievementList');
        
        this.addEventListeners();
        this.updateDisplay();
        this.loadScores();
        this.loadStats();
        this.loadAchievements();
        this.updateAchievements();
    }
    
    addEventListeners() {
        this.cells.forEach((cell, index) => {
            cell.addEventListener('click', () => this.handleCellClick(index));
        });
        
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.clearScoreBtn.addEventListener('click', () => this.clearScores());
        this.undoBtn.addEventListener('click', () => this.undoMove());
        this.soundToggle.addEventListener('click', () => this.toggleSound());
        
        // Game mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setGameMode(e.target.dataset.mode));
        });
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        this.soundToggle.textContent = this.soundEnabled ? '🔊' : '🔇';
        this.soundToggle.classList.toggle('muted', !this.soundEnabled);
        this.playSound('toggle');
    }
    
    playSound(type) {
        if (!this.soundEnabled) return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        switch (type) {
            case 'move':
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                oscillator.start();
                oscillator.stop(audioContext.currentTime + 0.1);
                break;
            case 'win':
                oscillator.frequency.setValueAtTime(523, audioContext.currentTime);
                oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.1);
                oscillator.frequency.setValueAtTime(784, audioContext.currentTime + 0.2);
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                oscillator.start();
                oscillator.stop(audioContext.currentTime + 0.3);
                break;
            case 'toggle':
                oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                oscillator.start();
                oscillator.stop(audioContext.currentTime + 0.2);
                break;
        }
    }
    
    setGameMode(mode) {
        this.gameMode = mode;
        
        // Update UI
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
        
        // Show/hide AI score
        this.aiScoreItem.style.display = mode === 'ai' ? 'flex' : 'none';
        
        this.resetGame();
    }
    
    handleCellClick(index) {
        if (!this.gameActive || this.board[index] !== '') {
            return;
        }
        
        // In AI mode, only allow human player (X) to click
        if (this.gameMode === 'ai' && this.currentPlayer === 'O') {
            return;
        }
        
        this.makeMove(index);
    }
    
    makeMove(index) {
        // Save move to history for undo
        this.moveHistory.push({
            index: index,
            player: this.currentPlayer,
            board: [...this.board]
        });
        
        this.board[index] = this.currentPlayer;
        this.updateCell(index);
        this.playSound('move');
        
        if (this.checkWinner()) {
            this.handleGameEnd('win');
        } else if (this.isBoardFull()) {
            this.handleGameEnd('draw');
        } else {
            this.switchPlayer();
            
            // If AI mode and it's AI's turn, make AI move
            if (this.gameMode === 'ai' && this.currentPlayer === 'O') {
                this.makeAIMove();
            }
        }
    }
    
    undoMove() {
        if (this.moveHistory.length === 0 || !this.gameActive) return;
        
        const lastMove = this.moveHistory.pop();
        this.board = lastMove.board;
        
        // Clear the cell
        const cell = this.cells[lastMove.index];
        cell.textContent = '';
        cell.className = 'cell';
        
        // Switch back to the previous player
        this.currentPlayer = lastMove.player;
        this.updateDisplay();
        
        // Hide undo button if no more moves to undo
        this.undoBtn.style.display = this.moveHistory.length > 0 ? 'block' : 'none';
        
        this.playSound('toggle');
    }
    
    makeAIMove() {
        this.showAIThinking();
        
        // Add delay to make AI feel more natural
        setTimeout(() => {
            const move = this.getAIMove();
            this.hideAIThinking();
            this.makeMove(move);
        }, 800);
    }
    
    getAIMove() {
        const emptyCells = this.board.map((cell, index) => cell === '' ? index : null)
                                   .filter(index => index !== null);
        
        if (emptyCells.length === 0) return -1;
        
        // Try to win, then block, then strategic move
        const winMove = this.findWinningMove('O');
        if (winMove !== -1) return winMove;
        
        const blockMove = this.findWinningMove('X');
        if (blockMove !== -1) return blockMove;
        
        return this.getStrategicMove(emptyCells);
    }
    
    findWinningMove(player) {
        for (let i = 0; i < 9; i++) {
            if (this.board[i] === '') {
                this.board[i] = player;
                if (this.checkWinner()) {
                    this.board[i] = '';
                    return i;
                }
                this.board[i] = '';
            }
        }
        return -1;
    }
    
    getStrategicMove(emptyCells) {
        const center = 4;
        const corners = [0, 2, 6, 8];
        const edges = [1, 3, 5, 7];
        
        // Prefer center
        if (emptyCells.includes(center)) return center;
        
        // Then corners
        const availableCorners = corners.filter(corner => emptyCells.includes(corner));
        if (availableCorners.length > 0) {
            return availableCorners[Math.floor(Math.random() * availableCorners.length)];
        }
        
        // Finally edges
        const availableEdges = edges.filter(edge => emptyCells.includes(edge));
        if (availableEdges.length > 0) {
            return availableEdges[Math.floor(Math.random() * availableEdges.length)];
        }
        
        return emptyCells[0];
    }
    
    showAIThinking() {
        this.aiThinking.style.display = 'flex';
    }
    
    hideAIThinking() {
        this.aiThinking.style.display = 'none';
    }
    
    updateCell(index) {
        const cell = this.cells[index];
        cell.textContent = this.currentPlayer;
        cell.classList.add(this.currentPlayer.toLowerCase());
        cell.classList.add('move-highlight');
        
        // Remove highlight class after animation
        setTimeout(() => {
            cell.classList.remove('move-highlight');
        }, 600);
        
        // Show undo button
        this.undoBtn.style.display = 'block';
        
        // Create particle effect
        this.createParticleEffect(cell);
    }
    
    createParticleEffect(element) {
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        for (let i = 0; i < 6; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            particle.style.width = '4px';
            particle.style.height = '4px';
            particle.style.background = this.currentPlayer === 'X' ? '#ff6b6b' : '#4ecdc4';
            particle.style.borderRadius = '50%';
            
            document.body.appendChild(particle);
            
            const angle = (i / 6) * Math.PI * 2;
            const distance = 30 + Math.random() * 20;
            const endX = centerX + Math.cos(angle) * distance;
            const endY = centerY + Math.sin(angle) * distance;
            
            particle.animate([
                { 
                    transform: 'translate(0, 0) scale(1)',
                    opacity: 1
                },
                { 
                    transform: `translate(${endX - centerX}px, ${endY - centerY}px) scale(0)`,
                    opacity: 0
                }
            ], {
                duration: 800,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
            }).onfinish = () => particle.remove();
        }
    }
    
    checkWinner() {
        return this.winningCombinations.some(combination => {
            const [a, b, c] = combination;
            if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
                this.highlightWinningCells(combination);
                return true;
            }
            return false;
        });
    }
    
    highlightWinningCells(combination) {
        combination.forEach(index => {
            this.cells[index].classList.add('winning');
        });
    }
    
    isBoardFull() {
        return this.board.every(cell => cell !== '');
    }
    
    handleGameEnd(result) {
        this.gameActive = false;
        this.hideAIThinking();
        this.undoBtn.style.display = 'none';
        
        this.stats.gamesPlayed++;
        
        if (result === 'win') {
            this.playSound('win');
            
            if (this.gameMode === 'ai' && this.currentPlayer === 'O') {
                this.scores.AI++;
                this.gameStatusElement.textContent = `🤖 AI Wins!`;
                this.stats.winStreak = 0;
            } else {
                this.scores[this.currentPlayer]++;
                this.gameStatusElement.textContent = `🎉 Player ${this.currentPlayer} Wins!`;
                
                // Update win streak
                if (this.stats.lastWinner === this.currentPlayer) {
                    this.stats.winStreak++;
                } else {
                    this.stats.winStreak = 1;
                }
                this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.winStreak);
                this.stats.lastWinner = this.currentPlayer;
                
                // Check achievements
                this.checkAchievements();
            }
            this.gameStatusElement.classList.add('winner');
            this.createConfetti();
        } else {
            this.gameStatusElement.textContent = "🤝 It's a Draw!";
            this.stats.winStreak = 0;
        }
        
        this.updateScores();
        this.updateStats();
        this.saveScores();
        this.saveStats();
        this.saveAchievements();
    }
    
    checkAchievements() {
        const currentPlayer = this.currentPlayer;
        
        // First win
        if (!this.achievements.firstWin && currentPlayer === 'X') {
            this.achievements.firstWin = true;
            this.showAchievement('First Victory! 🏆');
        }
        
        // Win streaks
        if (this.stats.winStreak === 3 && !this.achievements.streak3) {
            this.achievements.streak3 = true;
            this.showAchievement('3 Win Streak! 🔥');
        }
        
        if (this.stats.winStreak === 5 && !this.achievements.streak5) {
            this.achievements.streak5 = true;
            this.showAchievement('5 Win Streak! ⚡');
        }
        
        if (this.stats.winStreak === 10 && !this.achievements.streak10) {
            this.achievements.streak10 = true;
            this.showAchievement('10 Win Streak! 👑');
        }
        
        // Beat AI
        if (this.gameMode === 'ai' && currentPlayer === 'X' && !this.achievements.aiBeater) {
            this.achievements.aiBeater = true;
            this.showAchievement('AI Beater! 🤖');
        }
        
        // Perfect game (win in 3 moves)
        if (this.moveHistory.length <= 3 && !this.achievements.perfectGame) {
            this.achievements.perfectGame = true;
            this.showAchievement('Perfect Game! ✨');
        }
        
        this.updateAchievements();
    }
    
    showAchievement(text) {
        const achievement = document.createElement('div');
        achievement.className = 'achievement';
        achievement.textContent = text;
        achievement.style.position = 'fixed';
        achievement.style.top = '50%';
        achievement.style.left = '50%';
        achievement.style.transform = 'translate(-50%, -50%)';
        achievement.style.zIndex = '2000';
        achievement.style.fontSize = '1.2rem';
        achievement.style.padding = '15px 25px';
        achievement.style.animation = 'achievementPop 2s ease-out forwards';
        
        document.body.appendChild(achievement);
        
        setTimeout(() => {
            achievement.remove();
        }, 2000);
    }
    
    updateAchievements() {
        this.achievementList.innerHTML = '';
        
        const achievementData = [
            { key: 'firstWin', text: '🏆', title: 'First Victory' },
            { key: 'streak3', text: '🔥', title: '3 Streak' },
            { key: 'streak5', text: '⚡', title: '5 Streak' },
            { key: 'streak10', text: '👑', title: '10 Streak' },
            { key: 'aiBeater', text: '🤖', title: 'AI Beater' },
            { key: 'perfectGame', text: '✨', title: 'Perfect' }
        ];
        
        achievementData.forEach(achievement => {
            const div = document.createElement('div');
            div.className = `achievement ${this.achievements[achievement.key] ? '' : 'locked'}`;
            div.textContent = this.achievements[achievement.key] ? achievement.text : '🔒';
            div.title = achievement.title;
            this.achievementList.appendChild(div);
        });
    }
    
    createConfetti() {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'];
        
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.style.position = 'absolute';
                confetti.style.width = '10px';
                confetti.style.height = '10px';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.top = '-10px';
                confetti.style.borderRadius = '50%';
                confetti.style.pointerEvents = 'none';
                confetti.style.zIndex = '1000';
                
                document.body.appendChild(confetti);
                
                const animation = confetti.animate([
                    { transform: 'translateY(0px) rotate(0deg)', opacity: 1 },
                    { transform: `translateY(${window.innerHeight + 100}px) rotate(720deg)`, opacity: 0 }
                ], {
                    duration: 3000,
                    easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                });
                
                animation.onfinish = () => confetti.remove();
            }, i * 50);
        }
    }
    
    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        this.updateDisplay();
    }
    
    updateDisplay() {
        this.currentPlayerElement.textContent = this.currentPlayer;
        this.currentPlayerElement.style.color = this.currentPlayer === 'X' ? '#ff6b6b' : '#4ecdc4';
    }
    
    updateScores() {
        this.scoreXElement.textContent = this.scores.X;
        this.scoreOElement.textContent = this.scores.O;
        this.scoreAIElement.textContent = this.scores.AI;
    }
    
    updateStats() {
        this.gamesPlayedElement.textContent = this.stats.gamesPlayed;
        this.winStreakElement.textContent = this.stats.winStreak;
        this.bestStreakElement.textContent = this.stats.bestStreak;
    }
    
    resetGame() {
        this.board = Array(9).fill('');
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.moveHistory = [];
        
        this.cells.forEach(cell => {
            cell.textContent = '';
            cell.className = 'cell';
            cell.style.transform = '';
        });
        
        this.gameStatusElement.textContent = '';
        this.gameStatusElement.classList.remove('winner');
        this.hideAIThinking();
        this.undoBtn.style.display = 'none';
        this.updateDisplay();
    }
    
    clearScores() {
        this.scores = { X: 0, O: 0, AI: 0 };
        this.stats = {
            gamesPlayed: 0,
            winStreak: 0,
            bestStreak: 0,
            lastWinner: null
        };
        this.updateScores();
        this.updateStats();
        this.saveScores();
        this.saveStats();
    }
    
    saveScores() {
        localStorage.setItem('ticTacToeAIScores', JSON.stringify(this.scores));
    }
    
    loadScores() {
        const savedScores = localStorage.getItem('ticTacToeAIScores');
        if (savedScores) {
            this.scores = JSON.parse(savedScores);
            this.updateScores();
        }
    }
    
    saveStats() {
        localStorage.setItem('ticTacToeStats', JSON.stringify(this.stats));
    }
    
    loadStats() {
        const savedStats = localStorage.getItem('ticTacToeStats');
        if (savedStats) {
            this.stats = JSON.parse(savedStats);
            this.updateStats();
        }
    }
    
    saveAchievements() {
        localStorage.setItem('ticTacToeAchievements', JSON.stringify(this.achievements));
    }
    
    loadAchievements() {
        const savedAchievements = localStorage.getItem('ticTacToeAchievements');
        if (savedAchievements) {
            this.achievements = JSON.parse(savedAchievements);
        }
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new TicTacToeAI();
});

// Add some extra visual effects
document.addEventListener('mousemove', (e) => {
    const glassCard = document.querySelector('.glass-card');
    const rect = glassCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = (y - centerY) / 10;
    const rotateY = (centerX - x) / 10;
    
    glassCard.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
});

document.addEventListener('mouseleave', () => {
    const glassCard = document.querySelector('.glass-card');
    glassCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
});
const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const cellSize = 40;
const revealed = new Set();
const flagged = new Set(); // NEW: Track flagged cells

let gameOver = false;
let gameWon = false;

function draw3DSquare(x, y, size) {
    c.fillStyle = '#bbb';
    c.fillRect(x, y, size, size);
    c.fillStyle = '#888';
    c.fillRect(x + size - 5, y + 5, 5, size - 5);
    c.fillRect(x + 5, y + size - 5, size - 5, 5);
    c.fillStyle = '#eee';
    c.fillRect(x, y, size - 5, 5);
    c.fillRect(x, y, 5, size - 5);
}

function drawFlatGraySquare(x, y, size) {
    c.fillStyle = '#bbb';
    c.fillRect(x, y, size, size);
}

const bombImage = new Image();
bombImage.src = 'Image/bomb.png'; 

// Fixed typo in function name
function generateBombs(cols, rows) {
    const bombs_num = Math.round(cols * rows * 0.15);
    let bomb = [];
    const bombPositions = new Set();

    while (bomb.length < bombs_num) {
        let randomCol = Math.floor(Math.random() * cols);
        let randomRow = Math.floor(Math.random() * rows);
        const key = `${randomCol}_${randomRow}`;

        if (!bombPositions.has(key)) {
            bombPositions.add(key);
            bomb.push({ x: randomCol, y: randomRow });
        }
    }
    return bomb;
}

function Field(width, height) {
    this.width = width;
    this.height = height;
    
    this.cols = Math.floor(this.width / cellSize);
    this.rows = Math.floor(this.height / cellSize);

    this.bombs = generateBombs(this.cols, this.rows);
    this.totalCells = this.cols * this.rows;

    this.countAdjacentBombs = function(col, row) {
        let count = 0;
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) continue;
                const nx = col + dx;
                const ny = row + dy;
                if (nx >= 0 && nx < this.cols && ny >= 0 && ny < this.rows) {
                    if (this.bombs.some(bomb => bomb.x === nx && bomb.y === ny)) {
                        count++;
                    }
                }
            }
        }
        return count;
    }

    this.draw = function () {
        c.clearRect(0, 0, this.width, this.height);

        const colorMap = {
            1: 'blue', 2: 'green', 3: 'red', 4: 'purple',
            5: 'maroon', 6: 'turquoise', 7: 'black', 8: 'gray'
        };

        for (let col = 0; col < this.cols; col++) {
            for (let row = 0; row < this.rows; row++) {
                const x = col * cellSize;
                const y = row * cellSize;
                const key = `${col}_${row}`;

                if (revealed.has(key)) {
                    drawFlatGraySquare(x, y, cellSize);
                    
                    const hasBomb = this.bombs.some(bomb => bomb.x === col && bomb.y === row);
                    
                    if (hasBomb) {
                        if (bombImage.complete) {
                            c.drawImage(bombImage, x, y, cellSize, cellSize);
                        }
                    } else {
                        const count = this.countAdjacentBombs(col, row);
                        if (count > 0) {
                            c.fillStyle = colorMap[count] || 'black';
                            c.font = `bold ${cellSize * 0.6}px Arial`;
                            c.textAlign = 'center';
                            c.textBaseline = 'middle';
                            c.fillText(count, x + cellSize / 2, y + cellSize / 2);
                        }
                    }
                } else {
                    draw3DSquare(x, y, cellSize);
                    
                    // NEW: Draw a flag if the cell is flagged
                    if (flagged.has(key)) {
                        c.fillStyle = 'red';
                        c.font = `bold ${cellSize * 0.6}px Arial`;
                        c.textAlign = 'center';
                        c.textBaseline = 'middle';
                        c.fillText('🚩', x + cellSize / 2, y + cellSize / 2);
                    }
                }

                c.strokeStyle = '#999';
                c.strokeRect(x, y, cellSize, cellSize);
            }
        }

        // Draw Game Over or Win Text
        if (gameOver || gameWon) {
            c.fillStyle = 'rgba(0, 0, 0, 0.7)';
            c.fillRect(0, 0, this.width, this.height);
            c.fillStyle = gameWon ? 'lightgreen' : 'red';
            c.font = 'bold 60px Arial';
            c.textAlign = 'center';
            c.fillText(gameWon ? 'YOU WIN!' : 'GAME OVER', this.width / 2, this.height / 2);
        }
    }

    // NEW: Recursive Flood Fill for empty cells
    this.revealCell = function(col, row) {
        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return;
        
        const key = `${col}_${row}`;
        if (revealed.has(key) || flagged.has(key)) return;

        revealed.add(key);

        const hasBomb = this.bombs.some(bomb => bomb.x === col && bomb.y === row);
        
        if (hasBomb) {
            gameOver = true;
            // Reveal all bombs on game over
            this.bombs.forEach(b => revealed.add(`${b.x}_${b.y}`));
            return;
        }

        // Check for Win condition
        if (revealed.size === this.totalCells - this.bombs.length) {
            gameWon = true;
        }

        const count = this.countAdjacentBombs(col, row);
        
        // If it's a zero, reveal neighbors recursively
        if (count === 0) {
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    if (dx !== 0 || dy !== 0) {
                        this.revealCell(col + dx, row + dy);
                    }
                }
            }
        }
    }
}

let field = new Field(canvas.width , canvas.height);

// Make sure the board draws initially after the image loads
bombImage.onload = () => {
    field.draw();
};

// Handle Left Click (Reveal)
canvas.addEventListener('click', (e) => {
    if (gameOver || gameWon) return; // Stop interaction if game is done

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);

    field.revealCell(col, row);
    field.draw(); // Redraw only on click instead of animating
});

// NEW: Handle Right Click (Flag)
canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault(); // Prevent standard browser menu
    if (gameOver || gameWon) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);
    const key = `${col}_${row}`;

    if (!revealed.has(key)) {
        if (flagged.has(key)) {
            flagged.delete(key);
        } else {
            flagged.add(key);
        }
        field.draw(); // Redraw to show/hide flag
    }
});

const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const cellSize = 40;
const revealed = new Set();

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

// Function to draw a simple gray flat square (revealed)
function drawFlatGraySquare(x, y, size) {
    c.fillStyle = '#bbb';
    c.fillRect(x, y, size, size);
}

const bombImage = new Image();
bombImage.src = 'Image/bomb.png';  // Make sure this file exists in your project folder or provide full path

function behind_feild(cols, rows) {
    const bombs_num = Math.round(cols * rows * 0.15);
    let bomb = [];

    let randomCol;
    let randomRow;

    // To avoid duplicates, use a Set for keys
    const bombPositions = new Set();

    while (bomb.length < bombs_num) {
        randomCol = Math.floor(Math.random() * cols);
        randomRow = Math.floor(Math.random() * rows);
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
    
    const cols = Math.floor(this.width / cellSize);
    const rows = Math.floor(this.height / cellSize);

    // Generate bombs once
    const bombs = behind_feild(cols, rows);

    this.draw = function () {
        c.clearRect(0, 0, this.width, this.height);

        function countAdjacentBombs(col, row) {
            let count = 0;
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    const nx = col + dx;
                    const ny = row + dy;
                    if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
                        if (bombs.some(bomb => bomb.x === nx && bomb.y === ny)) {
                            count++;
                        }
                    }
                }
            }
            return count;
        }

        const colorMap = {
            1: 'blue',
            2: 'green',
            3: 'red',
            4: 'purple',
            5: 'maroon',
            6: 'turquoise',
            7: 'black',
            8: 'gray'
        };

        for (let col = 0; col < cols; col++) {
            for (let row = 0; row < rows; row++) {
                const x = col * cellSize;
                const y = row * cellSize;
                const key = `${col}_${row}`;

                if (revealed.has(key)) {
                    // Revealed cells: flat gray background
                    drawFlatGraySquare(x, y, cellSize);

                    // Show bomb or number
                    const hasBomb = bombs.some(bomb => bomb.x === col && bomb.y === row);
                    if (hasBomb) {
                        if (bombImage.complete) {
                            c.drawImage(bombImage, x, y, cellSize, cellSize);
                        } else {
                            bombImage.onload = () => {
                                c.drawImage(bombImage, x, y, cellSize, cellSize);
                            };
                        }
                    } else {
                        const count = countAdjacentBombs(col, row);
                        if (count > 0) {
                            c.fillStyle = colorMap[count] || 'black';
                            c.font = `${cellSize * 0.6}px Arial`;
                            c.textAlign = 'center';
                            c.textBaseline = 'middle';
                            c.fillText(count, x + cellSize / 2, y + cellSize / 2);
                        }
                    }
                } else {
                    // Unrevealed cells: draw 3D square
                    draw3DSquare(x, y, cellSize);
                }

                c.strokeStyle = '#999';
                c.strokeRect(x, y, cellSize, cellSize);
            }
        }
    }

}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);

    const key = `${col}_${row}`;
    revealed.add(key);
});

let field = new Field(canvas.width , canvas.height);

function animate() {
    requestAnimationFrame(animate);
    field.draw();
}

animate();
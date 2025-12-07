// Game state
let gameState = {
  grid: Array(36).fill(0),
  solution: Array(36).fill(0),
  fixed: Array(36).fill(false),
  notes: Array(36).fill(null).map(() => new Set()),
  selectedCell: null,
  isNotesMode: false,
  difficulty: 'easy',
  timer: 0,
  timerInterval: null,
  gameComplete: false,
  isDarkMode: true,
  currentTheme: 'blue'
};

// Initialize the game
function init() {
  createGrid();
  setupEventListeners();
  generateNewGame();
}

// Create the sudoku grid
function createGrid() {
  const gridElement = document.getElementById('sudokuGrid');
  gridElement.innerHTML = '';

  for (let i = 0; i < 36; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.addEventListener('click', () => selectCell(i));
    gridElement.appendChild(cell);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Difficulty buttons
  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const difficulty = btn.dataset.difficulty;
      setDifficulty(difficulty);
    });
  });

  // Action buttons
  document.getElementById('newGame').addEventListener('click', generateNewGame);
  document.getElementById('hintBtn').addEventListener('click', giveHint);
  document.getElementById('clearCell').addEventListener('click', clearSelectedCell);
  document.getElementById('notesToggle').addEventListener('click', toggleNotesMode);

  // Theme controls
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      setColorTheme(theme);
    });
  });

  // Number pad buttons
  document.querySelectorAll('.number-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const number = parseInt(btn.dataset.number);
      if (gameState.selectedCell !== null) {
        inputNumber(number);
      }
    });
  });

  // Keyboard input
  document.addEventListener('keydown', handleKeyPress);

  // Load saved preferences
  loadThemePreferences();
}

// Toggle notes mode
function toggleNotesMode() {
  gameState.isNotesMode = !gameState.isNotesMode;
  const notesBtn = document.getElementById('notesToggle');
  notesBtn.classList.toggle('active', gameState.isNotesMode);
}

// Toggle between light and dark mode
function toggleTheme() {
  gameState.isDarkMode = !gameState.isDarkMode;
  document.body.classList.toggle('light-mode', !gameState.isDarkMode);

  // Save preference
  localStorage.setItem('sudoku-dark-mode', gameState.isDarkMode);
}

// Set color theme
function setColorTheme(theme) {
  // Remove all theme classes
  document.body.classList.remove('theme-blue', 'theme-green', 'theme-orange', 'theme-pink', 'theme-cyan');

  // Add new theme class (blue is default, no class needed)
  if (theme !== 'blue') {
    document.body.classList.add(`theme-${theme}`);
  }

  gameState.currentTheme = theme;

  // Update active state on color buttons
  document.querySelectorAll('.color-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });

  // Save preference
  localStorage.setItem('sudoku-color-theme', theme);
}

// Load theme preferences from localStorage
function loadThemePreferences() {
  // Load dark mode preference
  const savedDarkMode = localStorage.getItem('sudoku-dark-mode');
  if (savedDarkMode !== null) {
    gameState.isDarkMode = savedDarkMode === 'true';
    document.body.classList.toggle('light-mode', !gameState.isDarkMode);
  }

  // Load color theme preference
  const savedTheme = localStorage.getItem('sudoku-color-theme');
  if (savedTheme) {
    setColorTheme(savedTheme);
  } else {
    // Set default active state
    document.querySelector('.color-btn[data-theme="blue"]')?.classList.add('active');
  }
}

// Set difficulty level
function setDifficulty(difficulty) {
  gameState.difficulty = difficulty;

  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
  });

  generateNewGame();
}

// Handle keyboard input
function handleKeyPress(e) {
  if (gameState.selectedCell === null) return;

  const key = e.key;
  if (key >= '1' && key <= '6') {
    inputNumber(parseInt(key));
  } else if (key === 'Backspace' || key === 'Delete') {
    clearSelectedCell();
  } else if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
    e.preventDefault();
    navigateGrid(key);
  }
}

// Navigate grid with arrow keys
function navigateGrid(key) {
  const current = gameState.selectedCell;
  const row = Math.floor(current / 6);
  const col = current % 6;

  let newIndex = current;
  if (key === 'ArrowUp' && row > 0) newIndex = current - 6;
  else if (key === 'ArrowDown' && row < 5) newIndex = current + 6;
  else if (key === 'ArrowLeft' && col > 0) newIndex = current - 1;
  else if (key === 'ArrowRight' && col < 5) newIndex = current + 1;

  selectCell(newIndex);
}

// Set input mode (regular or notes)
function setMode(isNotes) {
  gameState.isNotesMode = isNotes;

  document.getElementById('regularMode').classList.toggle('active', !isNotes);
  document.getElementById('notesMode').classList.toggle('active', isNotes);
}

// Select a cell
function selectCell(index) {
  gameState.selectedCell = index;

  // Update visual selection
  document.querySelectorAll('.cell').forEach((cell, i) => {
    cell.classList.toggle('selected', i === index);
  });
}

// Input a number into the selected cell
function inputNumber(number) {
  const index = gameState.selectedCell;

  if (gameState.fixed[index]) return;
  if (gameState.gameComplete) return;

  if (gameState.isNotesMode) {
    // Toggle note
    if (gameState.notes[index].has(number)) {
      gameState.notes[index].delete(number);
    } else {
      gameState.notes[index].add(number);
    }
  } else {
    // Set regular number
    gameState.grid[index] = number;
    gameState.notes[index].clear(); // Clear notes when entering a number
  }

  updateCell(index);
  clearMessage();

  // Auto-check if grid is complete
  checkIfComplete();
}

// Clear the selected cell
function clearSelectedCell() {
  if (gameState.selectedCell === null) return;

  const index = gameState.selectedCell;
  if (gameState.fixed[index]) return;

  gameState.grid[index] = 0;
  gameState.notes[index].clear();
  updateCell(index);
  clearMessage();
}

// Update a single cell's display
function updateCell(index) {
  const cell = document.querySelector(`.cell[data-index="${index}"]`);
  const value = gameState.grid[index];

  if (value !== 0) {
    // Display regular number
    cell.textContent = value;
    cell.classList.remove('notes-mode');
  } else if (gameState.notes[index].size > 0) {
    // Display notes
    cell.classList.add('notes-mode');
    cell.innerHTML = '<div class="notes-grid"></div>';
    const notesGrid = cell.querySelector('.notes-grid');

    for (let i = 1; i <= 6; i++) {
      const noteDiv = document.createElement('div');
      noteDiv.className = 'note-number';
      if (gameState.notes[index].has(i)) {
        noteDiv.textContent = i;
        noteDiv.classList.add('active');
      }
      notesGrid.appendChild(noteDiv);
    }
  } else {
    // Empty cell
    cell.textContent = '';
    cell.classList.remove('notes-mode');
  }
}

// Update the entire grid display
function updateGrid() {
  document.querySelectorAll('.cell').forEach((cell, index) => {
    const value = gameState.grid[index];

    cell.classList.toggle('fixed', gameState.fixed[index]);
    cell.classList.remove('error');

    if (value !== 0) {
      cell.textContent = value;
      cell.classList.remove('notes-mode');
    } else if (gameState.notes[index].size > 0) {
      cell.classList.add('notes-mode');
      cell.innerHTML = '<div class="notes-grid"></div>';
      const notesGrid = cell.querySelector('.notes-grid');

      for (let i = 1; i <= 6; i++) {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'note-number';
        if (gameState.notes[index].has(i)) {
          noteDiv.textContent = i;
          noteDiv.classList.add('active');
        }
        notesGrid.appendChild(noteDiv);
      }
    } else {
      cell.textContent = '';
      cell.classList.remove('notes-mode');
    }
  });
}

// Generate a new game with unique solution
function generateNewGame() {
  // Generate a complete valid solution
  gameState.solution = generateCompleteSolution();

  // Create puzzle by removing numbers while ensuring unique solution
  const puzzle = createPuzzleWithUniqueSolution([...gameState.solution]);

  gameState.grid = puzzle;
  gameState.fixed = Array(36).fill(false);
  gameState.notes = Array(36).fill(null).map(() => new Set());

  // Mark fixed cells
  for (let i = 0; i < 36; i++) {
    gameState.fixed[i] = gameState.grid[i] !== 0;
  }

  gameState.selectedCell = null;
  gameState.gameComplete = false;
  updateGrid();
  clearMessage();
  startTimer();
  showMessage(`New ${gameState.difficulty} game started! Good luck!`, 'info');
  setTimeout(clearMessage, 3000);
}

// Create puzzle with unique solution based on difficulty
function createPuzzleWithUniqueSolution(solution) {
  const puzzle = [...solution];

  // Difficulty settings: number of cells to remove
  const difficultySettings = {
    easy: { min: 12, max: 16 },    // Remove 12-16 cells (keep 20-24)
    normal: { min: 17, max: 21 },  // Remove 17-21 cells (keep 15-19)
    hard: { min: 22, max: 26 }     // Remove 22-26 cells (keep 10-14)
  };

  const settings = difficultySettings[gameState.difficulty];
  const targetRemove = settings.min + Math.floor(Math.random() * (settings.max - settings.min + 1));

  // Create list of all cell indices
  const indices = Array.from({ length: 36 }, (_, i) => i);

  // Shuffle indices
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  let removed = 0;

  // Try to remove cells one by one
  for (const index of indices) {
    if (removed >= targetRemove) break;

    const backup = puzzle[index];
    puzzle[index] = 0;

    // Check if puzzle still has unique solution
    if (hasUniqueSolution([...puzzle], solution)) {
      removed++;
    } else {
      // Restore the cell if it doesn't have unique solution
      puzzle[index] = backup;
    }
  }

  return puzzle;
}

// Check if puzzle has a unique solution
function hasUniqueSolution(puzzle, expectedSolution) {
  let solutionCount = 0;

  function isValid(grid, row, col, num) {
    // Check row
    for (let c = 0; c < 6; c++) {
      if (grid[row * 6 + c] === num) return false;
    }

    // Check column
    for (let r = 0; r < 6; r++) {
      if (grid[r * 6 + col] === num) return false;
    }

    // Check 3x2 box
    const boxRow = Math.floor(row / 2) * 2;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = boxRow; r < boxRow + 2; r++) {
      for (let c = boxCol; c < boxCol + 3; c++) {
        if (grid[r * 6 + c] === num) return false;
      }
    }

    return true;
  }

  function solve(grid) {
    if (solutionCount > 1) return; // Early exit if multiple solutions found

    for (let i = 0; i < 36; i++) {
      if (grid[i] === 0) {
        const row = Math.floor(i / 6);
        const col = i % 6;

        for (let num = 1; num <= 6; num++) {
          if (isValid(grid, row, col, num)) {
            grid[i] = num;
            solve(grid);
            grid[i] = 0;
          }
        }
        return;
      }
    }

    // Found a complete solution
    solutionCount++;
  }

  solve([...puzzle]);
  return solutionCount === 1;
}

// Generate a complete valid sudoku solution
function generateCompleteSolution() {
  const grid = Array(36).fill(0);

  function isValid(grid, row, col, num) {
    // Check row
    for (let c = 0; c < 6; c++) {
      if (grid[row * 6 + c] === num) return false;
    }

    // Check column
    for (let r = 0; r < 6; r++) {
      if (grid[r * 6 + col] === num) return false;
    }

    // Check 3x2 box (3 columns wide, 2 rows tall)
    const boxRow = Math.floor(row / 2) * 2;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = boxRow; r < boxRow + 2; r++) {
      for (let c = boxCol; c < boxCol + 3; c++) {
        if (grid[r * 6 + c] === num) return false;
      }
    }

    return true;
  }

  function solve(grid) {
    for (let i = 0; i < 36; i++) {
      if (grid[i] === 0) {
        const row = Math.floor(i / 6);
        const col = i % 6;

        // Try numbers in random order
        const numbers = [1, 2, 3, 4, 5, 6];
        for (let j = numbers.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [numbers[j], numbers[k]] = [numbers[k], numbers[j]];
        }

        for (const num of numbers) {
          if (isValid(grid, row, col, num)) {
            grid[i] = num;
            if (solve(grid)) return true;
            grid[i] = 0;
          }
        }

        return false;
      }
    }
    return true;
  }

  solve(grid);
  return grid;
}

// Check if the current solution is correct
function checkSolution() {
  let hasErrors = false;
  let isComplete = true;

  // Check if all cells are filled
  for (let i = 0; i < 36; i++) {
    if (gameState.grid[i] === 0) {
      isComplete = false;
      break;
    }
  }

  if (!isComplete) {
    showMessage('Puzzle is not complete yet!', 'info');
    return;
  }

  // Check if solution matches
  document.querySelectorAll('.cell').forEach((cell, index) => {
    if (gameState.grid[index] !== gameState.solution[index]) {
      cell.classList.add('error');
      hasErrors = true;
    }
  });

  if (hasErrors) {
    showMessage('There are some errors. Keep trying!', 'error');
    setTimeout(() => {
      document.querySelectorAll('.cell').forEach(cell => {
        cell.classList.remove('error');
      });
    }, 2000);
  } else {
    showMessage('🎉 Congratulations! You solved it!', 'success');
  }
}

// Show a message
function showMessage(text, type) {
  const messageEl = document.getElementById('message');
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
}

// Clear the message
function clearMessage() {
  const messageEl = document.getElementById('message');
  messageEl.textContent = '';
  messageEl.className = 'message';
}

// Check if grid is complete and auto-validate
function checkIfComplete() {
  // Check if all cells are filled
  for (let i = 0; i < 36; i++) {
    if (gameState.grid[i] === 0) {
      return; // Not complete yet
    }
  }

  // Grid is complete, check solution
  let hasErrors = false;
  document.querySelectorAll('.cell').forEach((cell, index) => {
    if (gameState.grid[index] !== gameState.solution[index]) {
      cell.classList.add('error');
      hasErrors = true;
    }
  });

  if (hasErrors) {
    showMessage('❌ There are some errors. Keep trying!', 'error');
    setTimeout(() => {
      document.querySelectorAll('.cell').forEach(cell => {
        cell.classList.remove('error');
      });
      clearMessage();
    }, 3000);
  } else {
    gameState.gameComplete = true;
    stopTimer();
    const minutes = Math.floor(gameState.timer / 60);
    const seconds = gameState.timer % 60;
    showMessage(`🎉 Congratulations! You solved it in ${minutes}:${seconds.toString().padStart(2, '0')}!`, 'success');
  }
}

// Give a hint to the player
function giveHint() {
  if (gameState.gameComplete) {
    showMessage('Game already completed!', 'info');
    return;
  }

  // Find all empty cells
  const emptyCells = [];
  for (let i = 0; i < 36; i++) {
    if (gameState.grid[i] === 0 && !gameState.fixed[i]) {
      emptyCells.push(i);
    }
  }

  if (emptyCells.length === 0) {
    showMessage('No empty cells to hint!', 'info');
    return;
  }

  // Pick a random empty cell
  const randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  const cell = document.querySelector(`.cell[data-index="${randomIndex}"]`);

  // Remove any previous hints
  document.querySelectorAll('.cell').forEach(c => c.classList.remove('hint'));

  // Highlight the cell
  cell.classList.add('hint');
  selectCell(randomIndex);

  const row = Math.floor(randomIndex / 6);
  const col = randomIndex % 6;
  showMessage(`💡 Try looking at row ${row + 1}, column ${col + 1}. The answer is ${gameState.solution[randomIndex]}!`, 'info');

  // Remove hint highlight after 3 seconds
  setTimeout(() => {
    cell.classList.remove('hint');
  }, 3000);
}

// Timer functions
function startTimer() {
  gameState.timer = 0;
  gameState.gameComplete = false;
  updateTimerDisplay();

  if (gameState.timerInterval) {
    clearInterval(gameState.timerInterval);
  }

  gameState.timerInterval = setInterval(() => {
    if (!gameState.gameComplete) {
      gameState.timer++;
      updateTimerDisplay();
    }
  }, 1000);
}

function stopTimer() {
  if (gameState.timerInterval) {
    clearInterval(gameState.timerInterval);
    gameState.timerInterval = null;
  }
}

function updateTimerDisplay() {
  const minutes = Math.floor(gameState.timer / 60);
  const seconds = gameState.timer % 60;
  document.getElementById('timer').textContent =
    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Start the game when page loads
document.addEventListener('DOMContentLoaded', init);

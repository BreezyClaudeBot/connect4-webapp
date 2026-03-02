const ROWS = 6, COLS = 7;
const HUMAN = 1; // red
const BOT = 2;   // yellow

let board = createBoard();
let gameOver = false;
let botThinking = false;

const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const restartBtn = document.getElementById('restart');
const difficultyEl = document.getElementById('difficulty');

function createBoard(){ return Array.from({length:ROWS},()=>Array(COLS).fill(0)); }

function render(){
  boardEl.innerHTML = '';
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const d = document.createElement('button');
    d.className = 'cell' + (board[r][c]===HUMAN?' red':board[r][c]===BOT?' yellow':'');
    d.dataset.col = c;
    d.addEventListener('click', onColClick);
    boardEl.appendChild(d);
  }
}

function onColClick(e){
  if(gameOver || botThinking) return;
  const col = Number(e.currentTarget.dataset.col);
  const row = drop(board, col, HUMAN);
  if(row === -1) return;

  if(isWin(board, HUMAN)){
    gameOver = true;
    statusEl.textContent = 'You win! 🎉';
    render();
    return;
  }
  if(isDraw(board)){
    gameOver = true;
    statusEl.textContent = 'Draw game.';
    render();
    return;
  }

  render();
  botTurn();
}

function botTurn(){
  botThinking = true;
  statusEl.textContent = 'Bot is thinking...';

  setTimeout(()=>{
    const diff = difficultyEl.value;
    let col;
    if(diff==='easy') col = chooseEasy(board);
    else if(diff==='medium') col = chooseMinimax(board, 3).col;
    else col = chooseMinimax(board, 5).col;

    drop(board, col, BOT);

    if(isWin(board, BOT)){
      gameOver = true;
      statusEl.textContent = 'Bot wins 🤖';
    } else if(isDraw(board)){
      gameOver = true;
      statusEl.textContent = 'Draw game.';
    } else {
      statusEl.textContent = 'Your turn (Red)';
    }

    botThinking = false;
    render();
  }, 220);
}

function drop(b, col, player){
  for(let r=ROWS-1;r>=0;r--){
    if(b[r][col]===0){ b[r][col]=player; return r; }
  }
  return -1;
}

function validCols(b){
  const cols=[];
  for(let c=0;c<COLS;c++) if(b[0][c]===0) cols.push(c);
  return cols;
}

function isDraw(b){ return validCols(b).length===0; }

function isWin(b, p){
  // horizontal
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS-3;c++)
    if([0,1,2,3].every(i=>b[r][c+i]===p)) return true;
  // vertical
  for(let c=0;c<COLS;c++) for(let r=0;r<ROWS-3;r++)
    if([0,1,2,3].every(i=>b[r+i][c]===p)) return true;
  // diag down-right
  for(let r=0;r<ROWS-3;r++) for(let c=0;c<COLS-3;c++)
    if([0,1,2,3].every(i=>b[r+i][c+i]===p)) return true;
  // diag up-right
  for(let r=3;r<ROWS;r++) for(let c=0;c<COLS-3;c++)
    if([0,1,2,3].every(i=>b[r-i][c+i]===p)) return true;
  return false;
}

function clone(b){ return b.map(row=>[...row]); }

function chooseEasy(b){
  const cols = validCols(b);
  // 40% random, else simple tactical (win/block)
  if(Math.random()<0.4) return cols[(Math.random()*cols.length)|0];

  for(const c of cols){
    const t=clone(b); drop(t,c,BOT); if(isWin(t,BOT)) return c;
  }
  for(const c of cols){
    const t=clone(b); drop(t,c,HUMAN); if(isWin(t,HUMAN)) return c;
  }
  return cols[(Math.random()*cols.length)|0];
}

function scoreWindow(win){
  const bot = win.filter(v=>v===BOT).length;
  const hum = win.filter(v=>v===HUMAN).length;
  const emp = win.filter(v=>v===0).length;
  let s=0;
  if(bot===4) s += 100000;
  else if(bot===3 && emp===1) s += 100;
  else if(bot===2 && emp===2) s += 10;
  if(hum===3 && emp===1) s -= 120;
  if(hum===4) s -= 100000;
  return s;
}

function evaluate(b){
  let s=0;
  // center preference
  for(let r=0;r<ROWS;r++) if(b[r][3]===BOT) s += 6;

  // all windows of 4
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS-3;c++) s += scoreWindow([b[r][c],b[r][c+1],b[r][c+2],b[r][c+3]]);
  for(let c=0;c<COLS;c++) for(let r=0;r<ROWS-3;r++) s += scoreWindow([b[r][c],b[r+1][c],b[r+2][c],b[r+3][c]]);
  for(let r=0;r<ROWS-3;r++) for(let c=0;c<COLS-3;c++) s += scoreWindow([b[r][c],b[r+1][c+1],b[r+2][c+2],b[r+3][c+3]]);
  for(let r=3;r<ROWS;r++) for(let c=0;c<COLS-3;c++) s += scoreWindow([b[r][c],b[r-1][c+1],b[r-2][c+2],b[r-3][c+3]]);
  return s;
}

function chooseMinimax(b, depth){
  const cols = validCols(b);
  let bestCol = cols[0], bestScore = -Infinity;
  for(const c of cols){
    const t=clone(b); drop(t,c,BOT);
    const v=minimax(t, depth-1, false, -Infinity, Infinity);
    if(v>bestScore){ bestScore=v; bestCol=c; }
  }
  return {col: bestCol, score: bestScore};
}

function minimax(b, depth, maximizing, alpha, beta){
  if(isWin(b,BOT)) return 1e9 + depth;
  if(isWin(b,HUMAN)) return -1e9 - depth;
  if(depth===0 || isDraw(b)) return evaluate(b);

  const cols = validCols(b);
  if(maximizing){
    let val = -Infinity;
    for(const c of cols){
      const t=clone(b); drop(t,c,BOT);
      val = Math.max(val, minimax(t, depth-1, false, alpha, beta));
      alpha = Math.max(alpha, val);
      if(alpha>=beta) break;
    }
    return val;
  } else {
    let val = Infinity;
    for(const c of cols){
      const t=clone(b); drop(t,c,HUMAN);
      val = Math.min(val, minimax(t, depth-1, true, alpha, beta));
      beta = Math.min(beta, val);
      if(alpha>=beta) break;
    }
    return val;
  }
}

function reset(){
  board = createBoard();
  gameOver = false;
  botThinking = false;
  statusEl.textContent = 'Your turn (Red)';
  render();
}

restartBtn.addEventListener('click', reset);
reset();

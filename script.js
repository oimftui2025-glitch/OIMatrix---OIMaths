let currentLevel = 1;
let currentProblem = null;
let userAnswers = {}; 
let selectedLetter = null;

let gameTimer; // Timer batas level
let globalTimerInterval; // Timer batas sesi (10 menit)
let totalTime = 600; // 10 menit dalam detik

let totalScore = 0;
let teamName = "Tim Misterius";

// Navigasi
function showPage(pageId) {
    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
}

// ----------------------------------------------------
// 1. SETUP GAME & NAMA TIM
// ----------------------------------------------------
function saveNameAndStart() {
    const input = document.getElementById('teamNameInput').value;
    if(input.trim() === "") return alert("Isi nama tim lo dulu dong! 🐈");
    
    teamName = input;
    currentLevel = 1;
    totalScore = 0;
    totalTime = 600; // Reset ke 10 menit tiap mulai sesi baru
    
    document.getElementById('score-text').innerText = totalScore;
    
    startGlobalTimer(); // Mulai timer 10 menit
    loadLevel();
    showPage('page-game');
}

// ----------------------------------------------------
// 2. GLOBAL TIMER (10 Menit)
// ----------------------------------------------------
function startGlobalTimer() {
    clearInterval(globalTimerInterval);
    const display = document.getElementById('globalTimerDisplay');
    
    display.innerText = formatTime(totalTime);
    
    globalTimerInterval = setInterval(() => {
        totalTime--;
        display.innerText = formatTime(totalTime);
        
        if(totalTime <= 0) {
            clearInterval(globalTimerInterval);
            endGame("Waktu Sesi Habis (10 Menit)!");
        }
    }, 1000);
}

// ----------------------------------------------------
// 3. ENGINE PEMBUAT SOAL (UNLIMITED)
// ----------------------------------------------------
function getLevelData(level) {
    const templates = [
        { w1: "AA", w2: "BB", r: "CC", time: 180 },
        { w1: "AB", w2: "AB", r: "CA", time: 180 },
        { w1: "ABC", w2: "ABC", r: "DEF", time: 240 },
        { w1: "SEND", w2: "MORE", r: "MONEY", time: 300 }
    ];

    if (level <= templates.length) {
        let p = templates[level - 1];
        return { words: [p.w1, p.w2], result: p.r, timeLimit: p.time, scoreReward: level * 150 };
    }
    
    let digitLength = Math.min(3 + Math.floor((level - 5) / 3), 6);
    let min = Math.pow(10, digitLength - 1);
    let max = Math.pow(10, digitLength) - 1;

    let num1 = Math.floor(Math.random() * (max - min + 1)) + min;
    let num2 = Math.floor(Math.random() * (max - min + 1)) + min;
    let sum = num1 + num2;

    let str1 = num1.toString(); let str2 = num2.toString(); let strSum = sum.toString();
    let letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('');
    
    for (let i = letters.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [letters[i], letters[j]] = [letters[j], letters[i]];
    }

    let digitMap = {}; let currentIdx = 0;
    let w1 = "", w2 = "", r = "";

    for(let d of str1) { if(!digitMap[d]) digitMap[d] = letters[currentIdx++]; w1 += digitMap[d]; }
    for(let d of str2) { if(!digitMap[d]) digitMap[d] = letters[currentIdx++]; w2 += digitMap[d]; }
    for(let d of strSum) { if(!digitMap[d]) digitMap[d] = letters[currentIdx++]; r += digitMap[d]; }

    return { 
        words: [w1, w2], 
        result: r, 
        timeLimit: 300 + (level * 10), 
        scoreReward: level * 200 
    };
}

// ----------------------------------------------------
// 4. RENDER GAME & UI
// ----------------------------------------------------
function loadLevel() {
    currentProblem = getLevelData(currentLevel);
    userAnswers = {}; 
    
    document.getElementById('lvl-text').innerText = currentLevel;
    
    let allChars = new Set();
    currentProblem.words.forEach(w => w.split('').forEach(c => allChars.add(c)));
    currentProblem.result.split('').forEach(c => allChars.add(c));
    let uniqueLetters = Array.from(allChars).sort();

    uniqueLetters.forEach(l => userAnswers[l] = null);

    renderProblemText();
    renderLetterKeys(uniqueLetters);

    runTimer(currentProblem.timeLimit);
    document.getElementById('feedback-msg').innerText = "";
}

function renderProblemText() {
    const area = document.getElementById('problem-area');
    area.innerHTML = '';
    
    currentProblem.words.forEach((word, idx) => {
        let div = document.createElement('div');
        div.className = 'crypto-line';
        let prefix = (idx === currentProblem.words.length - 1) ? "+ " : "&nbsp;&nbsp;";
        div.innerHTML = prefix + word;
        area.appendChild(div);
    });

    let resDiv = document.createElement('div');
    resDiv.className = 'crypto-line crypto-result';
    resDiv.innerText = "  " + currentProblem.result;
    area.appendChild(resDiv);
}

function renderLetterKeys(letters) {
    const keysContainer = document.getElementById('letter-keys');
    keysContainer.innerHTML = '';
    letters.forEach(letter => {
        const btn = document.createElement('div');
        btn.className = 'letter-btn';
        btn.id = `btn-${letter}`;
        btn.onclick = () => openNumpad(letter);
        btn.innerHTML = `<span class="letter-name">${letter}</span><span class="letter-val" id="val-${letter}">?</span>`;
        keysContainer.appendChild(btn);
    });
}

// ----------------------------------------------------
// 5. SISTEM NUMPAD
// ----------------------------------------------------
function openNumpad(letter) {
    selectedLetter = letter;
    document.getElementById('numpad-target-letter').innerText = `Pilih angka untuk: ${letter}`;
    
    let usedNumbers = Object.values(userAnswers).filter(v => v !== null);
    
    const numButtons = document.querySelectorAll('.numpad-grid button');
    numButtons.forEach((btn, index) => {
        if (usedNumbers.includes(index) && userAnswers[selectedLetter] !== index) {
            btn.classList.add('disabled');
        } else {
            btn.classList.remove('disabled');
        }
    });

    document.getElementById('numpad-modal').classList.remove('hidden');
}

function closeNumpad() { document.getElementById('numpad-modal').classList.add('hidden'); selectedLetter = null; }

function assignValue(num) {
    if(!selectedLetter) return;
    userAnswers[selectedLetter] = num;
    document.getElementById(`val-${selectedLetter}`).innerText = num;
    document.getElementById(`btn-${selectedLetter}`).classList.add('filled');
    closeNumpad();
    document.getElementById('feedback-msg').innerText = ""; 
}

function clearValue() {
    if(!selectedLetter) return;
    userAnswers[selectedLetter] = null;
    document.getElementById(`val-${selectedLetter}`).innerText = "?";
    document.getElementById(`btn-${selectedLetter}`).classList.remove('filled');
    closeNumpad();
}

// ----------------------------------------------------
// 6. PENGECEKAN JAWABAN & GAME OVER SYSTEM
// ----------------------------------------------------
function checkAnswer() {
    const feedback = document.getElementById('feedback-msg');
    
    for(let letter in userAnswers) {
        if(userAnswers[letter] === null) return feedback.innerText = `⚠️ Huruf '${letter}' masih kosong coy!`;
    }

    let leadingLetters = currentProblem.words.map(w => w[0]);
    leadingLetters.push(currentProblem.result[0]);
    for(let l of leadingLetters) {
        if(userAnswers[l] === 0) return feedback.innerText = `⚠️ Pelanggaran! Huruf awal ('${l}') gak boleh angka 0.`;
    }

    let sumWords = 0;
    currentProblem.words.forEach(word => {
        let numStr = word.split('').map(char => userAnswers[char]).join('');
        sumWords += parseInt(numStr);
    });

    let resultNumStr = currentProblem.result.split('').map(char => userAnswers[char]).join('');
    let resultNum = parseInt(resultNumStr);

    if(sumWords === resultNum) {
        clearInterval(gameTimer); // Stop timer level
        totalScore += currentProblem.scoreReward;
        document.getElementById('score-text').innerText = totalScore;
        showWinScreen(currentProblem.words, resultNumStr);
    } else {
        endGame("Jawaban Salah / Kalkulasi Melenceng");
    }
}

// ----------------------------------------------------
// 7. TIMER & KONTROL AKHIR
// ----------------------------------------------------
function runTimer(seconds) {
    clearInterval(gameTimer);
    let time = seconds;
    const display = document.getElementById('timerDisplay');
    display.innerText = formatTime(time);
    
    gameTimer = setInterval(() => {
        time--;
        display.innerText = formatTime(time);
        
        if(time <= 0) {
            endGame("Waktu Level Habis (Time's Up!)");
        }
    }, 1000);
}

function formatTime(secs) {
    let m = Math.floor(secs/60); let s = secs % 60;
    return `${m < 10 ? '0'+m : m}:${s < 10 ? '0'+s : s}`;
}

function showWinScreen(words, resultStr) {
    const details = document.getElementById('result-details');
    details.innerHTML = '';

    words.forEach((word, idx) => {
        let numStr = word.split('').map(char => userAnswers[char]).join('');
        let prefix = (idx === words.length - 1) ? "+ " : "&nbsp;&nbsp;";
        details.innerHTML += `<div class="crypto-line">${prefix}${numStr}</div>`;
    });
    details.innerHTML += `<div class="crypto-line" style="border-top:3px solid white; padding-top:10px;">&nbsp;&nbsp;${resultStr}</div>`;

    showPage('page-result');
}

function nextLevel() {
    currentLevel++;
    loadLevel();
    showPage('page-game');
}

// FUNGSI GAME OVER UTAMA
function endGame(reason) {
    clearInterval(gameTimer); // Stop timer level
    clearInterval(globalTimerInterval); // Stop timer 10 menit
    
    document.getElementById('final-team-name').innerText = teamName;
    document.getElementById('final-level').innerText = currentLevel;
    document.getElementById('final-score').innerText = totalScore;
    document.getElementById('gameover-reason').innerText = reason;
    
    showPage('page-gameover');
}

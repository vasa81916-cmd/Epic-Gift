import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// ================= ФИЗИКА СНЕГА =================
const SnowCanvas = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const flakes = Array.from({ length: 80 }).map(() => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      radius: Math.random() * 3 + 0.5, speedY: Math.random() * 1.5 + 0.5,
      swing: Math.random() * Math.PI * 2, swingSpeed: Math.random() * 0.02 + 0.01,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      flakes.forEach(flake => {
        flake.y += flake.speedY; flake.swing += flake.swingSpeed;
        if (flake.y > canvas.height) { flake.y = -10; flake.x = Math.random() * canvas.width; }
        ctx.moveTo(flake.x + Math.sin(flake.swing) * 25, flake.y);
        ctx.arc(flake.x + Math.sin(flake.swing) * 25, flake.y, flake.radius, 0, Math.PI * 2);
      });
      ctx.fill(); animationFrameId = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(animationFrameId);
  }, []);
  return <canvas ref={canvasRef} className="snow-canvas" />;
};

// ================= ФИЗИКА ШАРИКА =================
const PvpBallCanvas = ({ isSpinning }) => {
  const canvasRef = useRef(null);
  const ballRef = useRef({ x: 150, y: 150, vx: 0, vy: 0, radius: 15, friction: 0.995, bounce: 0.95 });
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = 300; canvas.height = 300;
    let animationFrameId;
    if (isSpinning) {
      ballRef.current.vx = (Math.random() - 0.5) * 10;
      ballRef.current.vy = (Math.random() - 0.5) * 10;
    }
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath(); ctx.arc(150, 150, 140, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 6; ctx.stroke();
      const ball = ballRef.current;
      if (isSpinning) {
        ball.x += ball.vx; ball.y += ball.vy;
        ball.vx *= ball.friction; ball.vy *= ball.friction;
        const dist = Math.sqrt(Math.pow(ball.x - 150, 2) + Math.pow(ball.y - 150, 2));
        if (dist + ball.radius > 140) {
          const angle = Math.atan2(ball.y - 150, ball.x - 150);
          const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
          const newVx = Math.cos(angle) * speed * ball.bounce;
          const newVy = Math.sin(angle) * speed * ball.bounce;
          ball.x = 150 + Math.cos(angle) * (140 - ball.radius);
          ball.y = 150 + Math.sin(angle) * (140 - ball.radius);
          ball.vx = -newVx + (Math.random() - 0.5) * 2;
          ball.vy = -newVy + (Math.random() - 0.5) * 2;
        }
      }
      const gradient = ctx.createRadialGradient(ball.x - 5, ball.y - 5, 2, ball.x, ball.y, ball.radius);
      gradient.addColorStop(0, '#fff'); gradient.addColorStop(1, '#ff0040');
      ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient; ctx.fill(); ctx.shadowBlur = 20; ctx.shadowColor = '#ff0040';
      animationFrameId = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(animationFrameId);
  }, [isSpinning]);
  return <canvas ref={canvasRef} className="pvp-ball-canvas" />;
};

// ================= ЗВУК ВЗРЫВА =================
const playExplosionSound = () => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const bufferSize = ctx.sampleRate * 0.5;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.setValueAtTime(1000, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.4);
  const gain = ctx.createGain(); gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
  noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination); noise.start();
};

// ================= ДАННЫЕ =================
const TG_COLORS = [
  { id: 'black', name: 'Черный', value: '#1c1c1e' }, { id: 'gray', name: 'Серый', value: '#333333' },
  { id: 'lightgray', name: 'Светло-серый', value: '#666666' }, { id: 'blue', name: 'Синий', value: '#007aff' },
  { id: 'cyan', name: 'Голубой', value: '#32ade6' }, { id: 'purple', name: 'Фиолетовый', value: '#af52de' },
  { id: 'gold', name: 'Золотой', value: '#ffcc00' }, { id: 'orange', name: 'Оранжевый', value: '#ff9500' },
  { id: 'red', name: 'Красный', value: '#ff3b30' }, { id: 'green', name: 'Зеленый', value: '#34c759' },
];

const INITIAL_GIFTS = [
  { id: 'g1', name: 'Мишка', price: 0.10, iconClass: 'icon-bear', rarity: 'common', bgColor: '#af52de' },
  { id: 'g2', name: 'Ракета', price: 0.50, iconClass: 'icon-rocket', rarity: 'rare', bgColor: '#32ade6' },
  { id: 'g3', name: 'Кристалл', price: 5.00, iconClass: 'icon-crystal', rarity: 'epic', bgColor: '#32ade6' },
  { id: 'g4', name: 'Сердце', price: 50.0, iconClass: 'icon-heart', rarity: 'legendary', bgColor: '#ffcc00' },
];

const RARITIES = [
  { id: 'common', label: 'Обычный', color: '#aaa' }, { id: 'rare', label: 'Редкий', color: '#00b0ff' },
  { id: 'epic', label: 'Эпический', color: '#9c27b0' }, { id: 'legendary', label: 'Легендарный', color: '#ffd700' },
  { id: 'mythic', label: 'Мифический', color: '#ff4d4d' },
];

const getRarityColor = (rarityId) => {
  switch (rarityId) {
    case 'common': return '#af52de'; case 'rare': return '#32ade6';
    case 'epic': return '#32ade6'; case 'legendary': return '#ffcc00';
    case 'mythic': return '#ff3b30'; default: return '#333';
  }
};

const TASKS = [
  { id: 1, title: 'Сыграйте в PvP 3 раза', progress: 0, max: 3, reward: 10, iconClass: 'icon-pvp' },
  { id: 2, title: 'Сделайте 5 ставок', progress: 0, max: 5, reward: 25, iconClass: 'icon-dice' },
  { id: 3, title: 'Скрафтите 1 подарок', progress: 0, max: 1, reward: 50, iconClass: 'icon-craft' },
];

const VIP_LEVELS = [
  { name: 'Iron', gram: 1000, bonus: '1000 билетов', iconClass: 'icon-vip-iron', color: '#888' },
  { name: 'Bronze', gram: 5000, bonus: '2500 билетов', iconClass: 'icon-vip-bronze', color: '#cd7f32' },
  { name: 'Silver', gram: 10000, bonus: '5000 билетов', iconClass: 'icon-vip-silver', color: '#c0c0c0' },
  { name: 'Gold', gram: 25000, bonus: '10000 билетов', iconClass: 'icon-vip-gold', color: '#ffd700' },
];

const TOP_PLAYERS = [
  { id: 1, name: 'Clever Kraken', score: '12.4M', avatarClass: 'avatar-1', rank: 1 },
  { id: 2, name: 'Te**TG', score: '12.2M', avatarClass: 'avatar-2', rank: 2 },
  { id: 3, name: 'ma**tg', score: '9.9M', avatarClass: 'avatar-3', rank: 3 },
  { id: 4, name: 'zz**z0', score: '7.5M', avatarClass: 'avatar-4', rank: 4 },
];

// ================= КОМПОНЕНТ LIVE =================
const LiveTicker = () => {
  const events = [
    { id: 1, type: 'green', iconClass: 'icon-diamond' },
    { id: 2, type: 'green', iconClass: 'icon-diamond' },
    { id: 3, type: 'purple', iconClass: 'icon-poop' },
    { id: 4, type: 'green', iconClass: 'icon-diamond' },
    { id: 5, type: 'green', iconClass: 'icon-diamond' },
    { id: 6, type: 'green', iconClass: 'icon-diamond' },
    { id: 7, type: 'purple', iconClass: 'icon-backpack' },
  ];
  return (
    <div className="live-wrapper">
      <div className="live-left">
        <div className="live-dot"></div>
        <span className="live-text">Live</span>
      </div>
      <div className="live-scroll-container">
        <div className="live-scroll">
          {[...events, ...events].map((e, i) => (
            <div key={i} className={`live-card ${e.type}`}>
              <div className={e.iconClass}></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ================= КОМПОНЕНТ КНОПКИ ЗВУКА =================
const SoundController = () => {
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef(null);
  useEffect(() => {
    audioRef.current = new Audio('/rust-theme.mp3'); 
    audioRef.current.loop = true;
    audioRef.current.volume = 0.3;
    const startAudio = () => { audioRef.current.play().catch(() => {}); document.removeEventListener('click', startAudio); };
    document.addEventListener('click', startAudio);
    return () => { document.removeEventListener('click', startAudio); audioRef.current.pause(); };
  }, []);

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
      setIsMuted(!isMuted);
    }
  };

  return (
    <button className={`sound-btn ${isMuted ? 'muted' : ''}`} onClick={toggleMute}>
      <div className="sound-icon"></div>
      <div className={`slash-line ${isMuted ? 'active' : ''}`}></div>
    </button>
  );
};

// ================= ГЛАВНЫЙ КОМПОНЕНТ =================
const App = () => {
  const [username, setUsername] = useState('guest');
  // АДМИНКА: Теперь проверяем LocalStorage
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('isAdmin') === 'true');
  const [clickCount, setClickCount] = useState(0);

  const loadState = (key, defaultValue) => {
    try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : defaultValue; } catch { return defaultValue; }
  };

  const [balance, setBalance] = useState(loadState('balance', 0.000));
  const [gifts, setGifts] = useState(loadState('gifts', INITIAL_GIFTS));
  const [cases, setCases] = useState(loadState('cases', []));
  const [tasks, setTasks] = useState(loadState('tasks', TASKS));
  const [activeTab, setActiveTab] = useState('home');
  const [activeGame, setActiveGame] = useState(null);

  const [lastBonus, setLastBonus] = useState(() => localStorage.getItem('lastBonus') || 0);
  const [canClaimBonus, setCanClaimBonus] = useState(false);

  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(100);

  // --- PVP TVT ---
  const [pvpSide, setPvpSide] = useState(null);
  const [pvpBet, setPvpBet] = useState('');
  const [pvpTimeLeft, setPvpTimeLeft] = useState(20);
  const [isPvpBetting, setIsPvpBetting] = useState(false);
  const [teamBets, setTeamBets] = useState({ fire: 0, ice: 0 });
  const [pvpResultSide, setPvpResultSide] = useState(null);
  const [pvpState, setPvpState] = useState('waiting');

  // --- MINES ---
  const [minesGrid, setMinesGrid] = useState([]);
  const [minesBet, setMinesBet] = useState('');
  const [isMinesActive, setIsMinesActive] = useState(false);
  const [mineCount, setMineCount] = useState(3);

  // --- КРАФТ ---
  const [craftRisk, setCraftRisk] = useState('normal');
  const [craftSlots, setCraftSlots] = useState(Array(10).fill(null));
  const [isCrafting, setIsCrafting] = useState(false);
  const [craftResult, setCraftResult] = useState(null);

  // --- CRASH ---
  const [crashMultiplier, setCrashMultiplier] = useState(1.00);
  const [isCrashing, setIsCrashing] = useState(false);
  const [crashResult, setCrashResult] = useState(null);
  const [crashBet, setCrashBet] = useState('');
  const [rocketY, setRocketY] = useState(100);
  const [rocketRotate, setRocketRotate] = useState(0);
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('crashHistory') || '[]'));

  // --- АДМИН ---
  const [newCaseName, setNewCaseName] = useState('');
  const [newCasePrice, setNewCasePrice] = useState('');
  const [newCaseIconClass, setNewCaseIconClass] = useState('icon-case');
  const [editingCaseId, setEditingCaseId] = useState(null);

  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftPrice, setNewGiftPrice] = useState('');
  const [newGiftIconClass, setNewGiftIconClass] = useState('icon-gift');
  const [newGiftRarity, setNewGiftRarity] = useState('common');
  const [newGiftBgColor, setNewGiftBgColor] = useState('#333333');
  const [editingGiftId, setEditingGiftId] = useState(null);

  const [isOpeningCase, setIsOpeningCase] = useState(false);
  const [caseResult, setCaseResult] = useState(null);

  useEffect(() => {
    localStorage.setItem('balance', JSON.stringify(balance));
    localStorage.setItem('gifts', JSON.stringify(gifts));
    localStorage.setItem('cases', JSON.stringify(cases));
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('crashHistory', JSON.stringify(history));
  }, [balance, gifts, cases, tasks, history]);

  useEffect(() => {
    if (Date.now() - lastBonus > 24 * 60 * 60 * 1000) setCanClaimBonus(true);
  }, [lastBonus]);

  const claimDailyBonus = () => {
    if (!canClaimBonus) return;
    setBalance(prev => parseFloat((prev + 0.05).toFixed(3)));
    setLastBonus(Date.now());
    localStorage.setItem('lastBonus', Date.now());
    setCanClaimBonus(false);
    alert('Бонус получен: 0.05 GRAM!');
  };

  // ================= СЕКРЕТНЫЙ ВХОД В АДМИНКУ =================
  const handleAvatarClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    
    if (newCount >= 5) {
      const pwd = prompt("Введите пароль администратора:");
      if (pwd === 'burmalbba') {
        setIsAdmin(true);
        localStorage.setItem('isAdmin', 'true');
        alert("Доступ разрешен!");
      } else if (pwd !== null) {
        alert("Неверный пароль!");
      }
      setClickCount(0);
    }
    setTimeout(() => setClickCount(0), 3000);
  };
  
  const handleTopUp = () => {
    setBalance(prev => parseFloat((prev + (topUpAmount * 0.01)).toFixed(3)));
    setShowTopUp(false);
    alert(`Пополнено на ${(topUpAmount * 0.01).toFixed(3)} GRAM!`);
  };

  const updateTaskProgress = (taskId) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, progress: Math.min(t.progress + 1, t.max) } : t));
  };

  // --- PVP ЛОГИКА ---
  const placeTvTBet = (side) => {
    const amount = parseFloat(pvpBet);
    if (isNaN(amount) || amount <= 0 || amount > balance) return alert('Недостаточно средств!');
    setBalance(prev => parseFloat((prev - amount).toFixed(3)));
    setPvpSide(side);
    setTeamBets(prev => ({ ...prev, [side]: prev[side] + amount }));
    setIsPvpBetting(true);
    setPvpTimeLeft(20);
    updateTaskProgress(1);
  };

  const resetPvpTvT = () => {
    setPvpSide(null); setPvpBet(''); setPvpTimeLeft(20);
    setIsPvpBetting(false); setTeamBets({ fire: 0, ice: 0 });
    setPvpResultSide(null); setPvpState('waiting');
  };

  useEffect(() => {
    if (activeGame === 'pvp' && isPvpBetting && pvpTimeLeft > 0) {
      const timer = setInterval(() => setPvpTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (pvpTimeLeft === 0 && isPvpBetting) {
      setIsPvpBetting(false);
      setPvpState('spinning');
      setTimeout(() => {
        const totalFire = teamBets.fire;
        const totalIce = teamBets.ice;
        const totalBank = totalFire + totalIce;
        const fireChance = totalBank > 0 ? (totalFire / totalBank) * 100 : 50;
        const random = Math.random() * 100;
        const winningSide = random <= fireChance ? 'fire' : 'ice';
        setPvpResultSide(winningSide);
        setPvpState('result');
        if (pvpSide === winningSide && pvpBet > 0) {
          const userBet = parseFloat(pvpBet);
          const winMultiplier = winningSide === 'fire' ? (totalBank / totalFire) : (totalBank / totalIce);
          setBalance(prev => parseFloat((prev + (userBet * winMultiplier * 0.95)).toFixed(3)));
        }
        setTimeout(resetPvpTvT, 5000);
      }, 3000);
    }
  }, [activeGame, isPvpBetting, pvpTimeLeft, teamBets, pvpSide, pvpBet]);

  useEffect(() => {
    if (isPvpBetting && activeGame === 'pvp') {
      const botTimer = setInterval(() => {
        const randomSide = Math.random() > 0.5 ? 'fire' : 'ice';
        const randomAmount = parseFloat((Math.random() * 0.5 + 0.1).toFixed(2));
        setTeamBets(prev => ({ ...prev, [randomSide]: prev[randomSide] + randomAmount }));
      }, 2000);
      return () => clearInterval(botTimer);
    }
  }, [isPvpBetting, activeGame]);

  // --- MINES ЛОГИКА ---
  const startMines = () => {
    const amount = parseFloat(minesBet);
    if (isNaN(amount) || amount <= 0 || amount > balance) return alert('Недостаточно средств!');
    setBalance(prev => parseFloat((prev - amount).toFixed(3)));
    setIsMinesActive(true);
    updateTaskProgress(2);
    const totalCells = 25;
    const newGrid = Array(totalCells).fill({ type: 'safe', revealed: false });
    let minesPlaced = 0;
    while (minesPlaced < mineCount) {
      const randIdx = Math.floor(Math.random() * totalCells);
      if (newGrid[randIdx].type === 'safe') { newGrid[randIdx] = { type: 'mine', revealed: false }; minesPlaced++; }
    }
    setMinesGrid([...newGrid]);
  };

  const revealCell = (index) => {
    if (!isMinesActive || minesGrid[index].revealed) return;
    const newGrid = [...minesGrid];
    newGrid[index].revealed = true;
    setMinesGrid(newGrid);
    if (newGrid[index].type === 'mine') {
      setMinesGrid(newGrid.map(cell => ({ ...cell, revealed: true })));
      setIsMinesActive(false);
      setTimeout(() => alert("Вы попали на мину!"), 100);
    } else {
      const revealedCount = newGrid.filter(c => c.revealed && c.type === 'safe').length;
      if (revealedCount === 25 - mineCount) {
        const winAmount = (parseFloat(minesBet) * (1 + revealedCount * 0.1)).toFixed(3);
        setBalance(prev => parseFloat((prev + parseFloat(winAmount)).toFixed(3)));
        setIsMinesActive(false);
        setTimeout(() => alert(`Поле очищено! Выигрыш ${winAmount} GRAM`), 100);
      }
    }
  };

  // --- КРАФТ ЛОГИКА ---
  const handleAddGiftToCraft = (gift) => {
    const emptyIndex = craftSlots.indexOf(null);
    if (emptyIndex !== -1) { const newSlots = [...craftSlots]; newSlots[emptyIndex] = gift; setCraftSlots(newSlots); }
  };

  const handleRemoveGift = (index) => {
    const newSlots = [...craftSlots]; newSlots[index] = null; setCraftSlots(newSlots);
  };

  const startCraft = () => {
    const filledSlots = craftSlots.filter(s => s !== null);
    const minItems = craftRisk === 'safe' ? 2 : craftRisk === 'normal' ? 3 : 5;
    if (filledSlots.length < minItems) return alert(`Нужно минимум ${minItems} подарков!`);
    setIsCrafting(true); setCraftResult(null);
    updateTaskProgress(3);
    setTimeout(() => {
      setIsCrafting(false);
      const totalValue = filledSlots.reduce((acc, g) => acc + g.price, 0);
      let multiplier = 1, chance = 50;
      if (craftRisk === 'safe') { multiplier = 1.2; chance = 80; }
      if (craftRisk === 'normal') { multiplier = 2.0; chance = 50; }
      if (craftRisk === 'risky') { multiplier = 10.0; chance = 10; }
      if (Math.random() * 100 < chance) {
        const reward = (totalValue * multiplier).toFixed(3);
        setCraftResult({ success: true, message: `Успех! Получено ${reward} GRAM` });
        setBalance(prev => parseFloat((prev + parseFloat(reward)).toFixed(3)));
      } else {
        setCraftResult({ success: false, message: 'Крафт не удался. Подарки сгорели.' });
      }
      setCraftSlots(Array(10).fill(null));
    }, 2000);
  };

  // --- CRASH ЛОГИКА ---
  useEffect(() => {
    if (isCrashing) {
      let pos = 100, speed = 2, rot = 0;
      const interval = setInterval(() => {
        speed += 0.05; pos -= speed; rot += 0.5;
        if (pos < 0) pos = 100;
        setRocketY(pos); setRocketRotate(rot);
      }, 50);
      return () => clearInterval(interval);
    }
  }, [isCrashing]);

  const startCrash = () => {
    const amount = parseFloat(crashBet);
    if (isNaN(amount) || amount <= 0 || amount > balance) return alert('Недостаточно средств!');
    setBalance(prev => parseFloat((prev - amount).toFixed(3)));
    setIsCrashing(true); setCrashResult(null); setCrashMultiplier(1.00);
    setRocketY(100); setRocketRotate(0);
    const crashPoint = Math.random() < 0.05 ? 1.00 : parseFloat((Math.random() * 10 + 1).toFixed(2));
    let currentMultiplier = 1.00;
    const interval = setInterval(() => {
      currentMultiplier += 0.02;
      setCrashMultiplier(parseFloat(currentMultiplier.toFixed(2)));
      if (currentMultiplier >= crashPoint) {
        clearInterval(interval);
        setIsCrashing(false);
        playExplosionSound();
        setCrashResult({ win: false, message: `Ракета улетела на x${crashPoint}!` });
        setHistory(prev => [{ multiplier: crashPoint, win: false }, ...prev].slice(0, 10));
        setRocketY(100);
      }
    }, 40);
    setTimeout(() => {
      clearInterval(interval);
      if (isCrashing) {
        setIsCrashing(false);
        const profit = amount * currentMultiplier;
        setBalance(prev => parseFloat((prev + profit).toFixed(3)));
        setCrashResult({ win: true, message: `Вы забрали x${currentMultiplier.toFixed(2)}!` });
        setHistory(prev => [{ multiplier: currentMultiplier, win: true }, ...prev].slice(0, 10));
        setRocketY(100);
      }
    }, 10000);
  };

  // --- АДМИН ЛОГИКА ---
  const handleCreateGift = () => {
    if (!newGiftName || !newGiftPrice) return alert('Заполните имя и цену!');
    setGifts(prev => [...prev, { id: 'g' + Date.now(), name: newGiftName, price: parseFloat(newGiftPrice), iconClass: newGiftIconClass, rarity: newGiftRarity, bgColor: newGiftBgColor }]);
    setNewGiftName(''); setNewGiftPrice(''); setNewGiftIconClass('icon-gift'); setNewGiftRarity('common'); setNewGiftBgColor('#333333');
  };

  const handleCreateCase = () => {
    if (!newCaseName || !newCasePrice) return alert('Заполните имя и цену кейса');
    setCases(prev => [...prev, { id: 'c' + Date.now(), name: newCaseName, price: parseFloat(newCasePrice), iconClass: newCaseIconClass, gifts: [] }]);
    setNewCaseName(''); setNewCasePrice(''); setNewCaseIconClass('icon-case');
  };

  // ================= ЭКРАНЫ =================
  const HomeScreen = () => (
    <div className="screen fade-in">
      <LiveTicker />
      <div className="promo-banner">
        <div className="banner-icons"><div className="icon-santa"></div><div className="icon-tree"></div><div className="icon-gift"></div></div>
        <h2>С Новым Годом!</h2>
        <p>Баланс: {balance.toFixed(3)} GRAM</p>
        {canClaimBonus && <button onClick={claimDailyBonus} style={{marginTop: '10px', padding: '8px 15px', background: '#ffd700', color: '#000', border: 'none', borderRadius: '10px', fontWeight: 'bold'}}>Забрать бонус</button>}
      </div>
      <h3 className="section-title">Режимы</h3>
      <div className="modes-grid">
        <div className="mode-card glass" onClick={() => { setActiveGame('pvp'); setActiveTab('game'); }}>
          <div className="mode-icon icon-pvp"></div><span className="mode-name">PvP Арена</span><span className="mode-desc">Играй против ботов</span>
        </div>
        <div className="mode-card glass" onClick={() => { setActiveGame('mines'); setActiveTab('game'); }}>
          <div className="mode-icon icon-mines"></div><span className="mode-name">Mines</span><span className="mode-desc">Найди все алмазы</span>
        </div>
        <div className="mode-card glass" onClick={() => { setActiveGame('craft'); setActiveTab('game'); }}>
          <div className="mode-icon icon-craft"></div><span className="mode-name">Крафт</span><span className="mode-desc">Объединяй подарки</span>
        </div>
        <div className="mode-card glass" onClick={() => { setActiveGame('crash'); setActiveTab('game'); }}>
          <div className="mode-icon icon-rocket"></div><span className="mode-name">Ракетка</span><span className="mode-desc">Лети к иксам</span>
        </div>
      </div>
      {cases.length > 0 && (
        <>
          <h3 className="section-title" style={{ marginTop: '20px' }}>Кейсы</h3>
          <div className="inventory-grid">
            {cases.map(c => (
              <div key={c.id} className="inventory-card glass" onClick={() => alert(`Кейс ${c.name} скоро откроется!`)}>
                <div className={`inv-icon ${c.iconClass}`}></div><div className="inv-name">{c.name}</div><div className="inv-price">{c.price} GRAM</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const TasksScreen = () => (
    <div className="screen fade-in">
      <h2 className="section-title">Задания</h2>
      <div className="tasks-list">
        {tasks.map(task => (
          <div key={task.id} className="task-card glass">
            <div className={`task-icon ${task.iconClass}`}></div>
            <div className="task-content">
              <div className="task-title">{task.title}</div>
              <div className="task-progress-bar"><div className="task-progress-fill" style={{ width: `${(task.progress / task.max) * 100}%` }}></div></div>
              <div className="task-footer"><span>{task.progress}/{task.max}</span><span className="task-reward">{task.reward} GRAM</span></div>
            </div>
            <button className="task-btn" onClick={() => setTasks(prev => prev.map(t => t.id === task.id ? { ...t, progress: 0 } : t))} disabled={task.progress < task.max}>Забрать</button>
          </div>
        ))}
      </div>
    </div>
  );

  const RatingScreen = () => (
    <div className="screen fade-in">
      <h2 className="section-title">Рейтинг</h2>
      <div className="top-3-podium">
        {TOP_PLAYERS.slice(0, 3).map((player, idx) => (
          <div key={player.id} className={`podium-place place-${idx + 1}`}>
            <div className={`podium-avatar ${player.avatarClass}`}></div>
            <div className="podium-name">{player.name}</div>
            <div className="podium-score">{player.score}</div>
          </div>
        ))}
      </div>
    </div>
  );

  const ProfileScreen = () => (
    <div className="screen fade-in">
      <div className="profile-header">
        <div className="profile-avatar"></div>
        <h2>{username}</h2>
        <span className="profile-rank">{isAdmin ? 'Админ' : 'Нет статуса'}</span>
      </div>
      <h3 className="section-title">VIP Уровни</h3>
      <div className="vip-list">
        {VIP_LEVELS.map((level, idx) => (
          <div key={idx} className="vip-item glass">
            <div className={`vip-item-icon ${level.iconClass}`}></div>
            <div className="vip-item-info"><span className="vip-item-name">{level.name} (Заблокировано)</span><span className="vip-item-gram">{level.gram} GRAM</span></div>
          </div>
        ))}
      </div>
    </div>
  );

  const InventoryScreen = () => (
    <div className="screen fade-in">
      <h2 className="section-title">Инвентарь</h2>
      <div className="inventory-grid">
        {gifts.map(gift => (
          <div key={gift.id} className="inventory-card glass" style={{ background: gift.bgColor }}>
            <div className={`inv-icon ${gift.iconClass}`}></div>
            <div className="inv-name">{gift.name}</div>
            <div className="inv-price">{gift.price} GRAM</div>
          </div>
        ))}
      </div>
    </div>
  );

  const MinesScreen = () => (
    <div className="game-screen fade-in">
      <button className="back-btn" onClick={() => { setActiveGame(null); setActiveTab('home'); }}>← Назад</button>
      <div className="mines-board">
        {minesGrid.length > 0 ? minesGrid.map((cell, idx) => (
          <div key={idx} className="cell" onClick={() => revealCell(idx)}>
            <div className={`cell-inner ${cell.revealed ? 'flipped' : ''}`}>
              <div className="cell-front"></div>
              <div className={`cell-back ${cell.type === 'mine' ? 'mine' : 'safe'}`}></div>
            </div>
          </div>
        )) : <div className="empty-grid">Выберите ставку для старта</div>}
      </div>
      <div className="bet-input-group">
        <input type="number" placeholder="Сумма GRAM" value={minesBet} onChange={(e) => setMinesBet(e.target.value)} disabled={isMinesActive} />
        <button className="btn-primary" onClick={startMines} disabled={isMinesActive}>Начать игру</button>
      </div>
    </div>
  );

  const CraftScreen = () => (
    <div className="game-screen fade-in">
      <button className="back-btn" onClick={() => { setActiveGame(null); setActiveTab('home'); }}>← Назад</button>
      <h2 className="section-title">Крафт</h2>
      <div className="risk-selector">
        <button className={craftRisk === 'safe' ? 'active safe' : ''} onClick={() => setCraftRisk('safe')}>Safe</button>
        <button className={craftRisk === 'normal' ? 'active normal' : ''} onClick={() => setCraftRisk('normal')}>Normal</button>
        <button className={craftRisk === 'risky' ? 'active risky' : ''} onClick={() => setCraftRisk('risky')}>Risky</button>
      </div>
      <div className="craft-grid">
        {craftSlots.map((slot, index) => (
          <div key={index} className={`craft-slot ${slot ? 'filled' : ''}`} onClick={() => slot && handleRemoveGift(index)}>
            {slot ? <div className={slot.iconClass}></div> : '+'}
          </div>
        ))}
      </div>
      <button className="btn-primary" onClick={startCraft} disabled={isCrafting}>Запустить</button>
    </div>
  );

  const CrashScreen = () => (
    <div className="game-screen fade-in">
      <button className="back-btn" onClick={() => { setActiveGame(null); setActiveTab('home'); }}>← Назад</button>
      <h2 className="section-title">Ракетка</h2>
      <div className="crash-graph glass">
        <div className="crash-rocket" style={{ top: `${rocketY}%`, transform: `translateX(-50%) rotate(${rocketRotate}deg)` }}>
          <div className="icon-rocket"></div>
        </div>
        <div className="crash-multiplier" style={{ color: crashResult?.win === false ? '#ff4d4d' : '#00e676' }}>x{crashMultiplier.toFixed(2)}</div>
      </div>
      <div className="bet-input-group">
        <input type="number" placeholder="Сумма GRAM" value={crashBet} onChange={(e) => setCrashBet(e.target.value)} disabled={isCrashing} />
        <button className="btn-primary" onClick={startCrash} disabled={isCrashing}>Запустить</button>
      </div>
    </div>
  );

  const PvpScreen = () => (
    <div className="game-screen fade-in">
      <button className="back-btn" onClick={() => { setActiveGame(null); setActiveTab('home'); resetPvpTvT(); }}>← Назад</button>
      <div className="tvt-info glass">
        <div className="tvt-team fire"><span>Fire</span><span>{teamBets.fire.toFixed(2)} GRAM</span></div>
        <div className="tvt-team ice"><span>Ice</span><span>{teamBets.ice.toFixed(2)} GRAM</span></div>
      </div>
      {!pvpSide && !isPvpBetting && (
        <div className="tvt-actions">
          <input type="number" placeholder="Сумма GRAM" value={pvpBet} onChange={(e) => setPvpBet(e.target.value)} className="tvt-input" />
          <div className="tvt-buttons">
            <button className="tvt-btn fire" onClick={() => placeTvTBet('fire')}>За Fire</button>
            <button className="tvt-btn ice" onClick={() => placeTvTBet('ice')}>За Ice</button>
          </div>
        </div>
      )}
      {pvpState === 'result' && (
        <div className="tvt-result glass">
          <h3>Победила {pvpResultSide === 'fire' ? 'Fire' : 'Ice'}!</h3>
          <button className="btn-primary" onClick={resetPvpTvT}>Снова</button>
        </div>
      )}
    </div>
  );

  const AdminScreen = () => {
    if (!isAdmin) return <div className="screen"><h2>Доступ запрещен</h2></div>;
    return (
      <div className="screen fade-in">
        <h2 className="section-title" style={{ color: '#ffd700' }}>Админка</h2>
        
        <div className="admin-section glass">
          <h3>Добавить подарок</h3>
          <div className="form-group">
            <input type="text" placeholder="Название" value={newGiftName} onChange={(e) => setNewGiftName(e.target.value)} />
            <input type="number" placeholder="Цена" value={newGiftPrice} onChange={(e) => setNewGiftPrice(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={handleCreateGift}>Добавить</button>
        </div>

        <div className="admin-section glass">
          <h3>Добавить кейс</h3>
          <div className="form-group">
            <input type="text" placeholder="Название" value={newCaseName} onChange={(e) => setNewCaseName(e.target.value)} />
            <input type="number" placeholder="Цена" value={newCasePrice} onChange={(e) => setNewCasePrice(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={handleCreateCase}>Создать</button>
        </div>

        <div className="admin-section glass">
          <h3>Баланс</h3>
          <button className="btn-primary" onClick={() => setBalance(prev => parseFloat((prev + 1000).toFixed(3)))}>+1000 GRAM</button>
        </div>

        <div className="admin-section glass">
          <button className="btn-primary" style={{ background: '#ff3b30' }} onClick={() => { setIsAdmin(false); localStorage.removeItem('isAdmin'); setActiveTab('home'); }}>Выйти из админки</button>
        </div>
      </div>
    );
  };

  return (
    <div className="app-wrapper">
      <SnowCanvas />
      <header className="app-header glass">
        <div className="user-info">
          <div className="avatar" onClick={handleAvatarClick}></div>
          <div className="username">{isAdmin ? 'Admin' : username}</div>
        </div>
        <div className="header-right">
          <SoundController />
          <div className="balance-info" onClick={() => setShowTopUp(true)}>
            <span>{balance.toFixed(3)}</span>
          </div>
        </div>
      </header>

      <main className="app-content">
        {activeTab === 'home' && <HomeScreen />}
        {activeTab === 'tasks' && <TasksScreen />}
        {activeTab === 'rating' && <RatingScreen />}
        {activeTab === 'profile' && <ProfileScreen />}
        {activeTab === 'inventory' && <InventoryScreen />}
        {activeTab === 'game' && activeGame === 'pvp' && <PvpScreen />}
        {activeTab === 'game' && activeGame === 'mines' && <MinesScreen />}
        {activeTab === 'game' && activeGame === 'craft' && <CraftScreen />}
        {activeTab === 'game' && activeGame === 'crash' && <CrashScreen />}
        {activeTab === 'admin' && <AdminScreen />}
      </main>

      <nav className="bottom-nav glass">
        <button className={activeTab === 'inventory' ? 'active' : ''} onClick={() => { setActiveTab('inventory'); setActiveGame(null); }}>Инвентарь</button>
        <button className={activeTab === 'tasks' ? 'active' : ''} onClick={() => { setActiveTab('tasks'); setActiveGame(null); }}>Задания</button>
        <button className={activeTab === 'home' ? 'active' : ''} onClick={() => { setActiveTab('home'); setActiveGame(null); }}>Главная</button>
        <button className={activeTab === 'rating' ? 'active' : ''} onClick={() => { setActiveTab('rating'); setActiveGame(null); }}>Рейтинг</button>
        <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => { setActiveTab('profile'); setActiveGame(null); }}>Профиль</button>
        {isAdmin && <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => { setActiveTab('admin'); setActiveGame(null); }}>Админ</button>}
      </nav>
    </div>
  );
};

export default App;

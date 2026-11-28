import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// ================= ЗИМНИЙ СНЕГ (С ПОГОДОЙ) =================
const SnowCanvas = ({ intensity }) => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const flakeCount = intensity === 1 ? 40 : intensity === 2 ? 120 : 300;
    const flakes = Array.from({ length: flakeCount }).map(() => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      radius: Math.random() * 2.5 + 0.5, speedY: Math.random() * 1.5 + 0.5,
      swing: Math.random() * Math.PI * 2, swingSpeed: Math.random() * 0.02 + 0.01,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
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
  }, [intensity]);
  return <canvas ref={canvasRef} className="snow-canvas" />;
};

// ================= КОНФЕТТИ =================
const Confetti = () => {
  const pieces = Array.from({ length: 70 }).map((_, i) => {
    const colors = ['#ff3b30', '#00e676', '#32ade6', '#ffcc00', '#af52de', '#ffffff'];
    return {
      id: i,
      left: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 0.3,
      duration: Math.random() * 1.5 + 1.5,
      size: Math.random() * 8 + 6,
      rotation: Math.random() * 360,
    };
  });

  return (
    <div className="confetti-container">
      {pieces.map(p => (
        <div
          key={p.id} className="confetti-piece"
          style={{
            left: `${p.left}%`, backgroundColor: p.color,
            animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s`,
            width: `${p.size}px`, height: `${p.size}px`,
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
};

// ================= PLINKO =================
const PlinkoGame = ({ onWin, balance, setBalance }) => {
  const canvasRef = useRef(null);
  const [bet, setBet] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [result, setResult] = useState(null);
  const animationRef = useRef();

  const pegs = [];
  const rows = 8;
  const pegRadius = 4;
  const ballRadius = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= r; c++) {
      pegs.push({ x: 150 + (c - r / 2) * 30, y: 50 + r * 30, radius: pegRadius, hit: false });
    }
  }

  const startGame = () => {
    const amount = parseFloat(bet);
    if (isNaN(amount) || amount <= 0 || amount > balance) return alert('Недостаточно средств!');
    setBalance(prev => prev - amount);
    setIsPlaying(true);
    setResult(null);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let ball = { x: 150, y: 20, vx: 0, vy: 0, radius: ballRadius };
    let pegHits = pegs.map(p => ({ ...p, hit: false }));

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pegHits.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.hit ? '#ffcc00' : '#555'; ctx.fill();
      });

      if (isPlaying) {
        ball.vy += 0.2; ball.x += ball.vx; ball.y += ball.vy;
        pegHits.forEach(p => {
          const dist = Math.sqrt((ball.x - p.x) ** 2 + (ball.y - p.y) ** 2);
          if (dist < ball.radius + p.radius) {
            const angle = Math.atan2(ball.y - p.y, ball.x - p.x);
            ball.vx = Math.cos(angle) * 3 + (Math.random() - 0.5) * 2;
            ball.vy = -Math.abs(Math.sin(angle) * 4);
            p.hit = true; setTimeout(() => p.hit = false, 200);
          }
        });

        ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.shadowBlur = 15; ctx.shadowColor = '#fff'; ctx.fill(); ctx.shadowBlur = 0;

        if (ball.y > 300) {
          setIsPlaying(false);
          const multiplier = [0.2, 0.5, 1.2, 2, 5, 2, 1.2, 0.5, 0.2][Math.floor(Math.random() * 9)];
          const winAmt = (amount * multiplier).toFixed(2);
          setBalance(prev => parseFloat((prev + parseFloat(winAmt)).toFixed(3)));
          setResult({ mult: multiplier, win: winAmt });
          onWin(amount, `x${multiplier}`, multiplier > 1);
          return;
        }
      }
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();
  };

  useEffect(() => { return () => cancelAnimationFrame(animationRef.current); }, []);

  return (
    <div className="game-screen fade-in">
      <h2 className="section-title">Plinko</h2>
      <div className="plinko-board glass">
        <canvas ref={canvasRef} width={300} height={300} />
        {result && (
          <div className={`plinko-result ${result.mult >= 1 ? 'win' : 'lose'}`}>
            {result.mult >= 1 ? '🎉 ВЫИГРЫШ' : '💥 ПРОИГРЫШ'} <br/> x{result.mult} ({result.win} GRAM)
          </div>
        )}
      </div>
      <div className="bet-input-group">
        <input type="number" placeholder="Сумма GRAM" value={bet} onChange={(e) => setBet(e.target.value)} disabled={isPlaying} />
        <button className="btn-primary" onClick={startGame} disabled={isPlaying}>Запустить шарик</button>
      </div>
    </div>
  );
};

// ================= UPGRADE =================
const UpgradeGame = ({ onWin, balance, setBalance, gifts }) => {
  const [selectedGift, setSelectedGift] = useState(null);
  const [targetGift, setTargetGift] = useState(null);
  const [chance, setChance] = useState(50);
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [isFastSpin, setIsFastSpin] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showTargets, setShowTargets] = useState(false);

  useEffect(() => {
    if (selectedGift && targetGift) {
      const rawChance = (selectedGift.price / targetGift.price) * 0.95; 
      setChance(parseFloat((rawChance * 100).toFixed(1)));
    } else setChance(50);
  }, [selectedGift, targetGift]);

  const handleSelectGift = (gift) => {
    setSelectedGift(gift); setShowInventory(false);
    if (targetGift) setChance(parseFloat(((gift.price / targetGift.price) * 0.95 * 100).toFixed(1)));
  };

  const handleSelectTarget = (gift) => {
    setTargetGift(gift); setShowTargets(false);
    if (selectedGift) setChance(parseFloat(((selectedGift.price / gift.price) * 0.95 * 100).toFixed(1)));
  };

  const applyMultiplier = (mult) => {
    if (!selectedGift) return alert('Сначала выберите свой подарок!');
    const targetPrice = selectedGift.price * mult;
    setTargetGift({ ...selectedGift, price: targetPrice, id: 'target_' + Date.now() });
    setChance(parseFloat(((selectedGift.price / targetPrice) * 0.95 * 100).toFixed(1)));
  };

  const applyChance = (targetChance) => {
    if (!selectedGift) return alert('Сначала выберите свой подарок!');
    const targetPrice = (selectedGift.price / (targetChance / 100)) * 0.95;
    setTargetGift({ ...selectedGift, price: targetPrice, id: 'target_' + Date.now() });
    setChance(targetChance);
  };

  const startGame = () => {
    if (!selectedGift || !targetGift) return alert('Выберите подарок и цель!');
    setBalance(prev => prev - selectedGift.price);
    setIsSpinning(true); setResult(null);

    const isWin = Math.random() * 100 < chance;
    let targetAngle = isWin ? Math.random() * (chance * 3.6) : (chance * 3.6) + Math.random() * ((100 - chance) * 3.6);
    const extraSpins = isFastSpin ? 720 : 1800; 
    setRotation(rotation + extraSpins + targetAngle);

    setTimeout(() => {
      setIsSpinning(false);
      if (isWin) {
        const winAmt = targetGift.price;
        setBalance(prev => parseFloat((prev + winAmt).toFixed(3)));
        setResult({ win: true, amt: winAmt });
        onWin(selectedGift.price, `x${(targetGift.price / selectedGift.price).toFixed(2)}`, true);
      } else {
        setResult({ win: false });
        onWin(selectedGift.price, 'Краш', false);
      }
    }, isFastSpin ? 1000 : 4000);
  };

  const radius = 130;
  const circumference = 2 * Math.PI * radius;
  
  return (
    <div className="game-screen fade-in" style={{ paddingBottom: '120px' }}>
      {result && result.win && <Confetti />}
      
      <div className="upgrade-wheel-container">
        <div className="upgrade-pointer"></div>
        <svg className="upgrade-svg-wheel" viewBox="0 0 300 300" style={{ transform: `rotate(${rotation}deg)`, transition: isSpinning ? `transform ${isFastSpin ? '1s' : '4s'} cubic-bezier(0.05, 0.9, 0.1, 1)` : 'none' }}>
          <circle cx="150" cy="150" r={radius} fill="#1c1c24" stroke="#333" strokeWidth="10" />
          <circle cx="150" cy="150" r={radius} fill="none" stroke="#00e676" strokeWidth="15" strokeDasharray={`${(chance / 100) * circumference} ${circumference}`} strokeDashoffset={circumference * 0.25} transform="rotate(-90 150 150)" style={{ filter: 'drop-shadow(0 0 10px rgba(0,230,118,0.5))', transition: 'stroke-dasharray 0.5s ease' }} />
          <circle cx="150" cy="150" r={radius} fill="none" stroke="#ff4d4d" strokeWidth="15" strokeDasharray={`${((100 - chance) / 100) * circumference} ${circumference}`} strokeDashoffset={circumference * 0.25 - ((chance / 100) * circumference)} transform="rotate(-90 150 150)" style={{ opacity: 0.3, transition: 'stroke-dasharray 0.5s ease' }} />
          {Array.from({ length: 40 }).map((_, i) => <line key={i} x1="150" y1="10" x2="150" y2="20" stroke="rgba(255,255,255,0.3)" strokeWidth="2" transform={`rotate(${i * 9} 150 150)`} />)}
        </svg>

        <div className="upgrade-center-circle glass">
          {result ? (result.win ? <span className="win-text">УСПЕХ</span> : <span className="lose-text">КРАШ</span>) : (
            <><div className="gift-icon-center">🎁</div><span className="chance-text">{selectedGift && targetGift ? `${chance}%` : 'ВЫБЕРИТЕ ПОДАРКИ'}</span></>
          )}
        </div>
      </div>

      <div className="upgrade-selection-row">
        <div className="upgrade-select-box glass" onClick={() => setShowInventory(true)}>
          {selectedGift ? (
            <div className="selected-gift-preview"><div className="gift-img-circle">{selectedGift.image ? <img src={selectedGift.image} /> : '🎁'}</div><span>{selectedGift.price} GRAM</span></div>
          ) : (
            <><div className="plus-circle">+</div><span className="box-title">Выберите подарки</span><span className="box-sub">Из вашего инвентаря</span></>
          )}
        </div>

        <div className="upgrade-arrow"><div className="arrow-circle">→</div></div>

        <div className="upgrade-select-box glass" onClick={() => setShowTargets(true)}>
          {targetGift ? (
            <div className="selected-gift-preview"><div className="gift-img-circle">{targetGift.image ? <img src={targetGift.image} /> : '🎁'}</div><span>{targetGift.price.toFixed(2)} GRAM</span></div>
          ) : (
            <><div className="plus-circle empty">+</div><span className="box-title">Выберите цель</span><span className="box-sub">Или пресет ниже</span></>
          )}
        </div>
      </div>

      <div className="fast-spin-row" onClick={() => setIsFastSpin(!isFastSpin)}>
        <div className={`toggle-switch ${isFastSpin ? 'on' : ''}`}><div className="toggle-knob"></div></div>
        <span className="fast-spin-text">⚡ Быстрое вращение</span>
      </div>

      <div className="upgrade-quick-buttons">
        <button onClick={() => applyMultiplier(2)}>x2</button>
        <button onClick={() => applyMultiplier(4)}>x4</button>
        <button onClick={() => applyMultiplier(10)}>x10</button>
        <button onClick={() => applyChance(35)}>35%</button>
        <button onClick={() => applyChance(55)}>55%</button>
        <button onClick={() => applyChance(75)}>75%</button>
      </div>

      <button className={`upgrade-start-btn ${selectedGift && targetGift ? 'active' : ''}`} onClick={startGame} disabled={isSpinning || !selectedGift || !targetGift}>
        {isSpinning ? 'Улучшаем...' : 'Выберите подарки для улучшения'}
      </button>

      {showInventory && (
        <div className="bottom-sheet-overlay" onClick={() => setShowInventory(false)}>
          <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-header"><h3>Выберите подарок</h3><button className="close-sheet" onClick={() => setShowInventory(false)}>✕</button></div>
            <div className="inventory-list-modal">
              {gifts.map(g => (
                <div key={g.id} className="inv-item-row" onClick={() => handleSelectGift(g)}>
                  <div className="inv-img">{g.image ? <img src={g.image} /> : '🎁'}</div>
                  <div className="inv-info"><span>{g.name}</span><span className="price">{g.price} GRAM</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showTargets && (
        <div className="bottom-sheet-overlay" onClick={() => setShowTargets(false)}>
          <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-header"><h3>Выберите цель</h3><button className="close-sheet" onClick={() => setShowTargets(false)}>✕</button></div>
            <div className="inventory-list-modal">
              {gifts.map(g => (
                <div key={g.id} className="inv-item-row" onClick={() => handleSelectTarget(g)}>
                  <div className="inv-img">{g.image ? <img src={g.image} /> : '🎁'}</div>
                  <div className="inv-info"><span>{g.name}</span><span className="price">{g.price} GRAM</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ================= PVP HUB =================
const PvpHub = ({ onWin, balance, setBalance }) => {
  const [phase, setPhase] = useState('waiting');
  const [time, setTime] = useState(20);
  const [iceBank, setIceBank] = useState(0);
  const [fireBank, setFireBank] = useState(0);
  const [bet, setBet] = useState('');
  const [mySide, setMySide] = useState(null);
  const [winner, setWinner] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [players, setPlayers] = useState([
    { id: 1, name: 'Ice БОТ', team: 'ice', bet: 83.31, isBot: true, avatar: '🤖' },
    { id: 2, name: 'Fire БОТ', team: 'fire', bet: 9.91, isBot: true, avatar: '👹' }
  ]);

  useEffect(() => {
    if (phase === 'waiting') {
      const t = setTimeout(() => setPhase('betting'), 2000);
      return () => clearTimeout(t);
    }
    if (phase === 'betting') {
      const botInterval = setInterval(() => {
        const isIce = Math.random() > 0.5;
        const amount = Math.floor(Math.random() * 50) + 10;
        setPlayers(prev => [...prev, { id: Date.now(), name: `Player_${Math.floor(Math.random()*1000)}`, team: isIce ? 'ice' : 'fire', bet: amount, isBot: true, avatar: '👤' }]);
        if (isIce) setIceBank(p => p + amount); else setFireBank(p => p + amount);
      }, 1500);

      const timer = setInterval(() => {
        setTime(p => {
          if (p <= 1) {
            clearInterval(timer); clearInterval(botInterval);
            setPhase('result');
            const total = iceBank + fireBank;
            const iceWin = Math.random() * 100 < (iceBank / total) * 100;
            setWinner(iceWin ? 'ice' : 'fire');
            setTimeout(() => setShowResultModal(true), 1000);
            return 0;
          }
          return p - 1;
        });
      }, 1000);
      return () => { clearInterval(timer); clearInterval(botInterval); };
    }
  }, [phase, iceBank, fireBank]);

  const placeBet = (side) => {
    const amt = parseFloat(bet);
    if (isNaN(amt) || amt <= 0 || amt > balance) return alert('Недостаточно средств!');
    setBalance(prev => prev - amt); setMySide(side);
    setPlayers(prev => [...prev, { id: 'me', name: 'Вы', team: side, bet: amt, isBot: false, avatar: '👦' }]);
    if (side === 'ice') setIceBank(p => p + amt); else setFireBank(p => p + amt);
    onWin(amt, side, false);
  };

  const total = iceBank + fireBank;
  const icePerc = total === 0 ? 50 : Math.round((iceBank / total) * 100);
  const firePerc = total === 0 ? 50 : Math.round((fireBank / total) * 100);

  return (
    <div className="game-screen fade-in" style={{ paddingBottom: '120px' }}>
      <div className="pvp-header">
        <div className="pvp-bank ice"><span>❄️ Ice</span> <b>{iceBank.toFixed(2)}</b></div>
        <div className="pvp-timer-circle"><span>{phase === 'betting' ? time : 'VS'}</span></div>
        <div className="pvp-bank fire"><span>🔥 Fire</span> <b>{fireBank.toFixed(2)}</b></div>
      </div>

      <div className="pvp-arena-exact">
        <div className="arena-bg"></div>
        <div className="pvp-percent ice">{icePerc}%</div>
        <div className="pvp-percent fire">{firePerc}%</div>
        {phase === 'waiting' && <div className="arena-text">Ожидание игроков</div>}
        {phase === 'result' && <div className="arena-text">Победа {winner === 'ice' ? 'Ice' : 'Fire'}!</div>}
      </div>

      <div className="pvp-tabs">
        <button className={activeTab === 'all' ? 'active' : ''} onClick={() => setActiveTab('all')}>Все {players.length}</button>
        <button className={activeTab === 'ice' ? 'active' : ''} onClick={() => setActiveTab('ice')}>❄️ Ice {players.filter(p=>p.team==='ice').length}</button>
        <button className={activeTab === 'fire' ? 'active' : ''} onClick={() => setActiveTab('fire')}>🔥 Fire {players.filter(p=>p.team==='fire').length}</button>
      </div>

      <div className="pvp-player-list">
        {players.filter(p => activeTab === 'all' || p.team === activeTab).map(p => (
          <div key={p.id} className="pvp-player-row glass">
            <div className="avatar">{p.avatar}</div>
            <div className="info">
              <div className="name">{p.name} <span className="tag">{p.isBot ? 'БОТ' : 'ВЫ'}</span></div>
              <div className="perc">{((p.bet / (p.team === 'ice' ? iceBank : fireBank)) * 100).toFixed(1)}% команды {p.team}</div>
            </div>
            <div className="bet-val">💎 {p.bet.toFixed(2)}</div>
          </div>
        ))}
      </div>

      <div className="pvp-bottom-panel">
        <div className="input-row">
          <button className="icon-btn">🎁</button>
          <input type="number" placeholder="0.17" value={bet} onChange={(e) => setBet(e.target.value)} disabled={mySide !== null || phase !== 'betting'} />
        </div>
        <div className="btn-row">
          <button className="btn-ice" onClick={() => placeBet('ice')} disabled={mySide !== null || phase !== 'betting'}>❄️ За Ice</button>
          <button className="btn-fire" onClick={() => placeBet('fire')} disabled={mySide !== null || phase !== 'betting'}>🔥 За Fire</button>
        </div>
      </div>

      {showResultModal && (
        <div className="pvp-modal-overlay">
          <div className="pvp-modal">
            <div className="modal-header">
              <div className={`modal-icon ${winner}`}>{winner === 'ice' ? '❄️' : '🔥'}</div>
              <div className="modal-title">Победа {winner === 'ice' ? 'Ice' : 'Fire'}!</div>
              <button className="close-modal" onClick={() => { setShowResultModal(false); window.location.reload(); }}>✕</button>
            </div>
            <div className="modal-stats">
              <div className="stat ice">❄️ Ice <span>ПОРАЖЕНИЕ</span> <b>6.76</b></div>
              <div className="stat fire">🔥 Fire <span>ПОБЕДА</span> <b>128.02</b></div>
            </div>
            <div className="payouts-title">Выплаты <span>9 победителей</span></div>
            <div className="payouts-list">
              <div className="payout-row"><div className="avatar">👹</div><div className="name">Fire БОТ<br/><small>66.7%</small></div><div className="val">💎 4.05</div><div className="profit">+4.05</div></div>
              <div className="payout-row"><div className="avatar">👤</div><div className="name">Dreamy Titan<br/><small>30.4%</small></div><div className="val">💎 1.85</div><div className="profit">+1.85</div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ================= ГЛАВНЫЙ КОМПОНЕНТ =================
const App = () => {
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('isAdmin') === 'true');
  const [clickCount, setClickCount] = useState(0);
  const [balance, setBalance] = useState(() => JSON.parse(localStorage.getItem('balance') || '0.000'));
  const [activeGame, setActiveGame] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('history') || '[]'));
  const [weather, setWeather] = useState(1);
  const [showGiftModal, setShowGiftModal] = useState(false);

  // АДМИН ДАННЫЕ
  const [gifts, setGifts] = useState(() => JSON.parse(localStorage.getItem('gifts') || '[]'));
  const [cases, setCases] = useState(() => JSON.parse(localStorage.getItem('cases') || '[]'));
  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftPrice, setNewGiftPrice] = useState('');
  const [newGiftImage, setNewGiftImage] = useState('');
  const [newCaseName, setNewCaseName] = useState('');
  const [newCasePrice, setNewCasePrice] = useState('');
  const [newCaseImage, setNewCaseImage] = useState('');

  useEffect(() => {
    localStorage.setItem('balance', JSON.stringify(balance));
    localStorage.setItem('gifts', JSON.stringify(gifts));
    localStorage.setItem('cases', JSON.stringify(cases));
    localStorage.setItem('history', JSON.stringify(history));
  }, [balance, gifts, cases, history]);

  useEffect(() => {
    const t = setInterval(() => setWeather(p => p === 3 ? 1 : p + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const addLog = (game, bet, result, win) => {
    setHistory(prev => [{ id: Date.now(), game, bet, result, win }, ...prev].slice(0, 10));
  };

  const handleAvatarClick = () => {
    const nc = clickCount + 1; setClickCount(nc);
    if (nc >= 5) {
      const pwd = prompt("Введите пароль:");
      if (pwd === 'burmalbba') { setIsAdmin(true); localStorage.setItem('isAdmin', 'true'); alert('Админка активирована!'); }
      setClickCount(0);
    }
    setTimeout(() => setClickCount(0), 3000);
  };

  const createGift = () => {
    if (!newGiftName || !newGiftPrice) return alert('Заполните имя и цену');
    setGifts(prev => [...prev, { id: 'g' + Date.now(), name: newGiftName, price: parseFloat(newGiftPrice), image: newGiftImage }]);
    setNewGiftName(''); setNewGiftPrice(''); setNewGiftImage('');
  };

  const createCase = () => {
    if (!newCaseName || !newCasePrice) return alert('Заполните имя и цену');
    setCases(prev => [...prev, { id: 'c' + Date.now(), name: newCaseName, price: parseFloat(newCasePrice), image: newCaseImage, items: [] }]);
    setNewCaseName(''); setNewCasePrice(''); setNewCaseImage('');
  };

  return (
    <div className="app-wrapper">
      <SnowCanvas intensity={weather} />
      
      <header className="app-header glass">
        <div className="user-info">
          <div className="avatar" onClick={handleAvatarClick}></div>
          <div className="username">{isAdmin ? 'Admin' : 'User'}</div>
        </div>
        <div className="balance-info">💎 {balance.toFixed(2)}</div>
      </header>

      <main className="app-content">
        {activeGame === 'plinko' && <PlinkoGame balance={balance} setBalance={setBalance} onWin={addLog} />}
        {activeGame === 'upgrade' && <UpgradeGame balance={balance} setBalance={setBalance} onWin={addLog} gifts={gifts} />}
        {activeGame === 'pvp' && <PvpHub balance={balance} setBalance={setBalance} onWin={addLog} />}
        
        {!activeGame && activeTab === 'home' && (
          <div className="screen fade-in">
            <div className="live-ticker glass">
              <span className="live-dot"></span> Live
              <div className="live-scroll">
                {history.length > 0 ? history.map((h, i) => <span key={i} className="live-item">{h.game} {h.result}</span>) : <span className="live-item">Ожидание игроков...</span>}
              </div>
            </div>

            <h3 className="section-title">Игры</h3>
            <div className="modes-grid">
              <div className="mode-card glass" onClick={() => setActiveGame('pvp')}><span className="mode-name">PvP Hub</span><span className="mode-desc">Fire vs Ice</span></div>
              <div className="mode-card glass" onClick={() => setActiveGame('plinko')}><span className="mode-name">Plinko</span><span className="mode-desc">Физика шарика</span></div>
              <div className="mode-card glass" onClick={() => setActiveGame('upgrade')}><span className="mode-name">Upgrade</span><span className="mode-desc">Шанс и Колесо</span></div>
              <div className="mode-card glass" onClick={() => alert('Скоро')}><span className="mode-name">Mines</span><span className="mode-desc">Найди алмазы</span></div>
            </div>
          </div>
        )}

        {!activeGame && activeTab === 'admin' && isAdmin && (
          <div className="screen fade-in">
            <h2 className="section-title" style={{color: '#ffd700'}}>Админка</h2>
            <div className="admin-section glass">
              <h3>Создать подарок</h3>
              <input type="text" placeholder="Название" value={newGiftName} onChange={e => setNewGiftName(e.target.value)} />
              <input type="number" placeholder="Цена" value={newGiftPrice} onChange={e => setNewGiftPrice(e.target.value)} />
              <input type="text" placeholder="Ссылка на картинку" value={newGiftImage} onChange={e => setNewGiftImage(e.target.value)} />
              <button className="btn-primary" onClick={createGift}>Добавить</button>
            </div>
            <div className="admin-section glass">
              <h3>Создать кейс</h3>
              <input type="text" placeholder="Название" value={newCaseName} onChange={e => setNewCaseName(e.target.value)} />
              <input type="number" placeholder="Цена" value={newCasePrice} onChange={e => setNewCasePrice(e.target.value)} />
              <input type="text" placeholder="Ссылка на картинку" value={newCaseImage} onChange={e => setNewCaseImage(e.target.value)} />
              <button className="btn-primary" onClick={createCase}>Создать</button>
            </div>
            <button className="btn-primary" style={{background: '#ff3b30', marginTop: '20px'}} onClick={() => { setIsAdmin(false); localStorage.removeItem('isAdmin'); setActiveTab('home'); }}>Выйти</button>
          </div>
        )}
      </main>

      {activeGame && <button className="back-btn floating" onClick={() => setActiveGame(null)}>← Назад</button>}

      <nav className="bottom-nav glass">
        <button className={activeTab === 'inventory' ? 'active' : ''} onClick={() => { setActiveTab('inventory'); setActiveGame(null); }}><div className="nav-icon"></div> <span>Инвентарь</span></button>
        <button className={activeTab === 'invite' ? 'active' : ''} onClick={() => alert('Скоро!')}><div className="nav-icon"></div> <span>Пригласить</span></button>
        <button className={activeTab === 'home' ? 'active' : ''} onClick={() => { setActiveTab('home'); setActiveGame(null); }}><div className="nav-icon"></div> <span>Главная</span></button>
        <button className={activeTab === 'rating' ? 'active' : ''} onClick={() => alert('Скоро!')}><div className="nav-icon"></div> <span>Рейтинг</span></button>
        <button className={activeTab === 'tasks' ? 'active' : ''} onClick={() => alert('Скоро!')}><div className="nav-icon"></div> <span>Награды</span><div className="nav-badge">7</div></button>
        {isAdmin && <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => { setActiveTab('admin'); setActiveGame(null); }}><div className="nav-icon"></div> <span>Админ</span></button>}
      </nav>
    </div>
  );
};

export default App;

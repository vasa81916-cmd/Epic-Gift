import React, { useState, useEffect, useRef } from 'react';

const STORAGE_KEY = 'epic_gift_winter_react_v1';
const SECRET_CODE = 'burmalbba';

function getInitialState() {
  return {
    activeUserId: 'u_main',
    adminUnlocked: false,
    users: [
      { id: 'u_main', name: 'Player', avatar: '', balance: 0, inventory: [] }
    ],
    nfts: [],
    cases: [],
    liveDrops: [],
    stats: {
      totalOpened: 0,
      historySeries: [0]
    }
  };
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function renderMediaContent(media, fallback = '💎', imgStyle = {}) {
  if (media && (media.startsWith('data:') || media.startsWith('http'))) {
    return <img src={media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', ...imgStyle }} />;
  }
  return <span>{media || fallback}</span>;
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getInitialState();
      const parsed = JSON.parse(raw);
      return parsed?.users?.length ? parsed : getInitialState();
    } catch {
      return getInitialState();
    }
  });

  const [tab, setTab] = useState('home');
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [activeGame, setActiveGame] = useState(null);
  const [toast, setToast] = useState('');
  const [snowStage, setSnowStage] = useState(1);

  const [avatarTaps, setAvatarTaps] = useState(0);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const tapTimerRef = useRef(null);
  const avatarFileRef = useRef(null);

  const liveBtnRef = useRef(null);
  const liveSpring = useRef({ scale: 1, vel: 0, target: 1 });
  const snowCanvasRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 2700);
  };

  const activeUser = state.users.find((u) => u.id === state.activeUserId) || state.users[0];

  useEffect(() => {
    const canvas = snowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let pointer = { x: 0, y: 0, active: false };
    const onMove = (e) => { pointer = { x: e.clientX, y: e.clientY, active: true }; };
    const onLeave = () => { pointer.active = false; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerleave', onLeave);

    const flakes = Array.from({ length: 450 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight - window.innerHeight,
      vx: (Math.random() - 0.5) * 20,
      vy: 30 + Math.random() * 65,
      r: 1.4 + Math.random() * 2.8,
      alpha: 0.38 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      sway: 1.2 + Math.random() * 2.3
    }));

    let elapsed = 0;
    let last = performance.now();
    let rafId = 0;
    let lastStage = 1;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const sp = liveSpring.current;
      const force = (sp.target - sp.scale) * 260;
      sp.vel = (sp.vel + force * dt) * Math.exp(-14 * dt);
      sp.scale += sp.vel * dt;
      if (liveBtnRef.current) {
        liveBtnRef.current.style.transform = `scale(${sp.scale.toFixed(4)})`;
      }

      const st = elapsed < 60 ? 1 : elapsed < 180 ? 2 : 3;
      if (st !== lastStage) {
        lastStage = st;
        setSnowStage(st);
      }

      const activeCount = st === 1 ? 85 : st === 2 ? 220 : 450;
      const speedMult = st === 1 ? 0.75 : st === 2 ? 1.15 : 1.75;
      const wind = Math.sin(elapsed * 0.45) * (st * 18);

      const colliders = Array.from(document.querySelectorAll('[data-snow-collider]')).map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width };
      });

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < activeCount; i++) {
        const f = flakes[i];
        f.phase += f.sway * dt;
        let vx = f.vx + wind + Math.sin(f.phase) * (14 + st * 6);
        let vy = f.vy * speedMult;

        if (pointer.active) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 75 && dist > 1) {
            const push = ((75 - dist) / 75) * 165;
            vx += (dx / dist) * push;
            vy += (dy / dist) * push * 0.6;
          }
        }

        let nx = f.x + vx * dt;
        let ny = f.y + vy * dt;

        for (const box of colliders) {
          if (box.w > 0 && nx >= box.x && nx <= box.x + box.w && f.y <= box.y && ny >= box.y) {
            ny = box.y - 0.5;
            nx += (nx < box.x + box.w / 2 ? -22 : 22) * dt;
            break;
          }
        }

        f.x = nx < -40 ? canvas.width + 30 : nx > canvas.width + 40 ? -30 : nx;
        f.y = ny;
        if (f.y > canvas.height + 10) {
          f.y = -15;
          f.x = Math.random() * canvas.width;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 248, 255, ${f.alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const handleAvatarTap = () => {
    clearTimeout(tapTimerRef.current);
    const next = avatarTaps + 1;
    if (next >= 10) {
      setAvatarTaps(0);
      setCodeInput('');
      setShowCodeModal(true);
    } else {
      setAvatarTaps(next);
      tapTimerRef.current = setTimeout(() => setAvatarTaps(0), 2500);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    if (!dataUrl) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === activeUser.id ? { ...u, avatar: dataUrl } : u))
    }));
    notify('🖼 Аватарка загружена из галереи!');
  };

  const submitSecretCode = (e) => {
    e.preventDefault();
    if (codeInput.trim() === SECRET_CODE) {
      setState((prev) => ({ ...prev, adminUnlocked: true }));
      setShowCodeModal(false);
      setTab('admin');
      notify('🔓 Админка открыта и добавлена в меню!');
    } else {
      notify('❌ Неверный код');
    }
  };

  const updateBalance = (userId, delta) => {
    setState((prev) => {
      const users = prev.users.map((u) =>
        u.id === userId ? { ...u, balance: Math.max(0, Number((u.balance + delta).toFixed(2))) } : u
      );
      const sum = users.reduce((s, u) => s + u.balance, 0);
      return {
        ...prev,
        users,
        stats: { ...prev.stats, historySeries: [...prev.stats.historySeries, sum] }
      };
    });
  };

  return (
    <>
      <div className="winter-sky" aria-hidden="true">
        <div className="aurora aurora-1" />
        <div className="aurora aurora-2" />
        <div className="aurora aurora-3" />
        <div className="frost-vignette" />
      </div>
      <canvas ref={snowCanvasRef} className="snow-canvas" aria-hidden="true" />

      <div className="app-shell">
        <header className="top-bar glass-card" data-snow-collider>
          <div className="user-pill">
            <div className="avatar-ring" onClick={handleAvatarTap} title="Аватар">
              {activeUser.avatar ? (
                <img src={activeUser.avatar} alt="" />
              ) : (
                <span>{activeUser.name.charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="user-meta">
              <div className="user-label-row">
                <span className="user-label">{activeUser.name}</span>
                <button
                  type="button"
                  className="avatar-edit-mini"
                  onClick={() => avatarFileRef.current?.click()}
                >
                  📷 Галерея
                </button>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </div>
              <div className="balance-row">
                <span className="gem-icon">❖</span>
                <strong>{activeUser.balance.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <button
            ref={liveBtnRef}
            type="button"
            className="live-pulse-btn"
            onPointerDown={() => { liveSpring.current.target = 1.24; liveSpring.current.vel += 4.2; }}
            onPointerUp={() => { liveSpring.current.target = 1.0; liveSpring.current.vel -= 1.6; }}
            onPointerLeave={() => { liveSpring.current.target = 1.0; }}
            onClick={() =>
              notify(
                `🟢 LIVE • ${snowStage === 1 ? 'Слабый снег' : snowStage === 2 ? 'Средний снегопад' : 'Метель'}`
              )
            }
          >
            <span className="pulse-dot" />
            <span>LIVE</span>
            <small>{snowStage === 1 ? '❄ 1x' : snowStage === 2 ? '❄ 2x' : '🌨 3x'}</small>
          </button>
        </header>

        <section className="live-strip glass-card" data-snow-collider>
          <div className="live-tag">
            <span className="live-indicator" />
            <span>Live</span>
          </div>
          <div className="live-track">
            {state.liveDrops.length === 0 ? (
              <div className="live-empty-hint">Пока пусто — ждём первых открытий ❄</div>
            ) : (
              state.liveDrops.slice(0, 15).map((d, i) => (
                <div key={i} className="live-drop-chip" style={{ background: d.bg }}>
                  {renderMediaContent(d.media, '💎')}
                </div>
              ))
            )}
          </div>
        </section>

        {tab === 'home' && (
          <div>
            <div className="section-header">
              <h2>Зимние кейсы</h2>
              <span className="pill-count">{state.cases.length}</span>
            </div>

            <div className="cases-grid">
              {state.cases.length === 0 ? (
                <div className="empty-state-box">
                  <h3>❄️ Кейсов пока нет</h3>
                  <p>Здесь появятся созданные кейсы с уникальными NFT.</p>
                </div>
              ) : (
                state.cases.map((c) => (
                  <article
                    key={c.id}
                    className="case-card"
                    style={{ background: c.bg }}
                    data-snow-collider
                    onClick={() => { setActiveCaseId(c.id); setTab('case_open'); }}
                  >
                    <div className="case-media">{renderMediaContent(c.media, '🎁')}</div>
                    <h4>{c.name}</h4>
                    <div className="case-price-tag">
                      {Number(c.price) <= 0 ? '🎁 БЕСПЛАТНО' : `❖ ${Number(c.price).toFixed(2)}`}
                    </div>
                  </article>
                ))
              )}
            </div>

            <div className="section-header" style={{ marginTop: 18 }}>
              <h2>Игровые режимы</h2>
              <span className="pill-count">Frost Engine</span>
            </div>

            <div className="hero-cards">
              <article className="mode-banner banner-rocket" data-snow-collider onClick={() => { setActiveGame('crash'); setTab('game'); }}>
                <div className="banner-badge">🔥 ХИТ</div>
                <h3>🚀 РАКЕТКА</h3>
                <p style={{ fontSize: 12 }}>Лови северный множитель до 100x</p>
              </article>

              <article className="mode-banner banner-pvp" data-snow-collider onClick={() => { setActiveGame('pvp'); setTab('game'); }}>
                <div className="banner-badge">⚡ NEW</div>
                <h3>⚔️ PVP HUB</h3>
                <p style={{ fontSize: 12 }}>2 стороны Ice vs Fire • Таймер 20 сек</p>
              </article>

              <article className="mode-banner banner-playhub" data-snow-collider onClick={() => setTab('hub')}>
                <div className="banner-badge">🎮 ВСЕ ИГРЫ</div>
                <h3>❄️ PLAY HUB</h3>
                <p style={{ fontSize: 12 }}>Upgrade, Plinko, Mines, Spins, Dice, Крафт</p>
              </article>
            </div>
          </div>
        )}

        {tab === 'hub' && (
          <div>
            <div className="section-header">
              <h2>Play Hub</h2>
              <button className="back-mini-btn" onClick={() => setTab('home')}>← Назад</button>
            </div>
            <div className="hub-grid">
              <div className="hub-tile tile-upgrade" onClick={() => { setActiveGame('upgrade'); setTab('game'); }}>
                <h3>⚡ Улучшение</h3><p style={{ fontSize: 12 }}>Прокачай NFT</p>
              </div>
              <div className="hub-tile tile-mines" onClick={() => { setActiveGame('mines'); setTab('game'); }}>
                <h3>💣 Mines</h3><p style={{ fontSize: 12 }}>Поле 5×5</p>
              </div>
              <div className="hub-tile tile-spins" onClick={() => { setActiveGame('spins'); setTab('game'); }}>
                <h3>🎰 Spins</h3><p style={{ fontSize: 12 }}>Барабан 5×5</p>
              </div>
              <div className="hub-tile tile-plinko" onClick={() => { setActiveGame('plinko'); setTab('game'); }}>
                <h3>🟣 Plinko</h3><p style={{ fontSize: 12 }}>Физика пинов</p>
              </div>
              <div className="hub-tile tile-dice" onClick={() => { setActiveGame('dice'); setTab('game'); }}>
                <h3>🎲 Dice</h3><p style={{ fontSize: 12 }}>Больше / Меньше</p>
              </div>
              <div className="hub-tile tile-craft" onClick={() => { setActiveGame('craft'); setTab('game'); }}>
                <h3>🔮 Крафт</h3><p style={{ fontSize: 12 }}>До 10 слотов</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'inventory' && (
          <div>
            <div className="section-header">
              <h2>Инвентарь NFT</h2>
              <span className="pill-count">{activeUser.inventory.length}</span>
            </div>
            <div className="nft-grid">
              {activeUser.inventory.length === 0 ? (
                <div className="empty-state-box"><h3>Инвентарь пуст</h3><p>Выбивай NFT из кейсов и продавай за GRAM.</p></div>
              ) : (
                activeUser.inventory.map((item, idx) => (
                  <div key={idx} className="nft-card" style={{ background: item.bg }}>
                    <span className="pill-count" style={{ marginBottom: 6 }}>{item.rarity}</span>
                    <div className="case-media">{renderMediaContent(item.media, '💎')}</div>
                    <h4>{item.name}</h4>
                    <button
                      className="case-price-tag"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          users: prev.users.map((u) =>
                            u.id === activeUser.id
                              ? {
                                  ...u,
                                  balance: Number((u.balance + Number(item.price)).toFixed(2)),
                                  inventory: u.inventory.filter((_, i) => i !== idx)
                                }
                              : u
                          )
                        }));
                        notify(`💰 Продано за +${item.price} GRAM`);
                      }}
                    >
                      Продать за ❖ {Number(item.price).toFixed(2)}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'rating' && (
          <div>
            <div className="section-header">
              <h2>Рейтинг игроков</h2>
              <span className="pill-count">Топ GRAM</span>
            </div>
            {[...state.users]
              .sort((a, b) => b.balance - a.balance)
              .map((u, idx) => (
                <div key={u.id} className="mini-item-row" style={{ padding: '12px 14px' }}>
                  <span><strong>#{idx + 1} {u.name}</strong> ({u.inventory.length} NFT)</span>
                  <span>❖ <strong>{u.balance.toFixed(2)}</strong></span>
                </div>
              ))}
          </div>
        )}

        {tab === 'case_open' && (
          <CaseOpenView
            caseObj={state.cases.find((c) => c.id === activeCaseId)}
            nfts={state.nfts}
            activeUser={activeUser}
            onBack={() => setTab('home')}
            onWin={(wonNft, cost) => {
              setState((prev) => {
                const users = prev.users.map((u) =>
                  u.id === activeUser.id
                    ? {
                        ...u,
                        balance: Number((u.balance - cost).toFixed(2)),
                        inventory: [wonNft, ...u.inventory]
                      }
                    : u
                );
                const sum = users.reduce((s, u) => s + u.balance, 0);
                return {
                  ...prev,
                  users,
                  liveDrops: [{ userName: activeUser.name, nftName: wonNft.name, bg: wonNft.bg, media: wonNft.media }, ...prev.liveDrops],
                  stats: { totalOpened: prev.stats.totalOpened + 1, historySeries: [...prev.stats.historySeries, sum] }
                };
              });
              notify(`🎉 Выпал NFT: ${wonNft.name}!`);
            }}
            notify={notify}
          />
        )}

        {tab === 'game' && (
          <GameView
            game={activeGame}
            activeUser={activeUser}
            onBack={() => setTab('home')}
            onBalanceDelta={(delta) => updateBalance(activeUser.id, delta)}
            notify={notify}
          />
        )}

        {tab === 'admin' && state.adminUnlocked && (
          <AdminView
            state={state}
            setState={setState}
            activeUser={activeUser}
            updateBalance={updateBalance}
            notify={notify}
            onExit={() => setTab('home')}
          />
        )}

        <nav className={`bottom-nav glass-card ${state.adminUnlocked ? 'cols-5' : 'cols-4'}`}>
          <button className={`nav-item ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>
            <span className="nav-ico">📦</span><span>Инвентарь</span>
          </button>
          <button className={`nav-item ${tab === 'hub' ? 'active' : ''}`} onClick={() => setTab('hub')}>
            <span className="nav-ico">🎮</span><span>Игры</span>
          </button>
          <button className={`nav-item ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
            <span className="nav-ico">🏠</span><span>Главная</span>
          </button>
          <button className={`nav-item ${tab === 'rating' ? 'active' : ''}`} onClick={() => setTab('rating')}>
            <span className="nav-ico">🏆</span><span>Рейтинг</span>
          </button>
          {state.adminUnlocked && (
            <button className={`nav-item ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>
              <span className="nav-ico">⚙️</span><span>Админка</span>
            </button>
          )}
        </nav>
      </div>

      {showCodeModal && (
        <div className="secret-modal-backdrop" onClick={() => setShowCodeModal(false)}>
          <form className="secret-modal-card glass-card" onClick={(e) => e.stopPropagation()} onSubmit={submitSecretCode}>
            <h3 style={{ marginBottom: 8 }}>🔐 Введите код</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
              Доступ к админке создания кейсов и NFT
            </p>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Введите код..."
              autoFocus
              style={{ marginBottom: 10 }}
            />
            <div className="btn-row">
              <button type="button" className="secondary-btn" onClick={() => setShowCodeModal(false)}>Отмена</button>
              <button type="submit" className="primary-aurora-btn">Подтвердить</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}
    </>
  );
}

function CaseOpenView({ caseObj, nfts, activeUser, onBack, onWin, notify }) {
  const [strip, setStrip] = useState([]);
  const [offset, setOffset] = useState(0);
  const [spinning, setSpinning] = useState(false);

  if (!caseObj) return null;
  const pool = caseObj.nftIds.map((id) => nfts.find((n) => n.id === id)).filter(Boolean);
  const cost = Math.max(0, Number(caseObj.price) || 0);

  const spin = () => {
    if (spinning || !pool.length) return;
    if (activeUser.balance < cost) return notify('❌ Недостаточно GRAM');

    const totalWeight = pool.reduce((s, item) => s + (Number(item.chance) || 1), 0);
    let r = Math.random() * totalWeight;
    let won = pool[pool.length - 1];
    for (const item of pool) {
      r -= Number(item.chance) || 1;
      if (r <= 0) { won = item; break; }
    }

    const winIndex = 23;
    const cells = Array.from({ length: 28 }, (_, i) =>
      i === winIndex ? won : pool[Math.floor(Math.random() * pool.length)]
    );

    setSpinning(true);
    setOffset(0);
    setStrip(cells);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setOffset(winIndex * 92 + 42);
      });
    });

    setTimeout(() => {
      setSpinning(false);
      onWin(won, cost);
    }, 3200);
  };

  return (
    <div className="game-stage glass-card">
      <div className="section-header">
        <h2>{caseObj.name}</h2>
        <button className="back-mini-btn" onClick={onBack}>← Назад</button>
      </div>
      <div className="roulette-strip">
        <div className="roulette-pointer" />
        <div
          className="roulette-track"
          style={{
            transform: `translateX(-${offset}px)`,
            transition: offset ? 'transform 3.1s cubic-bezier(0.12, 0.85, 0.2, 1)' : 'none'
          }}
        >
          {(strip.length ? strip : pool).map((item, idx) => (
            <div key={idx} className="roulette-cell" style={{ background: item.bg }}>
              <div style={{ height: 42, display: 'grid', placeItems: 'center', fontSize: 24 }}>
                {renderMediaContent(item.media, '💎', { width: 38, height: 38, borderRadius: 8 })}
              </div>
              <strong>{item.name}</strong>
            </div>
          ))}
        </div>
      </div>

      <button className="primary-aurora-btn" disabled={spinning} onClick={spin}>
        {cost === 0 ? 'Открыть бесплатно' : `Открыть за ❖ ${cost.toFixed(2)}`}
      </button>

      <div className="nft-grid" style={{ marginTop: 12 }}>
        {pool.map((n) => (
          <div key={n.id} className="nft-card" style={{ background: n.bg }}>
            <span className="pill-count">{n.rarity} • {n.chance}%</span>
            <strong style={{ marginTop: 6 }}>{n.name}</strong>
            <small>❖ {n.price}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminView({ state, setState, activeUser, updateBalance, notify, onExit }) {
  const [nftName, setNftName] = useState('');
  const [nftRarity, setNftRarity] = useState('Epic');
  const [nftChance, setNftChance] = useState('25');
  const [nftPrice, setNftPrice] = useState('15');
  const [nftBg, setNftBg] = useState('linear-gradient(135deg, #10b981, #06b6d4)');
  const [nftMedia, setNftMedia] = useState('');

  const [caseName, setCaseName] = useState('');
  const [casePrice, setCasePrice] = useState('0');
  const [caseBg, setCaseBg] = useState('linear-gradient(135deg, #0f172a, #0284c7)');
  const [caseMedia, setCaseMedia] = useState('');
  const [selectedNfts, setSelectedNfts] = useState([]);

  const [targetUserId, setTargetUserId] = useState(activeUser.id);
  const [topupAmt, setTopupAmt] = useState('50');
  const [newUserName, setNewUserName] = useState('');
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = chartRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pts = state.stats.historySeries.slice(-20);
    if (pts.length < 2) {
      ctx.fillStyle = '#8ea7c7';
      ctx.font = '12px sans-serif';
      ctx.fillText('Пополните баланс или откройте кейс для графика', 16, 75);
      return;
    }
    const maxV = Math.max(...pts, 10);
    const step = (canvas.width - 30) / (pts.length - 1);
    ctx.beginPath();
    pts.forEach((v, i) => {
      const x = 15 + i * step;
      const y = canvas.height - 16 - (v / maxV) * (canvas.height - 32);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#22e58b';
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [state.stats.historySeries]);

  const handleCreateNft = (e) => {
    e.preventDefault();
    if (!nftName.trim()) return;
    const newNft = {
      id: 'nft_' + Date.now(),
      name: nftName.trim(),
      rarity: nftRarity,
      chance: parseFloat(nftChance) || 10,
      price: parseFloat(nftPrice) || 5,
      bg: nftBg,
      media: nftMedia || '💎'
    };
    setState((prev) => ({ ...prev, nfts: [...prev.nfts, newNft] }));
    setSelectedNfts((prev) => [...prev, newNft.id]);
    setNftName('');
    setNftMedia('');
    notify(`✨ NFT «${newNft.name}» создан!`);
  };

  const handleCreateCase = (e) => {
    e.preventDefault();
    if (!caseName.trim()) return;
    const pool = selectedNfts.length ? selectedNfts : state.nfts.map((n) => n.id);
    if (!pool.length) return notify('⚠️ Сначала создай хотя бы 1 NFT');

    const newCase = {
      id: 'case_' + Date.now(),
      name: caseName.trim(),
      price: Math.max(0, parseFloat(casePrice) || 0),
      bg: caseBg,
      media: caseMedia || '🎁',
      nftIds: pool
    };
    setState((prev) => ({ ...prev, cases: [...prev.cases, newCase] }));
    setCaseName('');
    setCaseMedia('');
    notify(`🎁 Кейс «${newCase.name}» создан!`);
  };

  return (
    <div>
      <div className="section-header">
        <h2>⚙️ Админка</h2>
        <button className="back-mini-btn" onClick={onExit}>На главную</button>
      </div>

      <div className="admin-card glass-card">
        <h3>📊 Графика экономики</h3>
        <div className="admin-stats-row">
          <div className="stat-box"><span>Кейсы</span><strong>{state.cases.length}</strong></div>
          <div className="stat-box"><span>NFT</span><strong>{state.nfts.length}</strong></div>
          <div className="stat-box"><span>Открытий</span><strong>{state.stats.totalOpened}</strong></div>
        </div>
        <canvas ref={chartRef} width="360" height="145" className="admin-chart" />
      </div>

      <div className="admin-card glass-card">
        <h3>💎 Балансы и игроки</h3>
        <div className="form-grid">
          <label>
            <span>Игрок</span>
            <select value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)}>
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} (❖ {u.balance.toFixed(2)})</option>
              ))}
            </select>
          </label>
          <label>
            <span>Сумма GRAM</span>
            <input type="number" value={topupAmt} onChange={(e) => setTopupAmt(e.target.value)} />
          </label>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="primary-aurora-btn"
            onClick={() => {
              const v = parseFloat(topupAmt) || 0;
              if (v > 0) { updateBalance(targetUserId, v); notify(`✅ Пополнено +${v} GRAM`); }
            }}
          >
            + Пополнить
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              setState((prev) => ({ ...prev, activeUserId: targetUserId }));
              notify('👤 Профиль переключён');
            }}
          >
            Играть за него
          </button>
        </div>

        <div className="form-grid" style={{ marginTop: 10 }}>
          <input
            type="text"
            placeholder="Новый игрок..."
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
          />
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              if (!newUserName.trim()) return;
              const id = 'u_' + Date.now();
              setState((prev) => ({
                ...prev,
                activeUserId: id,
                users: [...prev.users, { id, name: newUserName.trim(), avatar: '', balance: 0, inventory: [] }]
              }));
              setTargetUserId(id);
              setNewUserName('');
              notify('✅ Новый пользователь создан');
            }}
          >
            + Добавить игрока
          </button>
        </div>
      </div>

      <form className="admin-card glass-card" onSubmit={handleCreateNft}>
        <h3>✨ Создать NFT</h3>
        <div className="form-grid">
          <label>
            <span>Название NFT</span>
            <input required value={nftName} onChange={(e) => setNftName(e.target.value)} placeholder="Crystal Heart" />
          </label>
          <label>
            <span>Редкость</span>
            <select value={nftRarity} onChange={(e) => setNftRarity(e.target.value)}>
              <option value="Common">Common</option>
              <option value="Rare">Rare</option>
              <option value="Epic">Epic</option>
              <option value="Legendary">Legendary</option>
              <option value="Mythic">Mythic</option>
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            <span>Шанс (%)</span>
            <input type="number" step="0.1" value={nftChance} onChange={(e) => setNftChance(e.target.value)} />
          </label>
          <label>
            <span>Цена NFT (GRAM)</span>
            <input type="number" step="0.1" value={nftPrice} onChange={(e) => setNftPrice(e.target.value)} />
          </label>
        </div>

        <div className="form-grid">
          <label>
            <span>Фон NFT</span>
            <select value={nftBg} onChange={(e) => setNftBg(e.target.value)}>
              <option value="linear-gradient(135deg, #10b981, #06b6d4)">Северное сияние</option>
              <option value="linear-gradient(135deg, #0ea5e9, #3b82f6)">Ледяной сапфир</option>
              <option value="linear-gradient(135deg, #8b5cf6, #ec4899)">Неоновый аметист</option>
              <option value="linear-gradient(135deg, #f59e0b, #ef4444)">Золотой закат</option>
            </select>
          </label>
          <label>
            <span>Фото из галереи</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => setNftMedia(await readFileAsDataUrl(e.target.files?.[0]))}
            />
          </label>
        </div>

        <button type="submit" className="primary-aurora-btn">Создать NFT</button>

        {state.nfts.map((n) => (
          <div key={n.id} className="mini-item-row">
            <span><strong>{n.name}</strong> • {n.chance}% • ❖ {n.price}</span>
            <button
              type="button"
              className="danger-btn"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  nfts: prev.nfts.filter((x) => x.id !== n.id),
                  cases: prev.cases.map((c) => ({ ...c, nftIds: c.nftIds.filter((id) => id !== n.id) }))
                }))
              }
            >
              ✕
            </button>
          </div>
        ))}
      </form>

      <form className="admin-card glass-card" onSubmit={handleCreateCase}>
        <h3>🎁 Создать Кейс</h3>
        <div className="form-grid">
          <label>
            <span>Название кейса</span>
            <input required value={caseName} onChange={(e) => setCaseName(e.target.value)} placeholder="Winter Box" />
          </label>
          <label>
            <span>Цена (0 = бесплатно)</span>
            <input type="number" step="0.1" min="0" value={casePrice} onChange={(e) => setCasePrice(e.target.value)} />
          </label>
        </div>

        <div className="form-grid">
          <label>
            <span>Фон кейса</span>
            <select value={caseBg} onChange={(e) => setCaseBg(e.target.value)}>
              <option value="linear-gradient(135deg, #0f172a, #0284c7)">Полярная ночь</option>
              <option value="linear-gradient(135deg, #064e3b, #10b981)">Изумрудная аврора</option>
              <option value="linear-gradient(135deg, #311042, #9333ea)">Мистический лёд</option>
              <option value="linear-gradient(135deg, #451a03, #f59e0b)">Королевский янтарь</option>
            </select>
          </label>
          <label>
            <span>Фото кейса из галереи</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => setCaseMedia(await readFileAsDataUrl(e.target.files?.[0]))}
            />
          </label>
        </div>

        <div className="checkbox-chips">
          {state.nfts.map((n) => (
            <label key={n.id} className="chip-check">
              <input
                type="checkbox"
                checked={selectedNfts.includes(n.id)}
                onChange={(e) =>
                  setSelectedNfts((prev) =>
                    e.target.checked ? [...prev, n.id] : prev.filter((id) => id !== n.id)
                  )
                }
              />
              <span>{n.name} ({n.chance}%)</span>
            </label>
          ))}
        </div>

        <button type="submit" className="primary-aurora-btn">Создать Кейс</button>

        {state.cases.map((c) => (
          <div key={c.id} className="mini-item-row">
            <span><strong>{c.name}</strong> • {Number(c.price) <= 0 ? 'БЕСПЛАТНО' : `❖ ${c.price}`}</span>
            <button
              type="button"
              className="danger-btn"
              onClick={() => setState((prev) => ({ ...prev, cases: prev.cases.filter((x) => x.id !== c.id) }))}
            >
              ✕
            </button>
          </div>
        ))}
      </form>
    </div>
  );
}

function GameView({ game, activeUser, onBack, onBalanceDelta, notify }) {
  const [bet, setBet] = useState('1');
  const [side, setSide] = useState('ice');
  const [secLeft, setSecLeft] = useState(20);
  const [diceChance, setDiceChance] = useState(50);
  const plinkoCanvasRef = useRef(null);

  useEffect(() => {
    if (game !== 'pvp') return;
    const t = setInterval(() => {
      setSecLeft((s) => (s <= 1 ? 20 : s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [game]);

  useEffect(() => {
    if (game !== 'plinko') return;
    const c = plinkoCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#e2e8f0';
    for (let r = 0; r < 7; r++) {
      const cols = r + 3;
      const y = 26 + r * 26;
      for (let col = 0; col < cols; col++) {
        const x = c.width / 2 + (col - (cols - 1) / 2) * 30;
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [game]);

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - secLeft / 20);

  return (
    <div className="game-stage glass-card">
      <div className="section-header">
        <h2>{game === 'pvp' ? '⚔️ PVP Arena • 2 стороны' : `🎮 ${String(game || '').toUpperCase()}`}</h2>
        <button className="back-mini-btn" onClick={onBack}>← Выйти</button>
      </div>

      {game === 'pvp' && (
        <div>
          <div className="battle-ring-box">
            <svg className="battle-ring-svg" viewBox="0 0 86 86">
              <circle className="battle-ring-track" cx="43" cy="43" r={radius} />
              <circle
                className={`battle-ring-progress ${secLeft <= 5 ? 'urgent' : ''}`}
                cx="43"
                cy="43"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="battle-ring-text">
              <strong>{secLeft}s</strong>
              <small>РАУНД</small>
            </div>
          </div>

          <div className="arena-sides-bar">
            <div
              className="arena-side-box ice"
              onClick={() => setSide('ice')}
              style={{ cursor: 'pointer', outline: side === 'ice' ? '2px solid #38bdf8' : 'none' }}
            >
              <div style={{ fontSize: 12, fontWeight: 800 }}>❄️ Сторона Ice</div>
              <div style={{ fontSize: 16, fontWeight: 900 }}>❖ 27.50</div>
            </div>
            <div
              className="arena-side-box fire"
              onClick={() => setSide('fire')}
              style={{ cursor: 'pointer', outline: side === 'fire' ? '2px solid #f97316' : 'none' }}
            >
              <div style={{ fontSize: 12, fontWeight: 800 }}>Сторона Fire 🔥</div>
              <div style={{ fontSize: 16, fontWeight: 900 }}>❖ 31.71</div>
            </div>
          </div>

          <input
            type="number"
            value={bet}
            onChange={(e) => setBet(e.target.value)}
            style={{ margin: '12px 0' }}
          />
          <button
            className="primary-aurora-btn"
            onClick={() => {
              const b = parseFloat(bet) || 0;
              if (b <= 0 || activeUser.balance < b) return notify('❌ Недостаточно GRAM');
              onBalanceDelta(-b);
              if (Math.random() > 0.48) {
                const win = Number((b * 1.92).toFixed(2));
                onBalanceDelta(win);
                notify(`🏆 Победила сторона ${side === 'ice' ? '❄️ Ice' : '🔥 Fire'}! +${win} GRAM`);
              } else {
                notify('❄️ Победила противоположная сторона');
              }
            }}
          >
            Войти за {side === 'ice' ? '❄️ Ice' : '🔥 Fire'}
          </button>
        </div>
      )}

      {game !== 'pvp' && (
        <div style={{ textAlign: 'center' }}>
          {game === 'plinko' && (
            <canvas
              ref={plinkoCanvasRef}
              width="340"
              height="210"
              style={{ width: '100%', borderRadius: 14, marginBottom: 10, background: 'rgba(6, 12, 24, 0.45)' }}
            />
          )}
          {game === 'dice' && (
            <div style={{ marginBottom: 12 }}>
              <h3>Шанс: {diceChance}% ({(98 / diceChance).toFixed(2)}x)</h3>
              <input
                type="range"
                min="5"
                max="95"
                value={diceChance}
                onChange={(e) => setDiceChance(Number(e.target.value))}
              />
            </div>
          )}
          <input
            type="number"
            value={bet}
            onChange={(e) => setBet(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <button
            className="primary-aurora-btn"
            onClick={() => {
              const b = parseFloat(bet) || 0;
              if (b <= 0 || activeUser.balance < b) return notify('❌ Недостаточно GRAM');
              onBalanceDelta(-b);
              const winChance = game === 'dice' ? diceChance : 48;
              if (Math.random() * 100 <= winChance) {
                const mult =
                  game === 'dice'
                    ? Number((98 / diceChance).toFixed(2))
                    : Number((1.4 + Math.random() * 2.1).toFixed(2));
                const win = Number((b * mult).toFixed(2));
                onBalanceDelta(win);
                notify(`🎉 Выигрыш (${mult}x): +${win} GRAM!`);
              } else {
                notify('❄️ Не повезло в этом раунде');
              }
            }}
          >
            Сделать ставку
          </button>
        </div>
      )}
    </div>
  );
}

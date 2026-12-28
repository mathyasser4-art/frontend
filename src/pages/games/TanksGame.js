import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Play,
  Shield,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import FullscreenButton from '../../components/fullscreenButton/FullscreenButton';
import MobileNav from '../../components/mobileNav/MobileNav';
import Navbar from '../../components/navbar/Navbar';
import WorksheetPicker from '../../components/worksheetPicker/WorksheetPicker';
import { useLiveStatus } from '../../realtime/useLive';
import { generateArithmeticMcq } from '../../utils/arithmeticMcq';
import { copyText } from '../../utils/copyText';
import { getUserId, getUserName } from '../../utils/session';
import soundEffects from '../../utils/soundEffects';
import { playDefeat, playShot } from '../../utils/tones';
import { isRight, makeProblem } from './mathRacer/problems';
import { HEIGHT, MAX_TANKS, TANK_COLORS, WIDTH, createArena } from './tanks/arena';
import useTankRoom from './tanks/useTankRoom';
import './TanksGame.css';

const LEVELS = [
  { difficulty: '0', name: 'junior', bots: 1, className: 'easy' },
  { difficulty: '1', name: 'pro', bots: 2, className: 'medium' },
  { difficulty: '2', name: 'legend', bots: 3, className: 'hard' },
];
const FULL_AMMO = 3;
const REPORT_MS = 80;
const POINTS = { answer: 30, tank: 100, survivor: 200 };

const KEYS = {
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
};
const PAD = [
  ['up', ArrowUp],
  ['left', ArrowLeft],
  ['down', ArrowDown],
  ['right', ArrowRight],
];
const wayOf = (pressed) => ({
  x: Number(pressed.has('right')) - Number(pressed.has('left')),
  y: Number(pressed.has('down')) - Number(pressed.has('up')),
});

/** A sum made up on the spot, in the shape of a stored question. */
const randomQuestion = (difficulty) => {
  const { text, answer, options } = generateArithmeticMcq(difficulty, 4);
  return {
    question: text,
    typeOfAnswer: 'MCQ',
    correctAnswer: String(answer),
    wrongAnswer: options.map(String),
  };
};

/** The card that gives new ammunition for a right answer. */
function ReloadCard({ problem, feedback, onAnswer }) {
  const { t } = useTranslation();
  return (
    <div className="tanks-math-overlay">
      <div className="tanks-math-card">
        <div className="tanks-question-section">
          <div className="tanks-math-badge">
            <Target size={16} /> {t('tanks.reload')}
          </div>
          {problem.picture && <img src={problem.picture} alt="" className="tanks-question-img" />}
          {problem.rows ? (
            <table className="tanks-sum" dir="ltr">
              <tbody>
                {problem.rows.map((row, index) => (
                  // Rows never move, their place is their identity
                  // eslint-disable-next-line react/no-array-index-key
                  <tr key={index}>
                    <td className="op-cell">{row.sign}</td>
                    <td className="val-cell">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="tanks-math-text" dir="auto">
              {problem.text}
            </div>
          )}
        </div>
        <div className="tanks-answer-section">
          <div className="tanks-options-grid">
            {problem.options.map((option) => (
              <button
                key={option}
                type="button"
                className="tanks-option-btn"
                onClick={() => onAnswer(option)}
              >
                {problem.type === 'Graph' ? <img src={option} alt="" /> : option}
              </button>
            ))}
          </div>
        </div>
        {feedback && (
          <div className={`tanks-feedback-banner ${feedback}`} role="status">
            {t(`tanks.${feedback}`)}
          </div>
        )}
      </div>
    </div>
  );
}

/** menu → lobby (only with others) → playing → gameover */
function TanksGame() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isLive = useLiveStatus();

  const [stage, setStage] = useState('menu');
  const [difficulty, setDifficulty] = useState('0');
  const [worksheet, setWorksheet] = useState(() => {
    const { customQuestions, chapterName } = location.state || {};
    return customQuestions?.length ? { name: chapterName || '', questions: customQuestions } : null;
  });
  const [color, setColor] = useState(TANK_COLORS[0]);
  const [joinCode, setJoinCode] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const [ammo, setAmmo] = useState(FULL_AMMO);
  const [score, setScore] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const [isOut, setIsOut] = useState(false);
  const [problem, setProblem] = useState(null); // the open reload card
  const [feedback, setFeedback] = useState(null);
  const [ranking, setRanking] = useState([]);

  const [myId] = useState(
    () => `${getUserId() || 'tank'}-${Math.random().toString(36).slice(2, 8)}`,
  );
  const [myName] = useState(
    () => getUserName() || `Tanker ${Math.floor(100 + Math.random() * 900)}`,
  );

  const container = useRef(null);
  const canvas = useRef(null);
  const arena = useRef(null);
  const pressed = useRef(new Set());
  const aim = useRef(null);
  const questionNumber = useRef(0);
  const timers = useRef([]);
  const later = (action, ms) => timers.current.push(setTimeout(action, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const beginBattle = useCallback(
    ({ players, difficulty: level }, sendToOthers = null) => {
      arena.current = createArena({
        tanks: players,
        myId,
        onEvent: (event, data) => {
          if (event === 'fire') {
            playShot();
            if (data.id === myId) sendToOthers?.('fire', data);
          }
          if (event === 'hurt' && data.id === myId) soundEffects.playWrong();
          if (event !== 'defeated') return;
          if (data.id === myId) {
            playDefeat();
            setIsOut(true);
            setProblem(null);
            sendToOthers?.('defeated', data);
          }
          if (data.by === myId) {
            soundEffects.playCorrect();
            setScore((points) => points + POINTS.tank);
          }
        },
      });
      pressed.current.clear();
      aim.current = null;
      setDifficulty(level);
      setAmmo(FULL_AMMO);
      setScore(0);
      setHasShield(false);
      setIsOut(false);
      setProblem(null);
      setFeedback(null);
      setStage('playing');
    },
    [myId],
  );

  const sendRef = useRef(null);
  const room = useTankRoom({
    me: { id: myId, name: myName, color },
    onStart: (battle) => beginBattle(battle, (...message) => sendRef.current(...message)),
    onBattleEvent: (event, data) => {
      if (event === 'state') arena.current?.remoteState(data.id, data);
      if (event === 'fire') {
        playShot();
        arena.current?.addBullet(data);
      }
      if (event === 'defeated') arena.current?.defeat(data.id, data.by);
    },
  });
  sendRef.current = room.send;
  const { role, status, leave } = room;
  const isOnline = role !== null;
  const [notice, setNotice] = useState(null);

  // The host closed the room, it is full, or it was lost
  useEffect(() => {
    if (stage !== 'lobby' || !['closed', 'full', 'idle'].includes(status)) return;
    if (status !== 'idle') setNotice(t(status === 'full' ? 'tanks.full' : 'tanks.closed'));
    leave();
    setStage('menu');
  }, [leave, stage, status, t]);

  // Movement and drawing, as long as the arena is on the screen
  useEffect(() => {
    if (stage !== 'playing') return undefined;
    container.current.scrollIntoView({ block: 'start' });
    const context = canvas.current.getContext('2d');
    let last = performance.now();
    let isOver = false;
    let frame;
    const loop = (now) => {
      const battle = arena.current;
      battle.step(now - last, { way: wayOf(pressed.current), aim: aim.current });
      last = now;
      battle.draw(context);
      setHasShield(battle.me.shieldMs > 0);
      if (!isOver && battle.isOver()) {
        isOver = true;
        later(() => {
          setRanking(
            battle.ranking().map(({ id, name, isDefeated }) => ({ id, name, isDefeated })),
          );
          soundEffects.playEndSound();
          setStage('gameover');
        }, 1200);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  // The others see where I am
  useEffect(() => {
    if (stage !== 'playing' || !isOnline) return undefined;
    let sent = '';
    const timer = setInterval(() => {
      const { me } = arena.current;
      if (me.isDefeated) return;
      const state = arena.current.myState();
      const text = JSON.stringify(state);
      if (text === sent) return;
      sent = text;
      sendRef.current('state', { id: myId, ...state });
    }, REPORT_MS);
    return () => clearInterval(timer);
  }, [isOnline, myId, stage]);

  useEffect(() => {
    if (stage !== 'playing') return undefined;
    const keys = pressed.current;
    const onKey = (event) => {
      const way = KEYS[event.key.toLowerCase()];
      if (!way) return;
      event.preventDefault(); // the arrow keys must not scroll the page
      if (event.type === 'keydown') keys.add(way);
      else keys.delete(way);
    };
    const letGo = () => keys.clear();
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    };
  }, [stage]);

  const nextProblem = () => {
    const questions = (worksheet?.questions || []).filter((item) =>
      ['MCQ', 'Graph'].includes(item.typeOfAnswer),
    );
    const question = questions.length
      ? questions[questionNumber.current % questions.length]
      : randomQuestion(difficulty);
    questionNumber.current += 1;
    setFeedback(null);
    setProblem(makeProblem(question, problem?.rightPlace));
  };

  const pointAt = (event) => {
    const box = canvas.current.getBoundingClientRect();
    aim.current = {
      x: ((event.clientX - box.left) / box.width) * WIDTH,
      y: ((event.clientY - box.top) / box.height) * HEIGHT,
    };
  };

  const shoot = (event) => {
    if (arena.current.me.isDefeated) return;
    pointAt(event);
    if (ammo === 0) {
      if (!problem) {
        soundEffects.playNumberClick();
        nextProblem();
      }
      return;
    }
    arena.current.step(0, { way: { x: 0, y: 0 }, aim: aim.current }); // turn first, then fire
    arena.current.shoot();
    setAmmo(ammo - 1);
  };

  const answer = (option) => {
    if (feedback) return;
    if (!isRight(problem, option)) {
      soundEffects.playWrong();
      setFeedback('wrong');
      later(nextProblem, 1000);
      return;
    }
    soundEffects.playCorrect();
    setFeedback('correct');
    setScore((points) => points + POINTS.answer);
    later(() => {
      setAmmo(FULL_AMMO);
      setProblem(null);
      setFeedback(null);
      arena.current.shield();
    }, 700);
  };

  const playAlone = ({ difficulty: level, bots }) => {
    soundEffects.playClick();
    const players = [
      { id: myId, name: myName, color },
      ...TANK_COLORS.filter((other) => other !== color)
        .slice(0, bots)
        .map((other, index) => ({
          id: `bot-${index}`,
          name: t('tanks.bot', { number: index + 1 }),
          color: other,
          isBot: true,
        })),
    ];
    beginBattle({ players, difficulty: level });
  };

  const enterRoom = (event) => {
    event.preventDefault();
    if (!joinCode) return;
    soundEffects.playClick();
    setNotice(null);
    setStage('lobby');
    room.join(joinCode);
  };

  const toMenu = () => {
    soundEffects.playClick();
    room.leave();
    setStage('menu');
  };

  const copyCode = async () => {
    soundEffects.playClick();
    if (!(await copyText(room.code))) return;
    setIsCopied(true);
    later(() => setIsCopied(false), 2000);
  };

  const lobbyText = () => {
    if (!isLive) return t('mathRacer.connecting');
    if (role === 'host') return t('tanks.waitingForPlayers');
    if (status === 'notFound') return t('mathRacer.noSuchRoom', { code: room.code });
    return t(status === 'connecting' ? 'mathRacer.enteringRoster' : 'tanks.waitingForHost');
  };

  return (
    <div className="tanks-page">
      <MobileNav />
      <Navbar />
      <div className="tanks-container" ref={container}>
        <div className="tanks-header">
          <button
            type="button"
            className="back-btn"
            onClick={() => navigate('/student/games-menu')}
          >
            <ArrowLeft size={20} />
            <span>{t('tanks.gamesMenu')}</span>
          </button>
          {stage === 'playing' && (
            <div className="hud-stats">
              <div className={`stat-pill ${hasShield ? 'is-on' : ''}`}>
                <Shield size={16} color="#38bdf8" />
                <span>{t(hasShield ? 'tanks.shieldOn' : 'tanks.shieldOff')}</span>
              </div>
              <div className="stat-pill">
                <Target size={16} color="#fd5d5d" />
                <span>
                  {ammo} / {FULL_AMMO}
                </span>
              </div>
              <div className="stat-pill">
                <Trophy size={16} color="#fbbf24" /> <span>{score}</span>
              </div>
            </div>
          )}
        </div>

        {stage === 'menu' && (
          <div className="tanks-menu">
            <div className="tanks-badge">🚀</div>
            <h1>{t('gamesMenu.mathTanks')}</h1>
            <p>{t('tanks.subtitle')}</p>
            {notice && (
              <p className="tanks-notice" role="status">
                {notice}
              </p>
            )}

            <div className="tanks-worksheet">
              {worksheet ? (
                <p>
                  ✓ <strong dir="auto">{worksheet.name}</strong> (
                  {t('battle.questionsCount', { count: worksheet.questions.length })}){' '}
                  <button type="button" onClick={() => setWorksheet(null)}>
                    {t('mathRacer.change')}
                  </button>
                </p>
              ) : (
                <>
                  <p>{t('tanks.worksheetText')}</p>
                  <WorksheetPicker onPick={setWorksheet} />
                </>
              )}
            </div>

            <div className="color-selector">
              <span>{t('tanks.color')}</span>
              <div className="colors-grid">
                {TANK_COLORS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`color-btn ${color === item ? 'active' : ''}`}
                    style={{ backgroundColor: item }}
                    aria-label={item}
                    aria-pressed={color === item}
                    onClick={() => {
                      soundEffects.playClick();
                      setColor(item);
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="mode-selection">
              <div className="mode-card single-card">
                <h3>{t('mathRacer.single_player')}</h3>
                <p>{t('tanks.singleText')}</p>
                <div className="diff-buttons">
                  {LEVELS.map((level) => (
                    <button
                      key={level.name}
                      type="button"
                      className={`diff-launch ${level.className}`}
                      onClick={() => playAlone(level)}
                    >
                      {t(`tanks.${level.name}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mode-card multi-card">
                <h3>{t('mathRacer.multiplayer')}</h3>
                <p>{t('tanks.multiText')}</p>
                <div className="multi-actions">
                  <button
                    type="button"
                    className="action-btn host-btn"
                    onClick={() => {
                      soundEffects.playClick();
                      setStage('lobby');
                      room.host();
                    }}
                  >
                    {t('tanks.host')}
                  </button>
                  <form className="join-action" onSubmit={enterRoom}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      placeholder={t('mathRacer.enter_code')}
                      value={joinCode}
                      onChange={(event) => setJoinCode(event.target.value.replace(/\D/g, ''))}
                    />
                    <button
                      type="submit"
                      className="action-btn join-btn"
                      aria-label={t('mathRacer.join_roster')}
                    >
                      <ArrowRight size={18} />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === 'lobby' && (
          <div className="tanks-lobby">
            <div className="lobby-header-panel">
              <Users size={32} color="#38bdf8" />
              <h2>{t('tanks.lobby')}</h2>
              {room.code && (
                <button type="button" className="room-code-badge" onClick={copyCode}>
                  <span>
                    {t('mathRacer.roomCode')}: <strong>{room.code}</strong>
                  </span>
                  <Copy size={16} />
                </button>
              )}
              {isCopied && <span className="copy-tip">{t('battle.host.copied')}</span>}
            </div>
            <p className="lobby-status" role="status" dir="auto">
              {lobbyText()}
            </p>

            <div className="roster-panel">
              <h3>
                {t('tanks.players')} ({room.players.length}/{MAX_TANKS})
              </h3>
              <div className="players-list">
                {room.players.map((player, index) => (
                  <div key={player.id} className={`player-badge ${player.id === myId ? 'me' : ''}`}>
                    <span className="bullet-tank" style={{ backgroundColor: player.color }} />
                    <span dir="auto">{player.name}</span>
                    {player.id === myId && <span>({t('mathRacer.you')})</span>}
                    {index === 0 && <span className="role-tag">{t('tanks.hostTag')}</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="lobby-actions">
              {role === 'host' && (
                <>
                  <label className="difficulty-row">
                    <span>{t('tanks.difficulty')}</span>
                    <select
                      value={difficulty}
                      onChange={(event) => setDifficulty(event.target.value)}
                    >
                      {LEVELS.map((level) => (
                        <option key={level.name} value={level.difficulty}>
                          {t(`tanks.${level.name}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="launch-btn"
                    disabled={room.players.length < 2}
                    onClick={() => {
                      soundEffects.playClick();
                      room.start(difficulty);
                    }}
                  >
                    <Play size={18} /> <span>{t('tanks.start')}</span>
                  </button>
                </>
              )}
              <button type="button" className="tanks-leave" onClick={toMenu}>
                {t('mathRacer.exitLobby')}
              </button>
            </div>
          </div>
        )}

        {stage === 'playing' && (
          <div className="tanks-game-wrapper">
            <FullscreenButton targetRef={container} />
            <canvas
              ref={canvas}
              width={WIDTH}
              height={HEIGHT}
              className="tanks-canvas"
              onPointerMove={pointAt}
              onPointerDown={shoot}
            />
            <div className="tanks-pad">
              {PAD.map(([way, Icon]) => (
                <button
                  key={way}
                  type="button"
                  className={`is-${way}`}
                  aria-label={t(`tanks.${way}`)}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    pressed.current.add(way);
                  }}
                  onPointerUp={() => pressed.current.delete(way)}
                  onPointerCancel={() => pressed.current.delete(way)}
                  onContextMenu={(event) => event.preventDefault()}
                >
                  <Icon size={24} />
                </button>
              ))}
            </div>
            <p className="tanks-help" dir="auto">
              {t(isOut ? 'tanks.out' : 'tanks.help')}
            </p>
            {problem && <ReloadCard problem={problem} feedback={feedback} onAnswer={answer} />}
          </div>
        )}

        {stage === 'gameover' && (
          <div className="tanks-gameover">
            <div className="crown-badge">🏆</div>
            <h2>{t(ranking[0]?.id === myId ? 'tanks.won' : 'tanks.over')}</h2>
            <p>
              {t('mathRacer.scoreOf', {
                score: score + (ranking[0]?.id === myId ? POINTS.survivor : 0),
              })}
            </p>
            <div className="leaderboard-card">
              <h3>{t('mathRacer.ranking')}</h3>
              <div className="leaderboard-ranks">
                {ranking.map((tank, index) => (
                  <div key={tank.id} className={`rank-row place-${index + 1}`}>
                    <span className="rank-place">#{index + 1}</span>
                    <span className="rank-name" dir="auto">
                      {tank.name} {tank.id === myId && `(${t('mathRacer.you')})`}
                    </span>
                    <span className="rank-score">{tank.isDefeated ? '💥' : '🏆'}</span>
                  </div>
                ))}
              </div>
            </div>
            {isOnline && status === 'open' && (
              <button type="button" className="lobby-back-btn" onClick={() => setStage('lobby')}>
                {t('mathRacer.backToLobby')}
              </button>
            )}
            <button type="button" className="lobby-back-btn" onClick={toMenu}>
              {t('mathRacer.menu')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default TanksGame;

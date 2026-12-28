import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Medal, RefreshCcw, Timer, Trophy, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/request';
import FullscreenButton from '../../components/fullscreenButton/FullscreenButton';
import { useLiveStatus } from '../../realtime/useLive';
import { copyText } from '../../utils/copyText';
import { safeLocalStorage } from '../../utils/safeStorage';
import { getRole, getToken, getUserId, getUserName } from '../../utils/session';
import soundEffects from '../../utils/soundEffects';
import { playEngine, playGreenLight, playRedLight } from '../../utils/tones';
import './MathRacer.css';
import QuestionPreview from './mathRacer/QuestionPreview';
import QuestionSetup from './mathRacer/QuestionSetup';
import RaceLobby from './mathRacer/RaceLobby';
import RaceProblem from './mathRacer/RaceProblem';
import RaceTrack, { RACE_LENGTH } from './mathRacer/RaceTrack';
import RacerCar, { CARS } from './mathRacer/RacerCar';
import { formatRaceTime, isRight, makeProblem } from './mathRacer/problems';
import useRaceRoom, { packQuestions, rankRacers } from './mathRacer/useRaceRoom';

const DEFAULT_QUESTIONS = 10;
const LOADING_MS = 1800;
const LIGHT_MS = 1000;
/** The next question after a right answer, and how long a wrong one stops the car. */
const RIGHT_PAUSE_MS = 250;
const WRONG_PAUSE_MS = 900;
/** The computer's cars need about this long for one question. */
const BOTS = [
  { key: 'bot1', color: '#f43f5e', secondsPerQuestion: 9.5 },
  { key: 'bot2', color: '#8b5cf6', secondsPerQuestion: 8 },
];
const BOT_TICK_MS = 100;
const SHOP_CARS = { car_red: '#ef4444', car_purple: '#a855f7', car_gold: '#eab308' };
const DEFAULT_COLOR = '#3b82f6';

const randomId = () => Math.random().toString(36).slice(2, 8);

const guestName = () => {
  const saved = safeLocalStorage.getItem('guest_name');
  if (saved) return saved;
  const name = `Racer ${Math.floor(100 + Math.random() * 900)}`;
  safeLocalStorage.setItem('guest_name', name);
  return name;
};

function LoadingScreen({ text }) {
  const { t } = useTranslation();
  return (
    <div className="arcade-game-loading-screen">
      <div className="loading-card-content">
        <div className="spinning-tachometer">
          <div className="tachometer-needle" />
          <span className="tachometer-icon">🏎️💨</span>
        </div>
        <h2 className="loading-game-title">{t('mathRacer.preparing')}</h2>
        <p className="loading-sub-text">{text}</p>
        <div className="loading-progress-bar-container">
          <div className="loading-progress-bar-fill" />
        </div>
        <div className="loading-tip-card">
          <span>💡 {t('mathRacer.tip')}</span>
        </div>
      </div>
    </div>
  );
}

function TrafficLight({ step }) {
  const isGreen = step === 0;
  return (
    <div className="traffic-light-container" role="timer">
      {[3, 2, 1].map((number) => (
        <span
          key={number}
          className={`traffic-light ${isGreen ? 'is-green' : step <= number ? 'is-red' : ''}`}
        >
          {isGreen && 'GO'}
        </span>
      ))}
    </div>
  );
}

/** menu → lobby (only with friends) → loading → countdown → playing → gameover */
function MathRacer() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isArabic = i18n.language === 'ar';
  const isTeacher = ['Teacher', 'School'].includes(getRole());
  const isLive = useLiveStatus();

  const [stage, setStage] = useState('menu');
  const [gameMode, setGameMode] = useState(isTeacher ? 'multi' : 'single');
  const [worksheet, setWorksheet] = useState(() => {
    const { customQuestions, chapterName, chapterId } = location.state || {};
    return customQuestions?.length
      ? { id: chapterId, name: chapterName || '', questions: customQuestions }
      : null;
  });
  const [questionCount, setQuestionCount] = useState(DEFAULT_QUESTIONS);
  const [isDriving, setIsDriving] = useState(true); // false: the host only watches
  const [joinCode, setJoinCode] = useState('');
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  // Two devices may use the same account, so every open page is a racer of its own
  const [myId] = useState(() => `${getUserId() || 'guest'}-${randomId()}`);
  const [myName] = useState(() => getUserName() || guestName());
  const [carColor, setCarColor] = useState(null);

  const [race, setRace] = useState({ questions: [], count: DEFAULT_QUESTIONS });
  const [light, setLight] = useState(3);
  const [solved, setSolved] = useState(0);
  const [problem, setProblem] = useState(null);
  const [feedback, setFeedback] = useState(null); // 'correct' or 'wrong', for a moment
  const [elapsedMs, setElapsedMs] = useState(0);
  const [botDistances, setBotDistances] = useState(BOTS.map(() => 0));

  const container = useRef(null);
  const timers = useRef([]);
  const startedAt = useRef(0);

  const later = useCallback((action, ms) => timers.current.push(setTimeout(action, ms)), []);
  const stopTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    return stopTimers;
  }, [stopTimers]);

  // The car bought in the shop
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    apiRequest(`/user/userAuthorize/${token}`).then((result) => {
      const color = SHOP_CARS[result.userInfo?.currentCarSkin];
      if (color) setCarColor((chosen) => chosen || color);
    });
  }, []);

  /** Loading screen, traffic light, go. The same for everybody in the room. */
  const begin = useCallback(
    ({ questions, count }) => {
      stopTimers();
      soundEffects.playClick();
      setRace({ questions, count });
      setSolved(0);
      setElapsedMs(0);
      setFeedback(null);
      setBotDistances(BOTS.map(() => 0));
      setProblem({ ...makeProblem(questions[0]), number: 1 });
      setStage('loading');
      playEngine();
      later(() => {
        setStage('countdown');
        setLight(3);
        playRedLight();
      }, LOADING_MS);
      [2, 1].forEach((number, index) =>
        later(
          () => {
            setLight(number);
            playRedLight();
          },
          LOADING_MS + (index + 1) * LIGHT_MS,
        ),
      );
      later(
        () => {
          setLight(0);
          playGreenLight();
          startedAt.current = performance.now();
          setStage('playing');
        },
        LOADING_MS + 3 * LIGHT_MS,
      );
    },
    [later, stopTimers],
  );

  const room = useRaceRoom({ me: { id: myId, name: myName, color: carColor }, onStart: begin });
  const { role, status, racers, join: joinRoom, update: updateRoom, report } = room;
  const isHost = role === 'host';
  const isWatching = isHost && !isDriving;
  const myDistance = Math.min(RACE_LENGTH, (solved / race.count) * RACE_LENGTH);

  // Opened through an invitation link
  useEffect(() => {
    const code = new URLSearchParams(location.search).get('room');
    if (!code) return;
    setGameMode('multi');
    setStage('lobby');
    joinRoom(code);
  }, [joinRoom, location.search]);

  // Everybody in the lobby sees what the host has chosen
  useEffect(() => {
    if (isHost) {
      updateRoom({
        info: {
          worksheetName: worksheet?.name,
          available: worksheet?.questions.length,
          questionCount,
        },
        isSpectator: !isDriving,
      });
    }
  }, [isDriving, isHost, questionCount, updateRoom, worksheet]);

  useEffect(() => {
    if (status !== 'closed') return;
    stopTimers();
    setStage('menu');
    setNotice(t('mathRacer.closedByHost'));
  }, [status, stopTimers, t]);

  // The room is gone, for example because the page came back out of the browser's memory
  useEffect(() => {
    if (stage === 'lobby' && status === 'idle') setStage('menu');
  }, [stage, status]);

  // Closing the tab would end the race for everybody
  useEffect(() => {
    if (!isHost) return undefined;
    const askFirst = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', askFirst);
    return () => window.removeEventListener('beforeunload', askFirst);
  }, [isHost]);

  const finish = useCallback(() => {
    soundEffects.playEndSound();
    setStage('gameover');
  }, []);

  // The clock, and the computer's cars when nobody else is there
  useEffect(() => {
    if (stage !== 'playing') return undefined;
    const timer = setInterval(() => {
      setElapsedMs(performance.now() - startedAt.current);
      if (gameMode !== 'single') return;
      setBotDistances((distances) =>
        distances.map((distance, index) => {
          const steps = (BOTS[index].secondsPerQuestion * race.count * 1000) / BOT_TICK_MS;
          return distance + (RACE_LENGTH / steps) * (0.6 + Math.random() * 0.8);
        }),
      );
    }, BOT_TICK_MS);
    return () => clearInterval(timer);
  }, [gameMode, race.count, stage]);

  useEffect(() => {
    if (stage === 'playing' && gameMode === 'single' && Math.max(...botDistances) >= RACE_LENGTH) {
      finish();
    }
  }, [botDistances, finish, gameMode, stage]);

  // A host who only watches sees the podium when the last racer is through
  useEffect(() => {
    if (stage !== 'playing' || !isWatching) return;
    const drivers = rankRacers(racers);
    if (drivers.length > 0 && drivers.every((racer) => racer.finishedMs !== null)) finish();
  }, [finish, isWatching, racers, stage]);

  const answer = (given) => {
    if (feedback || stage !== 'playing') return; // the car is still rolling or standing
    if (!isRight(problem, given)) {
      soundEffects.playWrong();
      setFeedback('wrong');
      later(() => setFeedback(null), WRONG_PAUSE_MS);
      return;
    }
    soundEffects.playCorrect();
    setFeedback('correct');
    const done = solved + 1;
    setSolved(done);
    const isThrough = done >= race.count;
    if (gameMode === 'multi') {
      report({
        distance: (done / race.count) * RACE_LENGTH,
        score: done * 10,
        isBoosting: true,
        finishedMs: isThrough ? Math.round(performance.now() - startedAt.current) : null,
      });
    }
    later(() => {
      setFeedback(null);
      if (isThrough) finish();
      else {
        const question = race.questions[done % race.questions.length];
        setProblem({ ...makeProblem(question, problem.rightPlace), number: done + 1 });
      }
    }, RIGHT_PAUSE_MS);
  };

  const openRoom = () => {
    setIsSetupOpen(false);
    if (isHost) return; // only the questions were changed
    setNotice(null);
    setStage('lobby');
    room.host({
      info: { worksheetName: worksheet.name, available: worksheet.questions.length, questionCount },
      isSpectator: !isDriving,
    });
  };

  const enterRoom = (event) => {
    event.preventDefault();
    const code = joinCode.trim();
    if (!code) return;
    soundEffects.playClick();
    setNotice(null);
    setStage('lobby');
    joinRoom(code);
  };

  const startRace = () => {
    const questions = packQuestions(worksheet.questions, questionCount);
    if (gameMode === 'multi') room.start({ questions, count: questionCount });
    else begin({ questions, count: questionCount });
  };

  const toMenu = () => {
    soundEffects.playClick();
    stopTimers();
    room.leave();
    setStage('menu');
  };

  const closeRoom = () => {
    if (window.confirm(t(isHost ? 'mathRacer.askClose' : 'mathRacer.askLeave'))) toMenu();
  };

  const copyLink = async () => {
    soundEffects.playClick();
    const link = `${window.location.origin}/student/games/math-racer?room=${room.code}`;
    if (!(await copyText(link))) return;
    setIsLinkCopied(true);
    later(() => setIsLinkCopied(false), 2000);
  };

  const ranking = rankRacers(racers);
  const place =
    gameMode === 'single'
      ? 1 + botDistances.filter((distance) => distance > myDistance).length
      : Math.max(1, ranking.findIndex((racer) => racer.id === myId) + 1);
  const seconds = Math.floor(elapsedMs / 1000);

  const cars =
    gameMode === 'single'
      ? [
          {
            ...BOTS[0],
            id: 'bot1',
            name: t('mathRacer.bot', { number: 1 }),
            distance: botDistances[0],
          },
          {
            id: myId,
            name: t('mathRacer.you'),
            color: carColor || DEFAULT_COLOR,
            distance: myDistance,
          },
          {
            ...BOTS[1],
            id: 'bot2',
            name: t('mathRacer.bot', { number: 2 }),
            distance: botDistances[1],
          },
        ]
      : racers
          .filter((racer) => !racer.isSpectator && (stage === 'lobby' || racer.isInRace))
          .map((racer) =>
            racer.id === myId
              ? { ...racer, name: `${racer.name} (${t('mathRacer.you')})`, distance: myDistance }
              : racer,
          );
  const camera = isWatching ? Math.max(0, ...cars.map((car) => car.distance)) : myDistance;

  const avatar = safeLocalStorage.getItem('user_profile_avatar') || '🦸‍♂️';
  const isPictureAvatar = /^(data:|https?:)/.test(avatar);

  const questionSetup = (
    <QuestionSetup
      worksheet={worksheet}
      questionCount={questionCount}
      onPick={(picked) => {
        soundEffects.playClick();
        setWorksheet(picked);
      }}
      onChangeCount={setQuestionCount}
      onPreview={() => setIsPreviewOpen(true)}
    />
  );

  return (
    <div className={`arcade-game-arena-wrapper ${isArabic ? 'rtl-mode' : ''}`}>
      <div className={`arcade-hud-header ${stage === 'playing' ? 'compact-playing-hud' : ''}`}>
        <button
          type="button"
          className="arcade-exit-btn"
          onClick={() => {
            soundEffects.playClick();
            if (!isHost || window.confirm(t('mathRacer.askClose'))) navigate(-1);
          }}
        >
          <span>❌ {t('mathRacer.exit')}</span>
        </button>

        {stage === 'playing' ? (
          <div className="arcade-hud-live-stats">
            {!isWatching && (
              <>
                <div className="hud-stat-chip score-chip">
                  <Trophy size={16} color="#f59e0b" />
                  <span>{solved * 10}</span>
                </div>
                <div className="hud-stat-chip rank-chip">
                  <Medal size={16} color="#10b981" />
                  <span>#{place}</span>
                </div>
              </>
            )}
            <div className="hud-stat-chip timer-chip">
              <Timer size={16} color="#38bdf8" />
              <span>{seconds}s</span>
            </div>
          </div>
        ) : (
          <>
            <div className="arcade-title-center">
              <span className="arcade-game-logo-text">🏎️ {t('mathRacer.title')} 🏁</span>
            </div>
            <div className="arcade-user-badge">
              <div className="arcade-avatar-ring">
                {isPictureAvatar ? (
                  <img src={avatar} alt="" className="arcade-avatar-img" />
                ) : (
                  <span className="arcade-avatar-emoji">{avatar}</span>
                )}
              </div>
              <div className="arcade-user-info-text">
                <span className="arcade-user-name">{myName}</span>
              </div>
            </div>
          </>
        )}

        {isHost && stage !== 'menu' && (
          <button type="button" className="host-close-race-btn" onClick={closeRoom}>
            ✕ {t('mathRacer.closeRace')}
          </button>
        )}
      </div>

      <div className="math-racer-container">
        {stage === 'menu' && (
          <div className="racer-menu">
            {notice && (
              <p className="racer-notice" role="status">
                {notice}
              </p>
            )}
            <div className="racer-logo">
              <RacerCar color={carColor || DEFAULT_COLOR} />
            </div>

            <div className="arcade-vehicle-garage">
              <h4 className="garage-header">🏎️ {t('mathRacer.garage')}</h4>
              <div className="garage-vehicles-flex">
                {CARS.map((car) => (
                  <button
                    key={car.color}
                    type="button"
                    className={`garage-v-btn ${carColor === car.color ? 'selected-car' : ''}`}
                    style={{ borderColor: car.color }}
                    aria-pressed={carColor === car.color}
                    onClick={() => {
                      setCarColor(car.color);
                      soundEffects.playClick();
                    }}
                  >
                    <span className="v-emoji">{car.emoji}</span>
                    <span className="v-label">{t(`mathRacer.cars.${car.key}`)}</span>
                  </button>
                ))}
              </div>
            </div>

            {!isTeacher && (
              <div className="game-mode-tabs">
                {[
                  ['single', '🤖', 'single_player'],
                  ['multi', '👥', 'multiplayer'],
                ].map(([mode, icon, text]) => (
                  <button
                    key={mode}
                    type="button"
                    className={`mode-tab ${gameMode === mode ? 'active' : ''}`}
                    onClick={() => {
                      soundEffects.playClick();
                      setGameMode(mode);
                    }}
                  >
                    {icon} {t(`mathRacer.${text}`)}
                  </button>
                ))}
              </div>
            )}

            {gameMode === 'single' ? (
              <div className="single-player-setup">
                {questionSetup}
                {worksheet && (
                  <button type="button" className="qs-btn-start-single" onClick={startRace}>
                    🚀 {t('mathRacer.start_race')}
                  </button>
                )}
              </div>
            ) : (
              <div className="multi-player-setup compact-multiplayer">
                <h3>{t('mathRacer.challenge_friends')}</h3>
                <div className="multiplayer-actions-panel compact-panel">
                  <div className="host-section-card compact-card">
                    <h4>{t('mathRacer.host_new_match')}</h4>
                    <button
                      type="button"
                      className="btn-multi-host"
                      onClick={() => {
                        soundEffects.playClick();
                        setIsSetupOpen(true);
                      }}
                    >
                      🚀 {t('mathRacer.host_a_race')}
                    </button>
                  </div>
                  <div className="join-divider">
                    <span>{t('mathRacer.or')}</span>
                  </div>
                  <div className="join-section-card compact-card">
                    <h4>{t('mathRacer.join_existing_match')}</h4>
                    <form className="join-input-group" onSubmit={enterRoom}>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={t('mathRacer.enter_code')}
                        maxLength={3}
                        value={joinCode}
                        onChange={(event) => setJoinCode(event.target.value.replace(/\D/g, ''))}
                        className="multi-join-input"
                      />
                      <button type="submit" className="btn-multi-join">
                        {t('mathRacer.join_roster')}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {isSetupOpen && (
          <div className="modal-backdrop" onClick={() => setIsSetupOpen(false)}>
            <div
              className="question-inspector-modal host-select-modal"
              role="dialog"
              aria-modal="true"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="inspector-header">
                <div>
                  <h3>🎯 {t('mathRacer.setupTitle')}</h3>
                  <p>{t('mathRacer.setupText')}</p>
                </div>
                <button
                  type="button"
                  className="inspector-close-btn"
                  aria-label={t('common.close')}
                  onClick={() => setIsSetupOpen(false)}
                >
                  ✕
                </button>
              </div>
              <div className="inspector-body">{questionSetup}</div>
              <div className="inspector-footer">
                <button
                  type="button"
                  className="btn-confirm-questions"
                  disabled={!worksheet}
                  onClick={openRoom}
                >
                  🚀 {t(isHost ? 'common.save' : 'mathRacer.openLobby')}
                </button>
              </div>
            </div>
          </div>
        )}
        {isPreviewOpen && worksheet && (
          <QuestionPreview worksheet={worksheet} onClose={() => setIsPreviewOpen(false)} />
        )}

        {stage === 'loading' && (
          <LoadingScreen
            text={t('mathRacer.loadingQuestions', {
              count: race.count,
              name: worksheet?.name || room.info.worksheetName || '',
            })}
          />
        )}

        {['lobby', 'countdown', 'playing'].includes(stage) && (
          <div className="racer-gameplay" ref={container}>
            {stage === 'playing' && <FullscreenButton targetRef={container} />}
            {stage === 'lobby' && (
              <RaceLobby
                room={room}
                myId={myId}
                isLive={isLive}
                isDriving={isDriving}
                isLinkCopied={isLinkCopied}
                onSwitchRole={() => setIsDriving(!isDriving)}
                onChangeQuestions={() => setIsSetupOpen(true)}
                onCopyLink={copyLink}
                onStart={startRace}
                onLeave={isHost ? closeRoom : toMenu}
              />
            )}
            {stage === 'countdown' && <TrafficLight step={light} />}
            <RaceTrack
              cars={cars}
              camera={camera}
              myId={isWatching ? null : myId}
              feedback={feedback}
              isMoving={stage === 'playing'}
            />

            {stage === 'playing' && isWatching && (
              <div className="racer-spectator-panel">
                <h3>🏎️ {t('mathRacer.watching')}</h3>
                <p>{t('mathRacer.watchingText')}</p>
                <div className="racer-spectator-facts">
                  <div>
                    <span>{t('mathRacer.connectedRacers')}</span>
                    <strong>{cars.length}</strong>
                  </div>
                  <div>
                    <span>{t('mathRacer.number_of_questions')}</span>
                    <strong>{race.count}</strong>
                  </div>
                </div>
                <button type="button" onClick={finish}>
                  🏁 {t('mathRacer.showPodium')}
                </button>
              </div>
            )}
            {stage === 'playing' && !isWatching && problem && (
              <RaceProblem
                problem={problem}
                total={race.count}
                feedback={feedback}
                onAnswer={answer}
              />
            )}
          </div>
        )}

        {stage === 'gameover' && (
          <div className="racer-gameover">
            <h2>{t('mathRacer.finished')} 🏁</h2>
            {gameMode === 'single' ? (
              <div className="results-podium">
                <div className="final-placement">
                  <Medal size={40} color="#10b981" />
                  <h3>{t('mathRacer.place', { place })}</h3>
                </div>
                <div className="final-score">
                  <Trophy size={40} color="#f59e0b" />
                  <h3>{solved * 10}</h3>
                  <p>{t('mathRacer.points')}</p>
                </div>
              </div>
            ) : (
              <div className="multiplayer-leaderboard-card">
                <h3>🏆 {t('mathRacer.ranking')}</h3>
                <div className="leaderboard-list">
                  {ranking.map((racer, index) => (
                    <div
                      key={racer.id}
                      className={`leaderboard-item rank-${index + 1} ${racer.id === myId ? 'highlight-me' : ''}`}
                    >
                      <div className="rank-number">{['🥇', '🥈', '🥉'][index] || index + 1}</div>
                      <div className="player-info">
                        <span className="player-name">
                          <bdi>{racer.name}</bdi> {racer.id === myId && `(${t('mathRacer.you')})`}
                        </span>
                        <span className="player-score">
                          {t('mathRacer.scoreOf', { score: racer.score })}
                        </span>
                      </div>
                      <div className="finish-time-badge">
                        {racer.finishedMs === null
                          ? `🚗 ${t('mathRacer.stillRacing')}`
                          : `🏁 ${formatRaceTime(racer.finishedMs)}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="gameover-actions">
              {gameMode === 'single' ? (
                <button type="button" className="play-again-btn" onClick={startRace}>
                  <RefreshCcw size={20} /> {t('mathRacer.again')}
                </button>
              ) : (
                <button
                  type="button"
                  className="play-again-btn"
                  onClick={() => {
                    soundEffects.playClick();
                    setStage('lobby');
                  }}
                >
                  <Users size={20} /> {t('mathRacer.backToLobby')}
                </button>
              )}
              <button type="button" className="menu-btn" onClick={isHost ? closeRoom : toMenu}>
                {t('mathRacer.menu')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MathRacer;

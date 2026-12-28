import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import Navbar from '../../components/navbar/Navbar';
import MobileNav from '../../components/mobileNav/MobileNav';
import FullscreenButton from '../../components/fullscreenButton/FullscreenButton';
import WorksheetChoice, {
  useGameWorksheet,
} from '../../components/worksheetPicker/WorksheetChoice';
import soundEffects from '../../utils/soundEffects';
import { generateArithmeticMcq } from '../../utils/arithmeticMcq';
import { useTranslation } from 'react-i18next';
import './SuperMarioGame.css';
import { asColumn, getRowOp, getRowVal, parseGridRows } from '../../utils/questionText';

const QUESTIONS_TO_UNLOCK = 5;

const SuperMarioGame = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const iframeRef = useRef(null);
  const containerRef = useRef(null);
  const [gameState, setGameState] = useState('menu'); // 'menu', 'locked', 'playing', 'revive_locked', 'in_game_lock'
  const [difficulty, setDifficulty] = useState('0');
  const iframeUrl = '/mario/index.html';

  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [solvedCount, setSolvedCount] = useState(0);
  const [questionsNeeded, setQuestionsNeeded] = useState(QUESTIONS_TO_UNLOCK);

  // === Website Question Bank States ===
  const [worksheet, setWorksheet] = useGameWorksheet();
  const customQuestions = worksheet?.questions;

  const currentQuestionIndexRef = useRef(0);

  const chooseWorksheet = (next) => {
    setWorksheet(next);
    currentQuestionIndexRef.current = 0;
  };

  const loadNextQuestion = useCallback(() => {
    if (customQuestions && customQuestions.length > 0) {
      const idx = currentQuestionIndexRef.current % customQuestions.length;
      currentQuestionIndexRef.current += 1;
      const q = customQuestions[idx];

      let opts = [];
      if (q.wrongAnswer && Array.isArray(q.wrongAnswer)) {
        opts = [...q.wrongAnswer];
      } else {
        const gen = generateArithmeticMcq('1', 4);
        opts = gen.options;
      }

      const correct = q.correctAnswer || (q.answer && q.answer[0]) || q.answer;
      if (correct !== undefined && !opts.includes(correct)) {
        opts.push(correct);
      }

      const shuffledOptions = [...opts].sort(() => Math.random() - 0.5);
      const grid = parseGridRows(q.question);

      setQuestion({
        text: grid ? 'ABACUS_GRID' : asColumn(q.question),
        gridRows: grid,
        answer: String(correct),
        options: shuffledOptions.map(String),
        questionPic: q.questionPic,
      });
    } else {
      const q = generateArithmeticMcq(difficulty, 4);
      setQuestion({
        text: asColumn(q.text),
        answer: String(q.answer),
        options: q.options.map(String),
      });
    }
  }, [customQuestions, difficulty]);

  const startGame = async (level) => {
    soundEffects.playClick();
    setDifficulty(level);
    setSolvedCount(0);
    setQuestionsNeeded(1);
    setGameState('playing');
  };

  useEffect(() => {
    if (gameState === 'revive_locked' || gameState === 'in_game_lock') {
      loadNextQuestion();
    }
  }, [gameState, loadNextQuestion]);

  const handleAnswer = useCallback(
    (selectedAns) => {
      if (!question || !question.answer) return;
      if (String(selectedAns).trim() === String(question.answer).trim()) {
        soundEffects.playCorrect();
        setFeedback('correct');
        setTimeout(() => {
          const newCount = solvedCount + 1;
          if (newCount >= questionsNeeded) {
            if (iframeRef.current && iframeRef.current.contentWindow) {
              iframeRef.current.contentWindow.postMessage({ type: 'mario_hide_question' }, '*');
            }
            if (gameState === 'revive_locked') {
              if (iframeRef.current && iframeRef.current.contentWindow) {
                iframeRef.current.contentWindow.postMessage({ type: 'mario_revive' }, '*');
              }
            } else if (gameState === 'in_game_lock') {
              if (iframeRef.current && iframeRef.current.contentWindow) {
                iframeRef.current.contentWindow.postMessage({ type: 'mario_resume' }, '*');
              }
            }
            setGameState('playing');
            setSolvedCount(0);
          } else {
            setSolvedCount(newCount);
            loadNextQuestion();
          }
          setFeedback(null);
        }, 800);
      } else {
        soundEffects.playWrong();
        setFeedback('wrong');
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage({ type: 'mario_wrong_answer' }, '*');
        }
        setTimeout(() => {
          if (gameState === 'revive_locked') {
            if (iframeRef.current && iframeRef.current.contentWindow) {
              iframeRef.current.contentWindow.postMessage({ type: 'mario_hide_question' }, '*');
              iframeRef.current.contentWindow.postMessage({ type: 'mario_die_for_real' }, '*');
            }
            setGameState('playing');
          } else {
            loadNextQuestion();
          }
          setFeedback(null);
        }, 1000);
      }
    },
    [question, solvedCount, questionsNeeded, gameState, loadNextQuestion],
  );

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data && event.data.type === 'mario_died') {
        setQuestionsNeeded(1);
        setSolvedCount(0);
        setGameState('revive_locked');
      } else if (event.data && event.data.type === 'mario_answer') {
        if (question && question.options) {
          const selectedAns = question.options[event.data.index];
          handleAnswer(selectedAns);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [question, gameState, handleAnswer]);

  useEffect(() => {
    let interval;
    if (gameState === 'playing') {
      interval = setInterval(() => {
        setQuestionsNeeded(1);
        setSolvedCount(0);
        setGameState('in_game_lock');
      }, 30000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState]);

  return (
    <div className="super-mario-page">
      <MobileNav role="Student" />
      <Navbar />

      <div className="super-mario-container">
        <div className="super-mario-header">
          <button className="back-btn" onClick={() => navigate('/student/games-menu')}>
            <ArrowLeft size={20} />
            <span>Games Menu</span>
          </button>
        </div>

        {gameState === 'menu' && (
          <div className="super-mario-menu">
            <div className="game-badge">
              <Trophy size={48} color="#fbbf24" />
            </div>
            <h1>Super Mario Bros 🍄</h1>
            <p>{t('superMario.selectWorksheet')}</p>

            <WorksheetChoice worksheet={worksheet} onChange={chooseWorksheet} color="#ef4444" />

            <div className="difficulty-selection">
              <button className="diff-card easy" onClick={() => startGame('0')}>
                <span className="lvl">Level 0</span>
                <span className="type">Beginner</span>
              </button>
              <button className="diff-card medium" onClick={() => startGame('1')}>
                <span className="lvl">Level 1</span>
                <span className="type">Explorer</span>
              </button>
              <button className="diff-card hard" onClick={() => startGame('2')}>
                <span className="lvl">Level 2</span>
                <span className="type">Adventurer</span>
              </button>
              <button className="diff-card expert" onClick={() => startGame('3')}>
                <span className="lvl">Level 3</span>
                <span className="type">Legend</span>
              </button>
            </div>
          </div>
        )}

        {(gameState === 'playing' ||
          gameState === 'locked' ||
          gameState === 'revive_locked' ||
          gameState === 'in_game_lock') && (
          <div className="game-view-area" ref={containerRef}>
            <FullscreenButton targetRef={containerRef} />
            <iframe
              ref={iframeRef}
              src={iframeUrl}
              className="super-mario-iframe"
              title="Super Mario Bros"
              width="100%"
              height="100%"
              scrolling="no"
              frameBorder="0"
              allow="autoplay; fullscreen; encrypted-media"
              allowFullScreen
            />

            {/* Side-by-Side 2x2 Question Modal */}
            {(gameState === 'locked' ||
              gameState === 'revive_locked' ||
              gameState === 'in_game_lock') &&
              question && (
                <div className="super-mario-lock-overlay">
                  <div
                    className="mario-math-card"
                    dir="ltr"
                    style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                  >
                    <div className="mario-question-section">
                      <div className="mario-math-badge">
                        {gameState === 'revive_locked'
                          ? '❤️ REVIVE CHALLENGE'
                          : gameState === 'in_game_lock'
                            ? '⚡ MATH CHECKPOINT'
                            : `🎯 UNLOCK (${solvedCount + 1}/${questionsNeeded})`}
                      </div>

                      {question.text === 'ABACUS_GRID' && question.gridRows ? (
                        <div className="racer-abacus-grid-view">
                          <table
                            className="racer-abacus-display-table"
                            dir="ltr"
                            style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                          >
                            <tbody>
                              {question.gridRows.map((row, i) => (
                                <tr key={i}>
                                  <td className="op-cell">{getRowOp(row)}</td>
                                  <td className="val-cell">{getRowVal(row)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div
                          className="mario-math-text"
                          dir="ltr"
                          style={{
                            direction: 'ltr',
                            unicodeBidi: 'isolate',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {question.text}
                        </div>
                      )}

                      {question.questionPic && (
                        <img
                          src={question.questionPic}
                          alt="Question Diagram"
                          className="mario-question-img"
                        />
                      )}
                    </div>

                    <div className="mario-answer-section">
                      <div className="mario-options-grid">
                        {question.options?.map((opt, i) => (
                          <button
                            key={i}
                            className="mario-option-btn"
                            onClick={() => handleAnswer(opt)}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {feedback && (
                      <div className={`mario-feedback-banner ${feedback}`}>
                        {feedback === 'correct'
                          ? '🎉 Correct! Super Jump!'
                          : '❌ Incorrect! Try Again!'}
                      </div>
                    )}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SuperMarioGame;

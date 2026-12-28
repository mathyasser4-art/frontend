import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Gamepad2, Swords, BookOpen, Plus } from 'lucide-react';
import soundEffects from '../../utils/soundEffects';
import JoinCompetition from '../../components/openCompetitions/JoinCompetition';
import CreateCompetition from '../competition/create/CreateCompetition';
import { CHOOSE_QUESTIONS, COMPLETE_QUESTIONS } from '../../config/questionTypes';
import { ENABLE_CUSTOM_QUESTION_BANK } from '../../config/api.config';
import { safeLocalStorage } from '../../utils/safeStorage';
import { hasFullAccess } from '../../utils/trialAccess';
import { isFeaturesUnlocked, openReferralLockModal } from '../../utils/featureLock';
import logo from '../../logo.png';
import '../../reusable.css';
import './QuestionType.css';

function QuestionType() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isArabic = i18n.language === 'ar';
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showCreateCompetition, setShowCreateCompetition] = useState(false);
  const [showResourcesModal, setShowResourcesModal] = useState(false);
  const [showJoinBattleModal, setShowJoinBattleModal] = useState(false);
  const closeJoin = useCallback(() => setShowJoinBattleModal(false), []);
  const closeCreate = useCallback(() => setShowCreateCompetition(false), []);

  const isAuth = safeLocalStorage.getItem('O_authWEB') || hasFullAccess();

  const schoolName = safeLocalStorage.getItem('school_name') || '';
  const userName = safeLocalStorage.getItem('pp_name') || '';
  const userRole = safeLocalStorage.getItem('auth_role') || '';

  const isTopsoroban =
    schoolName.toLowerCase() === 'topsoroban' ||
    (userRole === 'School' && userName.toLowerCase() === 'topsoroban');

  const isMasterminds =
    schoolName.toLowerCase() === 'masterminds' ||
    (userRole === 'School' && userName.toLowerCase() === 'masterminds');

  const themeClass = isTopsoroban
    ? 'topsoroban-theme'
    : isMasterminds
      ? 'masterminds-theme'
      : 'default-theme';

  return (
    <div id="academy-section" className={`questionType ${themeClass}`}>
      {/* Academy Main Header */}
      <div className="academy-section-header">
        <h2 className="academy-main-title">
          {t('academy.mainTitle', '🚀 Start Solving Questions & Playing Games Now!')}
        </h2>
        <p className="academy-main-subtitle">
          {t('academy.mainSubtitle', 'Practice worksheets or play interactive abacus math games')}
        </p>
      </div>

      <div className="questionType-container">
        <div className="questionType-title">
          {isTopsoroban ? (
            <img
              src="/img/topsoroban_logo.png"
              alt="TOPSOROBAN"
              className="masterminds-logo-title"
            />
          ) : isMasterminds ? (
            <img
              src="/img/masterminds_logo.png"
              alt="MASTERMINDS"
              className="masterminds-logo-title"
            />
          ) : (
            <img
              src={logo}
              alt="Abacus Heroes"
              className="masterminds-logo-title abacus-logo-title"
              style={{ maxHeight: '95px', objectFit: 'contain' }}
            />
          )}
          <div className="line" style={{ marginTop: '0.2rem' }}></div>

          {/* Sub-header above the cards */}
          <h4 className="cards-selection-title">
            {t('academy.chooseType', 'Choose the type of questions or play games:')}
          </h4>
        </div>

        <div className="questionType-options">
          {/* Card 1: Worksheets */}
          <span
            className="questionType-option resources-card"
            onClick={() => {
              soundEffects.playClick();
              setShowResourcesModal(true);
            }}
            style={{ cursor: 'pointer' }}
          >
            <div className="option-icon-wrapper">
              <BookOpen
                size={64}
                strokeWidth={2}
                className="resources-icon"
                style={{ color: '#3b82f6' }}
              />
            </div>
            <h3 className="option-title">{t('academy.worksheetsCard', 'Worksheets')}</h3>
            <img
              src="/img/mcq_preview.png"
              alt="Pre-made Worksheets Preview"
              className="card-preview-screenshot"
            />
          </span>

          {/* Card 2: Fun Games */}
          {!isAuth ? (
            <span
              className="questionType-option games-card-option locked-card"
              onClick={(e) => {
                e.preventDefault();
                soundEffects.playClick();
                setShowUpgradeModal(true);
              }}
            >
              <div className="option-icon-wrapper">
                <Gamepad2 size={64} strokeWidth={2} className="mcq-icon" />
              </div>
              <h3 className="option-title">
                {t('academy.funGamesCard', 'Fun Games')} <span className="card-lock-badge">🔒</span>
              </h3>
              <img
                src="/img/games/racer_cover.png"
                alt="Fun Games Preview"
                className="card-preview-screenshot"
              />
            </span>
          ) : (
            <Link
              to={'/student/games-menu'}
              className="questionType-option games-card-option"
              onClick={() => soundEffects.playClick()}
            >
              <div className="option-icon-wrapper">
                <Gamepad2 size={64} strokeWidth={2} className="mcq-icon" />
              </div>
              <h3 className="option-title">
                {t('academy.funGamesCard', 'Fun Games')}{' '}
                {!isFeaturesUnlocked() && <span className="card-lock-badge">🔒</span>}
              </h3>
              <img
                src="/img/games/racer_cover.png"
                alt="Fun Games Preview"
                className="card-preview-screenshot"
              />
            </Link>
          )}

          {/* Card 3: Live Battles / Create a Competition */}
          {!isAuth ? (
            <span
              className="questionType-option battle-card-option locked-card"
              onClick={(e) => {
                e.preventDefault();
                soundEffects.playClick();
                setShowUpgradeModal(true);
              }}
            >
              <div className="option-icon-wrapper">
                <Swords size={64} strokeWidth={2} className="mcq-icon" />
              </div>
              <h3 className="option-title">
                {t('academy.createCompetitionCard', 'Create a Competition')}{' '}
                <span className="card-lock-badge">🔒</span>
              </h3>
              <img
                src="/img/battle_arena_preview.png"
                alt="Live Battle Arena Preview"
                className="card-preview-screenshot"
              />
            </span>
          ) : userRole === 'Student' ? (
            <span
              className="questionType-option battle-card-option"
              onClick={() => {
                soundEffects.playClick();
                if (!isFeaturesUnlocked()) {
                  openReferralLockModal();
                  return;
                }
                setShowJoinBattleModal(true);
              }}
            >
              <div className="option-icon-wrapper">
                <Swords size={64} strokeWidth={2} className="mcq-icon" style={{ color: '#fff' }} />
              </div>
              <h3 className="option-title">
                {t('academy.liveBattlesCard', 'Live Battles')}{' '}
                {!isFeaturesUnlocked() && <span className="card-lock-badge">🔒</span>}
              </h3>
              <img
                src="/img/battle_arena_preview.png"
                alt="Live Battle Arena Preview"
                className="card-preview-screenshot"
              />
            </span>
          ) : userRole === 'Teacher' ? (
            <span
              className="questionType-option battle-card-option"
              onClick={() => {
                soundEffects.playClick();
                if (!isFeaturesUnlocked()) {
                  openReferralLockModal();
                  return;
                }
                setShowCreateCompetition(true);
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="option-icon-wrapper">
                <Swords size={64} strokeWidth={2} className="mcq-icon" style={{ color: '#fff' }} />
              </div>
              <h3 className="option-title">
                {t('academy.createCompetitionCard', 'Create a Competition')}{' '}
                {!isFeaturesUnlocked() && <span className="card-lock-badge">🔒</span>}
              </h3>
              <img
                src="/img/battle_arena_preview.png"
                alt="Live Battle Arena Preview"
                className="card-preview-screenshot"
              />
            </span>
          ) : (
            <Link
              to="/dashboard-school"
              className="questionType-option battle-card-option"
              onClick={() => soundEffects.playClick()}
            >
              <div className="option-icon-wrapper">
                <Swords size={64} strokeWidth={2} className="mcq-icon" />
              </div>
              <h3 className="option-title">
                {t('academy.createCompetitionCard', 'Create a Competition')}
              </h3>
              <img
                src="/img/battle_arena_preview.png"
                alt="Live Battle Arena Preview"
                className="card-preview-screenshot"
              />
            </Link>
          )}

          {/* Card 4: Create Questions (Last on the right) */}
          {ENABLE_CUSTOM_QUESTION_BANK &&
            (userRole === 'Teacher' || userRole === 'School' || userRole === 'Admin') && (
              <Link
                to={'/teacher/question-bank'}
                className="questionType-option create-questions-card"
                onClick={() => soundEffects.playClick()}
              >
                <div className="option-icon-wrapper">
                  <Plus
                    size={64}
                    strokeWidth={2}
                    className="create-icon"
                    style={{ color: '#eab308' }}
                  />
                </div>
                <h3 className="option-title">
                  {t('academy.createQuestionsCard', 'Create Questions')}
                </h3>
                <img
                  src="/img/create_questions_cover.png"
                  alt="Create Questions Preview"
                  className="card-preview-screenshot"
                />
              </Link>
            )}
        </div>
      </div>

      {showUpgradeModal && (
        <div className="upgrade-overlay" onClick={() => setShowUpgradeModal(false)}>
          <div className="upgrade-modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="upgrade-close-btn" onClick={() => setShowUpgradeModal(false)}>
              ×
            </button>
            <div className="upgrade-modal-header">
              <span className="lock-large-icon">🔒</span>
              <h2>{isArabic ? 'الترقية للاستخدام' : 'Upgrade to Use'}</h2>
            </div>
            <p className="upgrade-modal-text">
              {isArabic
                ? 'لا يمكن للزوار الوصول إلى قسم الألعاب التفاعلية. اشترك الآن للاستمتاع بجميع ألعاب الحساب الذهني التفاعلية!'
                : 'Guests cannot access the Fun Games room. Subscribe to play all interactive educational games!'}
            </p>
            <div className="upgrade-modal-actions">
              <button
                className="upgrade-btn-primary"
                onClick={() => {
                  setShowUpgradeModal(false);
                  navigate('/pricing');
                }}
              >
                {isArabic ? 'عرض باقات الاشتراك' : 'View Pricing Plans'}
              </button>
              <button
                className="upgrade-btn-secondary"
                onClick={() => {
                  setShowUpgradeModal(false);
                  navigate('/auth/login');
                }}
              >
                {isArabic ? 'تسجيل الدخول' : 'Log In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showJoinBattleModal && <JoinCompetition onClose={closeJoin} />}

      {showCreateCompetition && <CreateCompetition onClose={closeCreate} />}

      {showResourcesModal && (
        <div className="upgrade-overlay" onClick={() => setShowResourcesModal(false)}>
          <div
            className="upgrade-modal-card resources-select-modal animate-comp-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="upgrade-close-btn" onClick={() => setShowResourcesModal(false)}>
              ×
            </button>
            <div className="upgrade-modal-header">
              <span className="lock-large-icon">📚</span>
              <h2>
                {isArabic
                  ? 'أوراق التمارين والتدريبات'
                  : t('academy.worksheets', 'Pre-made Worksheets')}
              </h2>
            </div>
            <p className="upgrade-modal-text">
              {isArabic
                ? 'اختر نمط أسئلة أوراق العمل لبدء التدريب والتطبيق فوراً:'
                : 'Select the format of the pre-made question sheets to start practicing:'}
            </p>
            <div
              className="resources-options-grid"
              style={{ display: 'flex', gap: '1.5rem', margin: '2rem 0', width: '100%' }}
            >
              <div
                className="resource-type-option mcq-select"
                onClick={() => {
                  soundEffects.playClick();
                  setShowResourcesModal(false);
                  navigate(`/system/${CHOOSE_QUESTIONS}`);
                }}
                style={{
                  flex: 1,
                  padding: '24px 16px',
                  borderRadius: '16px',
                  border: '2px solid rgba(0,0,0,0.08)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.3s ease',
                }}
              >
                <div
                  style={{
                    background: 'rgba(101, 198, 238, 0.1)',
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <Circle size={32} color="#65C6EE" strokeWidth={2.5} />
                </div>
                <h4
                  style={{ margin: '0 0 6px', fontSize: '18px', color: 'var(--text-color, #333)' }}
                >
                  {isArabic
                    ? 'أسئلة الاختيار من متعدد'
                    : t('academy.freeWorksheets', 'Choose Questions')}
                </h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#888' }}>
                  {isArabic ? 'اختر الإجابة الصحيحة' : 'Multiple choice questions'}
                </p>
              </div>
              <div
                className="resource-type-option completion-select"
                onClick={() => {
                  soundEffects.playClick();
                  setShowResourcesModal(false);
                  navigate(`/system/${COMPLETE_QUESTIONS}`);
                }}
                style={{
                  flex: 1,
                  padding: '24px 16px',
                  borderRadius: '16px',
                  border: '2px solid rgba(0,0,0,0.08)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.3s ease',
                }}
              >
                <div
                  style={{
                    background: 'rgba(248, 117, 170, 0.1)',
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <CheckCircle2 size={32} color="#F875AA" strokeWidth={2.5} />
                </div>
                <h4
                  style={{ margin: '0 0 6px', fontSize: '18px', color: 'var(--text-color, #333)' }}
                >
                  {isArabic
                    ? 'أسئلة الإكمال والكتابة'
                    : t('academy.masterMinds', 'Complete Questions')}
                </h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#888' }}>
                  {isArabic ? 'اكتب الإجابة بالعداد' : 'Type or calculate the answer'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuestionType;

import React, { useEffect, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { createCompetition } from '../../../api/competition/competition.api';
import { apiRequest } from '../../../api/request';
import { ENABLE_CUSTOM_QUESTION_BANK } from '../../../config/api.config';
import { translateCurriculumItem } from '../../../utils/itemTranslator';
import { getRole } from '../../../utils/session';
import soundEffects from '../../../utils/soundEffects';
import { filterVisibleSystems, filterVisibleUnits } from '../../../utils/visibilityManager';
import { GroupsStep, ListStep, SourceStep, TypeStep } from './ChooseSteps';
import './CreateCompetition.css';
import DetailsStep from './DetailsStep';

/** The steps shown at the top, for each of the two ways through the wizard. */
const LONG_WAY = ['source', 'type', 'system', 'chapter', 'launch'];
const SHORT_WAY = ['source', 'select', 'launch'];

function Progress({ names, current }) {
  const { t } = useTranslation();
  return (
    <ol className="comp-progress">
      {names.map((name, index) => {
        const state = index === current ? 'is-active' : index < current ? 'is-done' : '';
        return (
          <li key={name} className={state}>
            <span>{index + 1}</span>
            {t(`competitionWizard.${name}`)}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The window in which a host makes a competition: find the questions, give it a
 * name and a time, and enter the lobby.
 */
function CreateCompetition({ onClose }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  // The steps taken so far, each with what was loaded for it. "Back" drops the last.
  const [steps, setSteps] = useState([{ name: 'source' }]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null);
  const step = steps[steps.length - 1];
  const isLongWay = steps.length < 2 || steps[1].name === 'type';

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nameOf = (text) => translateCurriculumItem(text, i18n.language === 'ar');

  const goTo = (next) => {
    soundEffects.playClick();
    setError(null);
    setSteps((list) => [...list, next]);
  };

  const goBack = () => {
    soundEffects.playClick();
    setError(null);
    setSteps((list) => list.slice(0, -1));
  };

  /** Asks the server, then goes to the step made from its answer. */
  const load = async (path, toStep, { mayBeEmpty = false } = {}) => {
    setIsLoading(true);
    setError(null);
    const result = await apiRequest(path);
    setIsLoading(false);
    // Some lists are answered with a sentence instead of "success" when they are empty
    const isEmpty = mayBeEmpty && result.httpStatus === 200;
    if (result.message === 'success' || isEmpty) goTo(toStep(result));
    else setError(result.message);
  };

  const chooseSource = (source) => {
    if (source === 'type') goTo({ name: 'type' });
    if (source === 'worksheets') {
      load('/chapter/custom', ({ chapters = [] }) => ({
        name: 'worksheets',
        items: chapters.map((worksheet) => ({
          id: worksheet._id,
          name: worksheet.chapterName || '',
          count: worksheet.questions?.length || 0,
          value: worksheet,
        })),
      }));
    }
    if (source === 'homework') {
      load('/teacher/getAssignment', ({ allAssignment = [] }) => ({
        name: 'homework',
        items: allAssignment.map((homework) => ({
          id: homework._id,
          name: homework.title || '',
          count: homework.questions?.length || 0,
          value: homework,
        })),
      }));
    }
  };

  const chooseType = (typeId) =>
    load('/system/getAllSystem', ({ allSystem = [] }) => ({
      name: 'system',
      groups: filterVisibleSystems(allSystem).map((system) => ({
        id: system._id,
        name: nameOf(system.systemName),
        items: (system.subjects || []).map((subject) => ({
          id: subject._id,
          name: nameOf(subject.subjectName),
          value: { typeId, subject },
        })),
      })),
    }));

  const chooseSubject = ({ typeId, subject }) =>
    load(
      `/unit/getUnit/${typeId}/${subject._id}`,
      ({ allUnit = [] }) => ({
        name: 'unit',
        groups: filterVisibleUnits(allUnit).map((unit) => ({
          id: unit._id,
          name: nameOf(unit.unitName),
          items: (unit.chapters || []).map((chapter) => ({
            id: chapter._id,
            name: nameOf(chapter.chapterName),
            value: { chapter, title: `${nameOf(subject.subjectName)} · ${nameOf(unit.unitName)}` },
          })),
        })),
      }),
      { mayBeEmpty: true },
    );

  const chooseWorksheet = ({ chapter, title }) =>
    load(`/chapter/getChapterQuestion/${chapter._id}`, (result) => ({
      name: 'details',
      title,
      questions: result.chapter?.questions || [],
    }));

  const create = async (competition) => {
    soundEffects.playClick();
    setError(null);
    setIsCreating(true);
    const result = await createCompetition(competition);
    if (result.message !== 'success') {
      setError(result.message);
      setIsCreating(false);
      return;
    }
    onClose();
    navigate(`/teacher/competition/${result.competition._id}`, {
      state: { skippedQuestions: result.skippedQuestions },
    });
  };

  const showStep = () => {
    switch (step.name) {
      case 'type':
        return <TypeStep onSelect={chooseType} />;
      case 'system':
        return (
          <GroupsStep
            key="system"
            instruction={t('competitionWizard.chooseSystem')}
            groups={step.groups}
            emptyText={t('competitionWizard.noSystems')}
            emptyGroupText={t('competitionWizard.noSubjects')}
            onSelect={chooseSubject}
          />
        );
      case 'unit':
        return (
          <GroupsStep
            key="unit"
            instruction={t('competitionWizard.expandUnit')}
            groups={step.groups}
            emptyText={t('competitionWizard.noUnits')}
            emptyGroupText={t('competitionWizard.noChapters')}
            onSelect={chooseWorksheet}
          />
        );
      case 'worksheets':
        return (
          <ListStep
            key="worksheets"
            instruction={t('competitionWizard.selectCustomWs')}
            searchText={t('competitionWizard.searchWs')}
            emptyText={t('competitionWizard.noCustomWs')}
            items={step.items}
            onSelect={(worksheet) =>
              chooseWorksheet({ chapter: worksheet, title: worksheet.chapterName || '' })
            }
          />
        );
      case 'homework':
        return (
          <ListStep
            key="homework"
            instruction={t('competitionWizard.selectPastAssign')}
            searchText={t('competitionWizard.searchAssign')}
            emptyText={t('competitionWizard.noPastAssign')}
            items={step.items}
            onSelect={(homework) =>
              goTo({ name: 'details', title: homework.title, questions: homework.questions })
            }
          />
        );
      case 'details':
        return (
          <DetailsStep
            suggestedTitle={step.title}
            questions={step.questions}
            isCreating={isCreating}
            error={error}
            onCreate={create}
          />
        );
      default:
        return (
          <SourceStep
            hasOwnQuestions={ENABLE_CUSTOM_QUESTION_BANK}
            hasHomework={getRole() === 'Teacher'}
            onSelect={chooseSource}
          />
        );
    }
  };

  return (
    <div
      className="comp-overlay"
      // Not onClick: selecting text and letting go outside the window is no wish to close it
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="comp-window"
        role="dialog"
        aria-modal="true"
        aria-label={t('competitionWizard.title')}
      >
        <header className="comp-head">
          {steps.length > 1 && (
            <button
              type="button"
              className="comp-icon-button"
              onClick={goBack}
              aria-label={t('common.back')}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <h2>{t('competitionWizard.title')}</h2>
          <button
            type="button"
            className="comp-icon-button"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </header>
        <Progress names={isLongWay ? LONG_WAY : SHORT_WAY} current={steps.length - 1} />
        <div className="comp-body">
          {isLoading ? (
            <p className="comp-loading" role="status">
              <span className="comp-spinner" /> {t('common.loading')}
            </p>
          ) : (
            <>
              {error && step.name !== 'details' && (
                <p className="comp-error" role="alert">
                  ⚠️ {error}
                </p>
              )}
              {showStep()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CreateCompetition;

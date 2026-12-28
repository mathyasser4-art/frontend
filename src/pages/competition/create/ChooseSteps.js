import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  ClipboardList,
  Layers,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CHOOSE_QUESTIONS, COMPLETE_QUESTIONS } from '../../../config/questionTypes';
import soundEffects from '../../../utils/soundEffects';

/** The steps of the wizard in which the teacher finds the questions. */

function Card({ Icon, title, text, action, onClick }) {
  return (
    <button type="button" className="comp-card" onClick={onClick}>
      <span className="comp-card-icon">
        <Icon size={30} />
      </span>
      <strong>{title}</strong>
      <span className="comp-card-text">{text}</span>
      <span className="comp-pill">
        {action} <ChevronRight size={14} />
      </span>
    </button>
  );
}

/** Where do the questions come from? Homework only exists for teachers. */
export function SourceStep({ hasOwnQuestions, hasHomework, onSelect }) {
  const { t } = useTranslation();
  const action = t('competitionWizard.selectContinue');
  return (
    <>
      <p className="comp-step-instruction">{t('competitionWizard.selectSource')}</p>
      <div className="comp-cards">
        <Card
          Icon={BookOpen}
          title={t('competitionWizard.textbookWorksheets')}
          text={t('competitionWizard.textbookWorksheetsDesc')}
          action={action}
          onClick={() => onSelect('type')}
        />
        {hasOwnQuestions && (
          <Card
            Icon={Layers}
            title={t('competitionWizard.myQuestionBank')}
            text={t('competitionWizard.myQuestionBankDesc')}
            action={action}
            onClick={() => onSelect('worksheets')}
          />
        )}
        {hasHomework && (
          <Card
            Icon={ClipboardList}
            title={t('competitionWizard.myAssignedHomeworks')}
            text={t('competitionWizard.myAssignedHomeworksDesc')}
            action={action}
            onClick={() => onSelect('homework')}
          />
        )}
      </div>
    </>
  );
}

export function TypeStep({ onSelect }) {
  const { t } = useTranslation();
  const action = t('competitionWizard.chooseBtn');
  return (
    <>
      <p className="comp-step-instruction">{t('competitionWizard.selectFormat')}</p>
      <div className="comp-cards">
        <Card
          Icon={Circle}
          title={t('competitionWizard.chooseQuestions')}
          text={t('competitionWizard.chooseQuestionsDesc')}
          action={action}
          onClick={() => onSelect(CHOOSE_QUESTIONS)}
        />
        <Card
          Icon={CheckCircle2}
          title={t('competitionWizard.completeQuestions')}
          text={t('competitionWizard.completeQuestionsDesc')}
          action={action}
          onClick={() => onSelect(COMPLETE_QUESTIONS)}
        />
      </div>
    </>
  );
}

/** Groups that open to show what is inside: levels with subjects, units with worksheets. */
export function GroupsStep({ instruction, groups, emptyText, emptyGroupText, onSelect }) {
  const [openId, setOpenId] = useState(groups.length === 1 ? groups[0].id : null);
  return (
    <>
      <p className="comp-step-instruction">{instruction}</p>
      {groups.length === 0 && <p className="comp-empty">{emptyText}</p>}
      {groups.map(({ id, name, items }) => {
        const isOpen = openId === id;
        return (
          <section key={id} className={`comp-group ${isOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="comp-group-head"
              aria-expanded={isOpen}
              onClick={() => {
                soundEffects.playClick();
                setOpenId(isOpen ? null : id);
              }}
            >
              <Layers size={18} />
              <span dir="auto">{name}</span>
              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {isOpen && (
              <div className="comp-rows">
                {items.length === 0 && <p className="comp-empty">{emptyGroupText}</p>}
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="comp-row"
                    onClick={() => onSelect(item.value)}
                  >
                    <BookOpen size={16} />
                    <span dir="auto">{item.name}</span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}

/** A list with a search field: own worksheets or homework. */
export function ListStep({ instruction, searchText, emptyText, items, onSelect }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const shown = items.filter((item) => item.name.toLowerCase().includes(words));

  return (
    <>
      <p className="comp-step-instruction">{instruction}</p>
      {items.length > 0 && (
        <input
          type="search"
          className="comp-input"
          placeholder={searchText}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {shown.length === 0 && (
        <p className="comp-empty">
          {items.length ? t('competitionWizard.nothingFound') : emptyText}
        </p>
      )}
      <div className="comp-rows">
        {shown.map((item) => (
          <button
            key={item.id}
            type="button"
            className="comp-row"
            disabled={item.count === 0}
            onClick={() => onSelect(item.value)}
          >
            <ClipboardList size={16} />
            <span>
              <strong dir="auto">{item.name}</strong>
              <small>{t('battle.questionsCount', { count: item.count })}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  );
}

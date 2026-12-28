import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../../api/request';
import { CHOOSE_QUESTIONS } from '../../config/questionTypes';
import { translateCurriculumItem } from '../../utils/itemTranslator';
import { adjustQuestionOrderAndShuffleMCQ } from '../../utils/questionShuffle';
import soundEffects from '../../utils/soundEffects';
import { filterVisibleSystems, filterVisibleUnits } from '../../utils/visibilityManager';

function Select({ label, value, items, className, onChange }) {
  return (
    <select
      className={className}
      aria-label={label}
      value={value}
      onChange={(event) => {
        soundEffects.playClick();
        onChange(items.find((item) => item.id === event.target.value).value);
      }}
    >
      <option value="" disabled>
        {label}
      </option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Level → subject → unit → worksheet, one list after the other. Calls
 * `onPick({ id, name, questions })` when a worksheet with questions was chosen.
 */
function WorksheetPicker({ onPick, selectClassName = '', textClassName = '' }) {
  const { t, i18n } = useTranslation();
  const [systems, setSystems] = useState(null);
  const [system, setSystem] = useState(null);
  const [subject, setSubject] = useState(null);
  const [units, setUnits] = useState(null);
  const [unit, setUnit] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const toItems = (list, nameKey, prefix = '') =>
    (list || []).map((item) => ({
      id: item._id,
      name: prefix + translateCurriculumItem(item[nameKey], i18n.language === 'ar'),
      value: item,
    }));

  useEffect(() => {
    let isCurrent = true;
    apiRequest('/system/getAllSystem').then((result) => {
      if (!isCurrent) return;
      setIsLoading(false);
      if (result.message === 'success') setSystems(filterVisibleSystems(result.allSystem || []));
      else setError(result.message);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const chooseSystem = (next) => {
    setSystem(next);
    setSubject(null);
    setUnits(null);
    setUnit(null);
    setError(null);
  };

  const chooseSubject = async (next) => {
    setSubject(next);
    setUnits(null);
    setUnit(null);
    setError(null);
    setIsLoading(true);
    const result = await apiRequest(`/unit/getUnit/${CHOOSE_QUESTIONS}/${next._id}`);
    setIsLoading(false);
    // Without units the server answers with a sentence instead of an empty list
    if (result.error) setError(result.message);
    else setUnits(filterVisibleUnits(result.allUnit || []));
  };

  const chooseChapter = async (chapter) => {
    setError(null);
    setIsLoading(true);
    const result = await apiRequest(`/chapter/getChapterQuestion/${chapter._id}`);
    setIsLoading(false);
    const questions = result.chapter?.questions || [];
    if (result.message !== 'success') setError(result.message);
    else if (questions.length === 0) setError(t('worksheetPicker.empty'));
    else {
      onPick({
        id: chapter._id,
        name: translateCurriculumItem(chapter.chapterName, i18n.language === 'ar'),
        questions: adjustQuestionOrderAndShuffleMCQ(questions),
      });
    }
  };

  return (
    <>
      {systems && (
        <Select
          className={selectClassName}
          label={t('worksheetPicker.system')}
          value={system?._id || ''}
          items={toItems(systems, 'systemName')}
          onChange={chooseSystem}
        />
      )}
      {system && (
        <Select
          className={selectClassName}
          label={t('worksheetPicker.subject')}
          value={subject?._id || ''}
          items={toItems(system.subjects, 'subjectName')}
          onChange={chooseSubject}
        />
      )}
      {units?.length > 0 && (
        <Select
          className={selectClassName}
          label={t('worksheetPicker.unit')}
          value={unit?._id || ''}
          items={toItems(units, 'unitName')}
          onChange={setUnit}
        />
      )}
      {unit && (
        <Select
          className={selectClassName}
          label={t('worksheetPicker.chapter')}
          value=""
          items={toItems(unit.chapters, 'chapterName', '📄 ')}
          onChange={chooseChapter}
        />
      )}
      {isLoading && <p className={textClassName}>{t('common.loading')}</p>}
      {units?.length === 0 && <p className={textClassName}>{t('worksheetPicker.noUnits')}</p>}
      {error && (
        <p className={textClassName} role="alert">
          ⚠️ {error}
        </p>
      )}
    </>
  );
}

export default WorksheetPicker;

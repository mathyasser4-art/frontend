import { isPicture, questionLine } from '../../../utils/questionText';

/** The right answer of a question the way a teacher reads it. */
export const rightAnswerOf = (question) => {
  if (question.typeOfAnswer === 'Graph') return question.correctPicAnswer || '';
  if (question.typeOfAnswer === 'MCQ') return question.correctAnswer || '';
  return question.answer?.length ? question.answer.join(' / ') : question.correctAnswer || '';
};

/** One row per question for a player's report. */
export const reportRows = (questions, player) => {
  const given = new Map((player.answers || []).map((item) => [String(item.question), item]));
  return questions.map((question, index) => {
    const answer = given.get(String(question._id));
    return {
      number: index + 1,
      text: questionLine(question.question),
      picture: question.questionPic,
      studentAnswer: answer ? answer.studentAnswer : '',
      rightAnswer: rightAnswerOf(question),
      state: !answer ? 'open' : answer.isCorrect ? 'right' : 'wrong',
    };
  });
};

/** How the class did on every question, the hardest first. */
export const questionStats = (questions, players) =>
  questions
    .map((question, index) => {
      const answers = players
        .map((player) =>
          (player.answers || []).find((item) => String(item.question) === String(question._id)),
        )
        .filter(Boolean);
      const right = answers.filter((answer) => answer.isCorrect).length;

      const mistakes = new Map();
      answers
        .filter((answer) => !answer.isCorrect && !isPicture(answer.studentAnswer))
        .forEach(({ studentAnswer }) =>
          mistakes.set(studentAnswer, (mistakes.get(studentAnswer) || 0) + 1),
        );
      const [commonMistake, times] = [...mistakes].sort((a, b) => b[1] - a[1])[0] || [];
      return {
        number: index + 1,
        text: questionLine(question.question),
        picture: question.questionPic,
        rightAnswer: rightAnswerOf(question),
        right,
        answered: answers.length,
        percent: players.length ? Math.round((right / players.length) * 100) : 0,
        commonMistake: times > 1 ? commonMistake : null,
      };
    })
    .sort((a, b) => a.percent - b.percent || a.number - b.number);

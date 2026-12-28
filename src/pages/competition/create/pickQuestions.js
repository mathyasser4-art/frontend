/** The server does not take more questions than this in one competition. */
export const MAX_QUESTIONS = 200;

const SIZES = [5, 10, 15, 20, 30, 50, 100];

/** The numbers of questions a teacher can choose from, the largest is "all". */
export const sizesFor = (available) => {
  const most = Math.min(available, MAX_QUESTIONS);
  return [...SIZES.filter((size) => size < most), most].filter((size) => size > 0);
};

/** Some of the questions, chosen at random but still in the order of the worksheet. */
export const pickQuestions = (questions, count, random = Math.random) => {
  if (count >= questions.length) return questions;
  return questions
    .map((question, index) => ({ question, index, draw: random() }))
    .sort((a, b) => a.draw - b.draw)
    .slice(0, count)
    .sort((a, b) => a.index - b.index)
    .map(({ question }) => question);
};

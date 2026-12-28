import { apiRequest } from '../request';

const post = (path, body = {}) => apiRequest(path, { method: 'POST', body });

// Host
export const createCompetition = (data) => post('/competition/create', data);
export const getTeacherCompetitions = () => apiRequest('/competition/teacher-list');
export const startCompetition = (id) => post(`/competition/${id}/start`);
export const finishCompetition = (id) => post(`/competition/${id}/finish`);
export const addCompetitionTime = (id, seconds) => post(`/competition/${id}/add-time`, { seconds });
export const summonStudents = (id, studentIds) => post(`/competition/${id}/summon`, { studentIds });
export const removeParticipant = (id, participantId) =>
  post(`/competition/${id}/remove-participant`, { participantId });
export const startRematch = (id) => post(`/competition/${id}/rematch`);
export const deleteCompetition = (id) => apiRequest(`/competition/${id}`, { method: 'DELETE' });

// Players
export const getOpenCompetitions = () => apiRequest('/competition/open');
export const getMyCompetitionResults = () => apiRequest('/competition/my-results');
export const findCompetitionByCode = (code) =>
  apiRequest(`/competition/code/${encodeURIComponent(code)}`);
export const joinCompetition = (id) => post(`/competition/${id}/join`);
export const submitAnswers = (id, sheet) => post(`/competition/${id}/score`, sheet);

// Both
export const getCompetitionDetails = (id) => apiRequest(`/competition/${id}/details`);
export const getCompetitionStatus = (id) => apiRequest(`/competition/${id}/status`);

import { apiRequest } from '../request';

export const createCompetitionEvent = (data) =>
  apiRequest('/competition-event/create', { method: 'POST', body: data });
export const getSchoolCompetitionEvents = () => apiRequest('/competition-event/list');
export const registerStudentsForEvent = (eventId, studentIds) =>
  apiRequest(`/competition-event/${eventId}/register`, { method: 'POST', body: { studentIds } });
export const updateCompetitionEvent = (eventId, data) =>
  apiRequest(`/competition-event/${eventId}`, { method: 'PUT', body: data });
export const deleteCompetitionEvent = (eventId) =>
  apiRequest(`/competition-event/${eventId}`, { method: 'DELETE' });

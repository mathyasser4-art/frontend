import { apiRequest } from '../request';

/** Every student of the logged-in teacher or school, in one list. */
const getAllStudents = async () => {
  const result = await apiRequest('/student/getStudent/1?all=true');
  return result.message === 'success' && Array.isArray(result.allStudent) ? result.allStudent : [];
};

export default getAllStudents;

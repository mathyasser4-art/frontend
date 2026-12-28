import API_BASE_URL from '../../config/api.config';
import { safeLocalStorage } from '../../utils/safeStorage';

const URL = `${API_BASE_URL}/answer/getAnswer`;

const getAnswers = (setAllAnswers, setTime, setAssignmentData, setResult, setError, setLoading, studentID, assignmentID) => {
    const Token = safeLocalStorage.getItem('O_authWEB');

    
    setLoading(true)
    const apiUrl = `${URL}/${studentID}/${assignmentID}`;
    
    fetch(apiUrl, {
        method: 'get',
        headers: {
            'Content-Type': 'application/json',
            'authrization': `pracYas09${Token}`
        },
    })
        .then((response) => {
            return response.json();
        })
        .then((responseJson) => {
            
            if (responseJson.message === 'success') {
                
                // setAllAnswers(responseJson.answers.questions)
                setAllAnswers(responseJson.report.questions)
                setAssignmentData(responseJson.answers.assignment)
                setTime(responseJson.answers.time)
                setLoading(false)
                
                let result = 0;
                responseJson.report.questions.forEach(questions => {
                    if (questions.isCorrect) {
                        result += questions.questionPoints;
                    }
                })
                setResult(result)
            } else {
                console.error('❌ API returned error:', responseJson.message);
                setError(responseJson.message)
                setLoading(false)
            }
        })
        .catch((error) => {
            console.error('❌ Fetch error:', error);
            console.error('Error details:', error.message);
            setError(error.message)
            setLoading(false)
        });
}

export default getAnswers;
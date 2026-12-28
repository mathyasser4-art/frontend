import API_BASE_URL from '../../config/api.config';
import { safeLocalStorage } from '../../utils/safeStorage';

const URL = `${API_BASE_URL}/supervisor/getAllTeachers`;

const getTeacher = (setAllTeachers) => {
    const Token = safeLocalStorage.getItem('O_authWEB');

    fetch(`${URL}`, {
        method: 'get',
        headers: {
            'Content-Type': 'application/json',
            'authrization': `pracYas09${Token}`
        },
    })
        .then((response) => response.json())
        .then((responseJson) => {
            if (responseJson.message === 'success') {
                setAllTeachers(responseJson.allTeachers)
            } else {
            }
        })
        .catch((error) => {
            console.error(error.message)
        });
}

export default getTeacher;
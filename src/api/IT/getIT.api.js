import API_BASE_URL from '../../config/api.config';
import { safeLocalStorage } from '../../utils/safeStorage';

const URL = `${API_BASE_URL}/it/getIT`;

const getIT = (setLoading, setAllIt, setItNumber) => {
    const Token = safeLocalStorage.getItem('O_authWEB');

    setLoading(true)
    fetch(URL, {
        method: 'get',
        headers: {
            'Content-Type': 'application/json',
            'authrization': `pracYas09${Token}`
        },
    })
        .then((response) => response.json())
        .then((responseJson) => {
            if (responseJson.message === 'success') {
                setLoading(false)
                setAllIt(responseJson.allIT)
                setItNumber(responseJson.numberOfIt)
            } else {
                setLoading(false)
            }
        })
        .catch((error) => {
            console.error(error.message)
            setLoading(false)
        });
}

export default getIT;
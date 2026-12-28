import API_BASE_URL from '../../config/api.config';
import { safeLocalStorage } from '../../utils/safeStorage';

const URL = `${API_BASE_URL}/supervisor/getSupervisor`;

const getSupervisor = (setLoading, setAllSupervisor, setSupervisorNumber) => {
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
                setAllSupervisor(responseJson.allSupervisor)
                setSupervisorNumber(responseJson.numberOfSupervisor)
            } else {
                setLoading(false)
            }
        })
        .catch((error) => {
            console.error(error.message)
            setLoading(false)
        });
}

export default getSupervisor;
import { useEffect } from 'react'
import axios from 'axios'
import { serverURL } from '../App'
import { useDispatch } from 'react-redux'
import { setUserdata, setAuthChecked } from '../redux/userSlice'
function useGetCurrentUser() {
    const dispatch = useDispatch()
    useEffect(() => {
        const getcurrentuser = async () => {
            try {
                const result = await axios.get(`${serverURL}/api/user/me`, { withCredentials: true })
                const user = result.data
                if (user && user._id) {
                    dispatch(setUserdata(user))
                } else {
                    dispatch(setUserdata(null))
                }
            } catch {
                dispatch(setUserdata(null))
            } finally {
                dispatch(setAuthChecked(true))
            }
        }
        getcurrentuser()
    }, [dispatch])
}

export default useGetCurrentUser

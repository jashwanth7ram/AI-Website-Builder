import React from 'react'
import {BrowserRouter,Routes,Route, Navigate, useParams} from "react-router-dom"
import Home from './Pages/Home.jsx'
import useGetCurrentUser from './hooks/usegetcurrentuser.jsx'
import { useSelector } from 'react-redux'
import Dashboard from './Pages/Dashboard.jsx'
import Generate from './Pages/Generate.jsx'
import Pricing from './Pages/Pricing.jsx'
import GenerationProgress from './Components/GenerationProgress.jsx'
const Editor = React.lazy(() => import("./Pages/Editor.jsx"))
function SiteEditor() {
  const { id } = useParams()
  return <React.Suspense fallback={<div className="min-h-dvh grid place-items-center"><GenerationProgress stage="opening" /></div>}><Editor key={id} /></React.Suspense>
}
export const serverURL = ""
const App = () => {
  useGetCurrentUser()
  const userdata = useSelector((state)=>state.user.userData)
  const authChecked = useSelector((state)=>state.user.authChecked)
  return (
    <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/pricing" element={<Pricing/>}/>
      <Route
        path="/Dashboard"
        element={!authChecked ? <p className="p-8">Loading…</p> : userdata?._id ? <Dashboard /> : <Home/>
        }
      />
      <Route
        path="/Generate"
        element={!authChecked ? <p className="p-8">Loading…</p> : userdata?._id ? <Generate /> :<Home/>
        }
      />
      <Route
        path="/editor/:id"
        element={!authChecked ? <p className="p-8">Loading…</p> : userdata?._id ? <SiteEditor/> :<Home/>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </BrowserRouter>
  )
}

export default App

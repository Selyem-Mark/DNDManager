import { useEffect, useState } from 'react'
import './App.css'
import { getCurrentUser } from './api.js'
import NavDrawer from './components/NavDrawer.jsx'
import LoginPage from './pages/LoginPage.jsx'
import CharactersPage from './pages/CharactersPage.jsx'
import HomePage from './pages/HomePage.jsx'
import CampPage from './pages/CampPage.jsx'
import CurrentCampPage from './pages/CurrentCampPage.jsx'
import CampCharactersPage from './pages/CampCharacterPage.jsx'
import CampMonsterPage from './pages/CampMonsterPage.jsx'
import MonsterPage from './pages/MonsterPage.jsx'

const VALID_VIEWS = new Set([
  'home',
  'characters',
  'monsters',
  'camp',
  'current-camp',
  'camp-characters',
  'camp-monsters',
])

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [oldal, setOldal] = useState(() => (localStorage.getItem('token') ? 'home' : 'login'))
  const [kivalasztottCampId, setKivalasztottCampId] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [activeCamp, setActiveCamp] = useState(null)

  useEffect(() => {
    if (!token) {
      setCurrentUser(null)
      setActiveCamp(null)
      return
    }

    let aktiv = true
    getCurrentUser(token)
        .then((me) => {
          if (aktiv) setCurrentUser(me)
        })
        .catch(() => {
          if (aktiv) setCurrentUser(null)
        })

    return () => {
      aktiv = false
    }
  }, [token])

  useEffect(() => {
    if (!token || kivalasztottCampId == null) {
      setActiveCamp(null)
      return
    }

    let aktiv = true
    fetch(`/api/camps/${kivalasztottCampId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (aktiv && data) setActiveCamp(data?.camp ?? data)
        })
        .catch(() => {})

    return () => {
      aktiv = false
    }
  }, [token, kivalasztottCampId])

  function belepes(ujToken) {
    localStorage.setItem('token', ujToken)
    setToken(ujToken)
    setOldal('home')
  }

  function kilepes() {
    localStorage.removeItem('token')
    setToken(null)
    setCurrentUser(null)
    setActiveCamp(null)
    setKivalasztottCampId(null)
    setOldal('login')
  }

  function navigal(celOldal, extra = {}) {
    if (!token) {
      setOldal('login')
      return
    }

    if (extra.campId != null) {
      setKivalasztottCampId(extra.campId)
    }

    if (VALID_VIEWS.has(celOldal)) {
      setOldal(celOldal)
    } else {
      setOldal('home')
    }
  }

  if (!token || oldal === 'login') {
    return <LoginPage onSikeresBelepes={belepes} />
  }

  let tartalom = null

  switch (oldal) {
    case 'characters':
      tartalom = (
          <CharactersPage
              token={token}
              onNavigalas={navigal}
              onVissza={() => navigal('home')}
              onKilepes={kilepes}
          />
      )
      break

    case 'monsters':
      tartalom = (
          <MonsterPage
              token={token}
              onNavigalas={navigal}
              onVissza={() => navigal('home')}
              onKilepes={kilepes}
          />
      )
      break

    case 'camp':
      tartalom = (
          <CampPage
              token={token}
              onNavigalas={navigal}
              onVissza={() => navigal('home')}
              onMegnyit={(id) => navigal('current-camp', { campId: id })}
              onKilepes={kilepes}
          />
      )
      break

    case 'current-camp':
      tartalom = (
          <CurrentCampPage
              token={token}
              campId={kivalasztottCampId}
              onNavigalas={navigal}
              onKampanyKarakterek={(id) => navigal('camp-characters', { campId: id })}
              onKampanySzornyek={(id) => navigal('camp-monsters', { campId: id })}
              onVissza={() => navigal('camp')}
              onKilepes={kilepes}
          />
      )
      break

    case 'camp-characters':
      tartalom = (
          <CampCharactersPage
              token={token}
              campId={kivalasztottCampId}
              onNavigalas={navigal}
              onVissza={() => navigal('current-camp', { campId: kivalasztottCampId })}
              onKilepes={kilepes}
          />
      )
      break

    case 'camp-monsters':
      tartalom = (
          <CampMonsterPage
              token={token}
              campId={kivalasztottCampId}
              onNavigalas={navigal}
              onVissza={() => navigal('current-camp', { campId: kivalasztottCampId })}
              onKilepes={kilepes}
          />
      )
      break

    case 'home':
    default:
      tartalom = (
          <HomePage
              token={token}
              onNavigalas={navigal}
              onKilepes={kilepes}
          />
      )
      break
  }

  return (
      <>
        <NavDrawer
            currentView={oldal}
            currentUser={currentUser}
            campId={kivalasztottCampId}
            camp={activeCamp}
            onNavigalas={navigal}
            onKilepes={kilepes}
        />
        {tartalom}
      </>
  )
}
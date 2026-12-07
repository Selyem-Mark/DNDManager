import { useEffect, useState } from 'react'
import { getCurrentUser } from './api.js'
import NavDrawer from './components/NavDrawer.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import CharactersPage from './pages/CharactersPage.jsx'
import CurrentCharacterPage from './pages/CurrentCharacterPage.jsx'
import HomePage from './pages/HomePage.jsx'
import CampPage from './pages/CampPage.jsx'
import CurrentCampPage from './pages/CurrentCampPage.jsx'
import CampCharactersPage from './pages/CampCharacterPage.jsx'
import CampMonsterPage from './pages/CampMonsterPage.jsx'
import MonsterPage from './pages/MonsterPage.jsx'
import CurrentMonsterPage from './pages/CurrentMonsterPage.jsx'
import LocationPage from './pages/LocationPage.jsx'
import CurrentLocationPage from './pages/CurrentLocationPage.jsx'
import FeatsPage from './pages/FeatPage.jsx'
import CurrentFeatPage from './pages/CurrentFeatPage.jsx'
import SpellsPage from './pages/SpellPage.jsx'
import CurrentSpellPage from './pages/CurrentSpellPage.jsx'
import UsersPage from './pages/UsersPage.jsx'

const VALID_VIEWS = new Set([
    'home',
    'users',
    'characters',
    'current-character',
    'monsters',
    'current-monster',
    'locations',
    'current-location',
    'feats',
    'current-feat',
    'spells',
    'current-spell',
    'camp',
    'current-camp',
    'camp-characters',
    'camp-monsters',
    'camp-locations',
])

export default function App() {
    const [token, setToken] = useState(() => localStorage.getItem('token'))
    const [oldal, setOldal] = useState(() => (localStorage.getItem('token') ? 'home' : 'login'))
    const [kivalasztottCampId, setKivalasztottCampId] = useState(null)
    const [currentUser, setCurrentUser] = useState(null)
    const [activeCamp, setActiveCamp] = useState(null)
    const [kivalasztottMonsterId, setKivalasztottMonsterId] = useState(null)
    const [kivalasztottMonster, setKivalasztottMonster] = useState(null)
    const [kivalasztottCharacterId, setKivalasztottCharacterId] = useState(null)
    const [kivalasztottLocationId, setKivalasztottLocationId] = useState(null)
    const [kivalasztottLocation, setKivalasztottLocation] = useState(null)
    const [kivalasztottFeatId, setKivalasztottFeatId] = useState(null)
    const [kivalasztottFeat, setKivalasztottFeat] = useState(null)
    const [kivalasztottSpellId, setKivalasztottSpellId] = useState(null)
    const [kivalasztottSpell, setKivalasztottSpell] = useState(null)

    const isAdmin =
        String(currentUser?.type ?? '').trim().toUpperCase() === 'ADMIN'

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
        if (currentUser && !isAdmin && oldal === 'users') {
            setOldal('home')
        }
    }, [currentUser, isAdmin, oldal])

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
        setKivalasztottMonsterId(null)
        setKivalasztottMonster(null)
        setKivalasztottCharacterId(null)
        setKivalasztottLocationId(null)
        setKivalasztottLocation(null)
        setKivalasztottFeatId(null)
        setKivalasztottFeat(null)
        setKivalasztottSpellId(null)
        setKivalasztottSpell(null)
        setOldal('login')
    }

    function navigal(celOldal, extra = {}) {
        if (!token) {
            if (celOldal === 'register') {
                setOldal('register')
            } else {
                setOldal('login')
            }
            return
        }

        if (celOldal === 'users' && currentUser && !isAdmin) {
            setOldal('home')
            return
        }

        if (extra.monsterId !== undefined) {
            setKivalasztottMonsterId(extra.monsterId)
        }
        if (extra.monster !== undefined) {
            setKivalasztottMonster(extra.monster)
        }
        if (extra.campId !== undefined) {
            setKivalasztottCampId(extra.campId)
        }
        if (extra.characterId !== undefined) {
            setKivalasztottCharacterId(extra.characterId)
        }
        if (extra.locationId !== undefined) {
            setKivalasztottLocationId(extra.locationId)
        }
        if (extra.location !== undefined) {
            setKivalasztottLocation(extra.location)
        }
        if (extra.featId !== undefined) {
            setKivalasztottFeatId(extra.featId)
        }
        if (extra.feat !== undefined) {
            setKivalasztottFeat(extra.feat)
        }
        if (extra.spellId !== undefined) {
            setKivalasztottSpellId(extra.spellId)
        }
        if (extra.spell !== undefined) {
            setKivalasztottSpell(extra.spell)
        }

        if (VALID_VIEWS.has(celOldal)) {
            setOldal(celOldal)
        } else {
            setOldal('home')
        }
    }

    if (!token) {
        if (oldal === 'register') {
            return (
                <RegisterPage
                    onGoToLogin={() => setOldal('login')}
                    onNavigalas={(cel) => setOldal(cel === 'login' ? 'login' : 'register')}
                    onRegisterSuccess={(ujToken) => {
                        if (ujToken) belepes(ujToken)
                        else setOldal('login')
                    }}
                />
            )
        }

        return (
            <LoginPage
                onSikeresBelepes={belepes}
                onGoToRegister={() => setOldal('register')}
                onNavigalas={(cel) => setOldal(cel === 'register' ? 'register' : 'login')}
            />
        )
    }

    let tartalom = null

    switch (oldal) {
        case 'users':
            tartalom = isAdmin ? (
                <UsersPage
                    token={token}
                    onNavigalas={navigal}
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            ) : (
                <HomePage
                    token={token}
                    onNavigalas={navigal}
                    onKilepes={kilepes}
                />
            )
            break

        case 'characters':
            tartalom = (
                <CharactersPage
                    token={token}
                    onNavigalas={navigal}
                    onSelectCharacter={(id) =>
                        navigal('current-character', { characterId: id })
                    }
                    onNewCharacter={() =>
                        navigal('current-character', { characterId: null })
                    }
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'current-character':
            tartalom = (
                <CurrentCharacterPage
                    token={token}
                    characterId={kivalasztottCharacterId}
                    onCharacterCreated={(newId) => setKivalasztottCharacterId(newId)}
                    onNavigalas={navigal}
                    onVissza={() => navigal('characters')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'monsters':
            tartalom = (
                <MonsterPage
                    token={token}
                    onNavigalas={navigal}
                    onModositas={(m) =>
                        navigal('current-monster', { monsterId: m.id, monster: m })
                    }
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'current-monster':
            tartalom = (
                <CurrentMonsterPage
                    token={token}
                    monsterId={kivalasztottMonsterId}
                    initialMonster={kivalasztottMonster}
                    onNavigalas={navigal}
                    onVissza={() => navigal('monsters')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'locations':
            tartalom = (
                <LocationPage
                    token={token}
                    campId={kivalasztottCampId}
                    onNavigalas={navigal}
                    onSelectLocation={(id, loc) =>
                        navigal('current-location', { locationId: id, location: loc ?? null })
                    }
                    onModositas={(loc) =>
                        navigal('current-location', {
                            locationId: loc?.id ?? loc?.locationId ?? null,
                            location: loc,
                        })
                    }
                    onNewLocation={() =>
                        navigal('current-location', { locationId: null, location: null })
                    }
                    onOpenCurrentLocation={(id, loc) =>
                        navigal('current-location', { locationId: id ?? null, location: loc ?? null })
                    }
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'current-location':
            tartalom = (
                <CurrentLocationPage
                    token={token}
                    locationId={kivalasztottLocationId}
                    initialLocation={kivalasztottLocation}
                    campId={kivalasztottCampId}
                    onLocationCreated={(newId, createdObj) => {
                        setKivalasztottLocationId(newId)
                        if (createdObj) setKivalasztottLocation(createdObj)
                    }}
                    onNavigalas={navigal}
                    onVissza={() => navigal('locations')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'feats':
            tartalom = (
                <FeatsPage
                    token={token}
                    onNavigalas={navigal}
                    onSelectFeat={(id, feat) =>
                        navigal('current-feat', { featId: id ?? null, feat: feat ?? null })
                    }
                    onModositas={(feat) =>
                        navigal('current-feat', {
                            featId: feat?.id ?? null,
                            feat: feat ?? null,
                        })
                    }
                    onNewFeat={() =>
                        navigal('current-feat', { featId: null, feat: null })
                    }
                    onUjFeat={() =>
                        navigal('current-feat', { featId: null, feat: null })
                    }
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'current-feat':
            tartalom = (
                <CurrentFeatPage
                    token={token}
                    featId={kivalasztottFeatId}
                    initialFeat={kivalasztottFeat}
                    onFeatCreated={(newId, createdObj) => {
                        setKivalasztottFeatId(newId)
                        if (createdObj) setKivalasztottFeat(createdObj)
                    }}
                    onNavigalas={navigal}
                    onVissza={() => navigal('feats')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'spells':
            tartalom = (
                <SpellsPage
                    token={token}
                    onNavigalas={navigal}
                    onSelectSpell={(id, spell) =>
                        navigal('current-spell', { spellId: id ?? null, spell: spell ?? null })
                    }
                    onModositas={(spell) =>
                        navigal('current-spell', {
                            spellId: spell?.id ?? null,
                            spell: spell ?? null,
                        })
                    }
                    onNewSpell={() =>
                        navigal('current-spell', { spellId: null, spell: null })
                    }
                    onUjSpell={() =>
                        navigal('current-spell', { spellId: null, spell: null })
                    }
                    onVissza={() => navigal('home')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'current-spell':
            tartalom = (
                <CurrentSpellPage
                    token={token}
                    spellId={kivalasztottSpellId}
                    initialSpell={kivalasztottSpell}
                    onSpellCreated={(newId, createdObj) => {
                        setKivalasztottSpellId(newId)
                        if (createdObj) setKivalasztottSpell(createdObj)
                    }}
                    onNavigalas={navigal}
                    onVissza={() => navigal('spells')}
                    onKilepes={kilepes}
                />
            )
            break

        case 'camp':
            tartalom = (
                <CampPage
                    token={token}
                    onNavigalas={navigal}
                    onUjCamp={() => navigal('current-camp', { campId: null })}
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
                    onCampCreated={(newId) => setKivalasztottCampId(newId)}
                    onNavigalas={navigal}
                    onOpenCampCharacters={(id) =>
                        navigal('camp-characters', { campId: id })
                    }
                    onOpenCampMonsters={(id) =>
                        navigal('camp-monsters', { campId: id })
                    }
                    onOpenCampLocations={(id) =>
                        navigal('camp-locations', { campId: id })
                    }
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

        case 'camp-locations':
            tartalom = (
                <CampLocationPage
                    token={token}
                    campId={kivalasztottCampId}
                    onNavigalas={navigal}
                    onOpenLocations={(id) =>
                        navigal('locations', { campId: id ?? kivalasztottCampId })
                    }
                    onOpenLocationPage={(id) =>
                        navigal('locations', { campId: id ?? kivalasztottCampId })
                    }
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
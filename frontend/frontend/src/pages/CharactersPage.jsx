import { useEffect, useState } from 'react'
import {
    deleteCharacterById,
    getCharacters,
    getCurrentUser,
} from '../api.js'
import './CharacterPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function getCharacterId(karakter) {
    return karakter?.id ?? karakter?.characterId ?? null
}

function getOwnerId(karakter) {
    if (karakter?.userId != null) return Number(karakter.userId)
    if (karakter?.ownerId != null) return Number(karakter.ownerId)
    if (karakter?.user?.id != null) return Number(karakter.user.id)
    if (karakter?.owner?.id != null) return Number(karakter.owner.id)
    if (typeof karakter?.user === 'number' || typeof karakter?.user === 'string') {
        return Number(karakter.user)
    }
    if (typeof karakter?.owner === 'number' || typeof karakter?.owner === 'string') {
        return Number(karakter.owner)
    }
    return null
}

function sajatKarakterE(karakter, currentUserId) {
    if (currentUserId == null) return false
    const ownerId = getOwnerId(karakter)
    if (ownerId == null || Number.isNaN(ownerId)) return false
    return String(ownerId) === String(currentUserId)
}

export default function CharactersPage({
                                           token,
                                           onKilepes,
                                           onVissza,
                                           onSelectCharacter,
                                           onKarakterKivalasztas,
                                           onNewCharacter,
                                       }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [characters, setCharacters] = useState([])
    const [tolt, setTolt] = useState(false)
    const [hiba, setHiba] = useState('')

    const valasztoKezelo = onSelectCharacter ?? onKarakterKivalasztas

    function kezeliAuthVagyHiba(err, alapertelmezettUzenet) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setHiba('You do not have permission for this action')
            return
        }
        setHiba(err?.message || alapertelmezettUzenet)
    }

    async function adatokBetoltese() {
        setTolt(true)
        setHiba('')
        try {
            const [me, list] = await Promise.all([
                getCurrentUser(token),
                getCharacters(token),
            ])
            setCurrentUser(me)
            const osszes = kicsomagolLista(list)
            setCharacters(osszes.filter((karakter) => sajatKarakterE(karakter, me?.id)))
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Failed to load data.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        adatokBetoltese()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    async function karakterTorles(e, id) {
        e.stopPropagation()
        if (id == null) return
        setHiba('')
        try {
            await deleteCharacterById(token, id)
            setCharacters((elozo) =>
                elozo.filter((karakter) => getCharacterId(karakter) !== id)
            )
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Failed to delete character.')
        }
    }

    function handleModositas(e, karakter) {
        e?.stopPropagation()
        const id = getCharacterId(karakter)
        valasztoKezelo?.(id, karakter)
    }

    function handleNewCharacterClick() {
        if (typeof onNewCharacter === 'function') {
            onNewCharacter()
            return
        }
        valasztoKezelo?.(null, null)
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>Characters</h1>
                {currentUser && (
                    <p>
                        Signed in: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                        {currentUser.type ? `, type: ${currentUser.type}` : ''})
                    </p>
                )}
                <div className="gombok">
                    <button type="button" onClick={handleNewCharacterClick}>
                        New Character
                    </button>
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Logout
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}

            {tolt ? (
                <p className="kartya">Loading characters...</p>
            ) : characters.length === 0 ? (
                <p className="kartya">No characters to display yet.</p>
            ) : (
                <div className="lista">
                    {characters.map((karakter, index) => {
                        const id = getCharacterId(karakter)
                        return (
                            <div
                                className="kartya"
                                key={id ?? index}
                                role="button"
                                tabIndex={0}
                                style={{ cursor: 'pointer' }}
                                onClick={() => handleModositas(null, karakter)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault()
                                        handleModositas(null, karakter)
                                    }
                                }}
                            >
                                <h3>{karakter.name}</h3>
                                <p>
                                    Race: {karakter.race || '-'} | Level: {karakter.lvl ?? 1} lvl
                                </p>
                                <p>
                                    HP: {karakter.currentHp ?? karakter.maxHp ?? '-'}/
                                    {karakter.maxHp ?? '-'} | AC: {karakter.ac ?? '-'}
                                </p>
                                <div className="gombok">
                                    <button
                                        type="button"
                                        onClick={(e) => handleModositas(e, karakter)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => karakterTorles(e, id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
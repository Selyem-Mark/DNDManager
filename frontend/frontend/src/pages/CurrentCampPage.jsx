import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

export default function CurrentCampPage({
                                            token,
                                            campId,
                                            onVissza,
                                            onKilepes,
                                            onKampanyKarakterek,
                                            onKampanySzornyek,
                                        }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [camp, setCamp] = useState(null)
    const [sajatCampKarakterek, setSajatCampKarakterek] = useState([])
    const [tolt, setTolt] = useState(false)
    const [hiba, setHiba] = useState('')

    const [characterName, setCharacterName] = useState('')
    const [meghivTolt, setMeghivTolt] = useState(false)
    const [meghivasHiba, setMeghivasHiba] = useState('')
    const [meghivasSiker, setMeghivasSiker] = useState('')

    function kezeliHibat(err, alapUzenet) {
        if (err?.status === 401) {
            onKilepes()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod megtekinteni ezt a campet (403 Forbidden).')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    const isDm =
        currentUser != null &&
        camp != null &&
        String(currentUser.id) === String(camp.dm)

    const isDmOrAdmin =
        currentUser != null &&
        camp != null &&
        (String(currentUser.id) === String(camp.dm) || currentUser.type === 'ADMIN')

    async function betoltes() {
        setTolt(true)
        setHiba('')

        let me = null
        try {
            me = await getCurrentUser(token)
            setCurrentUser(me)
        } catch (_) {
            // Nem kritikus, ha a fejléc user adatai nem jönnek le
        }

        if (campId == null) {
            setHiba('Nincs kiválasztott camp.')
            setTolt(false)
            return
        }

        try {
            const res = await fetch(`/api/camps/${campId}`, {
                headers: { Authorization: 'Bearer ' + token },
            })

            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                const err = new Error(
                    `Hiba a camp betöltésekor (${res.status}): ${bodyText || res.statusText}`
                )
                err.status = res.status
                throw err
            }

            const data = await res.json()
            setCamp(data?.camp ?? data)

            // Saját karakterek betöltése ehhez a kampányhoz
            if (me?.id != null) {
                const [ccRes, charRes] = await Promise.all([
                    fetch('/api/camp-characters?page=0&size=200', {
                        headers: { Authorization: 'Bearer ' + token },
                    }),
                    fetch('/api/characters?page=0&size=200', {
                        headers: { Authorization: 'Bearer ' + token },
                    }),
                ])

                const ccData = ccRes.ok ? await ccRes.json() : []
                const charData = charRes.ok ? await charRes.json() : []

                const allLinks = kicsomagolLista(ccData)
                const allChars = kicsomagolLista(charData)

                const charMap = new Map()
                for (const c of allChars) {
                    if (c?.id != null) charMap.set(String(c.id), c)
                }

                const sajat = allLinks
                    .filter((link) => {
                        const linkCampId = link.camp ?? link.campId ?? link.camp?.id
                        if (String(linkCampId) !== String(campId)) return false

                        const charId = link.character ?? link.characterId ?? link.character?.id
                        const charObj =
                            (typeof link.character === 'object' && link.character) ||
                            charMap.get(String(charId))

                        const ownerId =
                            charObj?.userId ??
                            charObj?.user?.id ??
                            (typeof charObj?.user === 'number' || typeof charObj?.user === 'string'
                                ? charObj.user
                                : null)

                        return ownerId != null && String(ownerId) === String(me.id)
                    })
                    .map((link) => {
                        const charId = link.character ?? link.characterId ?? link.character?.id
                        const charObj =
                            (typeof link.character === 'object' && link.character) ||
                            charMap.get(String(charId))
                        return {
                            ...link,
                            characterId: charId,
                            characterName:
                                link.characterName ?? charObj?.name ?? `Karakter #${charId}`,
                            characterRace: charObj?.race,
                            characterLvl: charObj?.lvl,
                        }
                    })

                setSajatCampKarakterek(sajat)
            } else {
                setSajatCampKarakterek([])
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a camp adatait.')
        } finally {
            setTolt(false)
        }
    }

    async function handleElfogad(link) {
        setMeghivasHiba('')
        setMeghivasSiker('')
        try {
            const res = await fetch(`/api/camp-characters/${link.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token,
                },
                body: JSON.stringify({
                    camp: Number(campId),
                    character: Number(link.characterId),
                    status: 'ACCEPTED',
                }),
            })
            if (!res.ok) {
                const bodyText = await res.text().catch(() => '')
                throw new Error(
                    `Hiba a meghívó elfogadásakor (${res.status}): ${bodyText || res.statusText}`
                )
            }
            setMeghivasSiker(`"${link.characterName}" meghívása elfogadva.`)
            await betoltes()
        } catch (err) {
            setMeghivasHiba(err?.message || 'Nem sikerült elfogadni a meghívót.')
        }
    }

    async function handleInviteCharacter(e) {
        e.preventDefault()
        setMeghivasHiba('')
        setMeghivasSiker('')

        const trimmed = characterName.trim()
        if (!trimmed) {
            setMeghivasHiba('Írd be a meghívandó karakter nevét.')
            return
        }

        setMeghivTolt(true)
        try {
            const headers = {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + token,
            }

            // 1. Karakter kikeresése név alapján
            const searchRes = await fetch(
                `/api/characters?name=${encodeURIComponent(trimmed)}&page=0&size=50`,
                { headers }
            )

            if (!searchRes.ok) {
                const bodyText = await searchRes.text().catch(() => '')
                throw new Error(
                    `Hiba a karakter keresésekor (${searchRes.status}): ${bodyText || searchRes.statusText}`
                )
            }

            const searchData = await searchRes.json()
            const list = kicsomagolLista(searchData)
            const matched = list.find(
                (c) => c.name && c.name.trim().toLowerCase() === trimmed.toLowerCase()
            )

            if (!matched) {
                setMeghivasHiba(`Nem található "${trimmed}" nevű karakter.`)
                return
            }

            // 2. Meghívó létrehozása a kapcsolótáblán ("PENDING" státusszal)
            const inviteRes = await fetch('/api/camp-characters', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    camp: Number(campId),
                    character: matched.id,
                    status: 'PENDING',
                }),
            })

            if (!inviteRes.ok) {
                const bodyText = await inviteRes.text().catch(() => '')
                throw new Error(
                    `Hiba a meghívó küldésekor (${inviteRes.status}): ${bodyText || inviteRes.statusText}`
                )
            }

            setMeghivasSiker(`Meghívó elküldve "${matched.name}" karakternek (PENDING).`)
            setCharacterName('')
            await betoltes()
        } catch (err) {
            setMeghivasHiba(err?.message || 'Nem sikerült elküldeni a meghívót.')
        } finally {
            setMeghivTolt(false)
        }
    }

    useEffect(() => {
        betoltes()
        setCharacterName('')
        setMeghivasHiba('')
        setMeghivasSiker('')
    }, [token, campId])

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>{camp?.name ? camp.name : `Camp #${campId ?? ''}`}</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}
                <div className="gombok">
                    {isDmOrAdmin && typeof onKampanyKarakterek === 'function' && (
                        <button type="button" onClick={() => onKampanyKarakterek(campId)}>
                            Kampánykarakterek
                        </button>
                    )}
                    {isDm && typeof onKampanySzornyek === 'function' && (
                        <button type="button" onClick={() => onKampanySzornyek(campId)}>
                            Kampányszörnyek
                        </button>
                    )}
                    <button type="button" onClick={onVissza}>
                        Vissza a campekhez
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="hiba">{hiba}</p>}

            {tolt ? (
                <p className="kartya">Camp betöltése...</p>
            ) : camp ? (
                <>
                    <div className="kartya">
                        <h2>Részletek</h2>
                        <p>
                            <strong>DM ID:</strong> {camp.dm ?? '-'}
                        </p>
                        <p>
                            <strong>Session:</strong> {camp.sessionNumber ?? 0}
                        </p>
                        <p>
                            <strong>Helyszín:</strong> {camp.currentLocation || '-'}
                        </p>
                        <p>
                            <strong>Környezet (setting):</strong> {camp.setting || '-'}
                        </p>
                        <p>
                            <strong>Státusz:</strong> {camp.status || '-'}
                        </p>
                        <p>
                            <strong>Kezdés:</strong> {camp.campStart || '-'}
                        </p>
                        <p>
                            <strong>Leírás:</strong> {camp.desc || '-'}
                        </p>
                        {isDmOrAdmin && (
                            <p>
                                <strong>DM jegyzet:</strong> {camp.dmNote || '-'}
                            </p>
                        )}
                        {isDmOrAdmin && (
                            <form onSubmit={handleInviteCharacter} className="urlap">
                                <label htmlFor="inviteCharacterInput">
                                    Karakter meghívása (név alapján)
                                </label>
                                <input
                                    id="inviteCharacterInput"
                                    type="text"
                                    value={characterName}
                                    onChange={(e) => setCharacterName(e.target.value)}
                                    placeholder="Add meg a karakter nevét..."
                                    disabled={meghivTolt}
                                />
                                <button type="submit" disabled={meghivTolt}>
                                    {meghivTolt ? 'Meghívás...' : 'Invite Character'}
                                </button>
                            </form>
                        )}

                        {meghivasHiba && <p className="hiba">{meghivasHiba}</p>}
                        {meghivasSiker && <p>{meghivasSiker}</p>}
                    </div>

                    <div className="kartya">
                        <h2>Saját karaktereim ebben a campben</h2>
                        {sajatCampKarakterek.length === 0 ? (
                            <p>Ehhez a camphez még nincs saját karaktered rendelve vagy meghívva.</p>
                        ) : (
                            <ul>
                                {sajatCampKarakterek.map((item) => (
                                    <li key={item.id}>
                                        <strong>{item.characterName}</strong>
                                        {item.characterRace || item.characterLvl
                                            ? ` (${item.characterRace ?? ''}${
                                                item.characterRace && item.characterLvl ? ', ' : ''
                                            }${item.characterLvl ? `Szint ${item.characterLvl}` : ''})`
                                            : ''}{' '}
                                        — Állapot: <strong>{item.status || 'UNKNOWN'}</strong>
                                        {item.status === 'PENDING' && (
                                            <>
                                                {' '}
                                                <button
                                                    type="button"
                                                    onClick={() => handleElfogad(item)}
                                                >
                                                    Meghívás elfogadása
                                                </button>
                                            </>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </>
            ) : null}
        </div>
    )
}
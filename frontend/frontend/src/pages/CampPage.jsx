import { useEffect, useMemo, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './CampPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function getCampId(camp) {
    return camp?.id ?? camp?.campId ?? camp?.camp_id ?? null
}

function getCampName(camp, fallbackId) {
    const name = camp?.name ?? camp?.title ?? camp?.campName
    if (name && String(name).trim()) return String(name).trim()
    return fallbackId != null ? `Kampány #${fallbackId}` : 'Névtelen kampány'
}

function getCampDesc(camp) {
    return camp?.desc ?? camp?.description ?? ''
}

function getCampDmId(camp) {
    if (camp?.dmId != null) return Number(camp.dmId)
    if (typeof camp?.dm === 'number') return camp.dm
    if (camp?.dm?.id != null) return Number(camp.dm.id)
    if (camp?.userId != null) return Number(camp.userId)
    if (camp?.ownerId != null) return Number(camp.ownerId)
    if (camp?.user?.id != null) return Number(camp.user.id)
    if (camp?.owner?.id != null) return Number(camp.owner.id)
    return null
}

function getCharacterOwnerId(character) {
    if (!character) return null
    if (character?.userId != null) return Number(character.userId)
    if (character?.ownerId != null) return Number(character.ownerId)
    if (character?.user?.id != null) return Number(character.user.id)
    if (character?.owner?.id != null) return Number(character.owner.id)
    if (typeof character?.user === 'number' || typeof character?.user === 'string') {
        return Number(character.user)
    }
    if (typeof character?.owner === 'number' || typeof character?.owner === 'string') {
        return Number(character.owner)
    }
    return null
}

export default function CampPage({
                                     token,
                                     onNavigalas,
                                     onSelectCamp,
                                     onOpenCamp,
                                     onVissza,
                                     onKilepes,
                                 }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [camps, setCamps] = useState([])
    const [campCharacters, setCampCharacters] = useState([])
    const [characters, setCharacters] = useState([])

    const [ujNev, setUjNev] = useState('')
    const [ujLeiras, setUjLeiras] = useState('')

    const [tolt, setTolt] = useState(false)
    const [letrehozasFolyamatban, setLetrehozasFolyamatban] = useState(false)
    const [torlesFolyamatbanId, setTorlesFolyamatbanId] = useState(null)
    const [elfogadasFolyamatbanId, setElfogadasFolyamatbanId] = useState(null)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    function kezeliHibat(err, alapUzenet) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod ehhez a művelethez')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    async function betoltKampanyokat() {
        setTolt(true)
        setHiba('')
        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            const headers = { Authorization: 'Bearer ' + token }

            const [campsRes, ccRes, charRes] = await Promise.all([
                fetch('/api/camps?page=0&size=500', { method: 'GET', headers }),
                fetch('/api/camp-characters?page=0&size=500', { method: 'GET', headers }).catch(() => null),
                fetch('/api/characters?page=0&size=500', { method: 'GET', headers }).catch(() => null),
            ])

            if (campsRes.status === 401) {
                onKilepes?.()
                return
            }

            if (!campsRes.ok) {
                const err = new Error(
                    `Hiba a kampányok betöltésekor`
                )
                err.status = campsRes.status
                throw err
            }

            setCamps(kicsomagolLista(await campsRes.json()))
            setCampCharacters(ccRes && ccRes.ok ? kicsomagolLista(await ccRes.json()) : [])
            setCharacters(charRes && charRes.ok ? kicsomagolLista(await charRes.json()) : [])
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a kampányokat.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!token) return
        betoltKampanyokat()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    const currentUserId = currentUser?.id != null ? String(currentUser.id) : null

    const sajatKarakterMap = useMemo(() => {
        const map = new Map()
        if (!currentUserId) return map
        for (const c of characters) {
            if (c?.id == null) continue
            const ownerId = getCharacterOwnerId(c)
            if (ownerId != null && !Number.isNaN(ownerId) && String(ownerId) === currentUserId) {
                map.set(String(c.id), c)
            }
        }
        return map
    }, [characters, currentUserId])

    const campMap = useMemo(() => {
        const map = new Map()
        for (const camp of camps) {
            const id = getCampId(camp)
            if (id != null) map.set(String(id), camp)
        }
        return map
    }, [camps])

    const meghivasok = useMemo(() => {
        if (!currentUserId) return []
        return campCharacters
            .filter((link) => {
                const status = String(link?.status ?? '').toUpperCase()
                if (status !== 'INVITED') return false
                const charId = link?.character ?? link?.characterId ?? link?.character?.id
                return charId != null && sajatKarakterMap.has(String(charId))
            })
            .map((link) => {
                const charId = String(link?.character ?? link?.characterId ?? link?.character?.id)
                const cId = String(link?.camp ?? link?.campId ?? link?.camp?.id ?? '')
                const charObj = sajatKarakterMap.get(charId)
                const campObj = campMap.get(cId)

                return {
                    linkId: link?.id,
                    campId: cId,
                    campName: campObj ? getCampName(campObj, cId) : `Kampány #${cId}`,
                    characterId: charId,
                    characterName:
                        link?.characterName ??
                        charObj?.name ??
                        (typeof link?.character === 'object' ? link?.character?.name : null) ??
                        `Karakter #${charId}`,
                }
            })
    }, [campCharacters, currentUserId, sajatKarakterMap, campMap])

    async function handleAcceptInvite(meghivas) {
        if (!meghivas?.linkId) return
        setHiba('')
        setSiker('')
        setElfogadasFolyamatbanId(meghivas.linkId)

        try {
            const payload = {
                camp: Number(meghivas.campId),
                character: Number(meghivas.characterId),
                status: 'ACTIVE',
            }

            const res = await fetch(`/api/camp-characters/${meghivas.linkId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token,
                },
                body: JSON.stringify(payload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a meghívás elfogadásakor`
                )
                err.status = res.status
                throw err
            }

            setSiker(
                `"${meghivas.characterName}" elfogadta a meghívást a(z) "${meghivas.campName}" kampányba.`
            )
            await betoltKampanyokat()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült elfogadni a meghívást.')
        } finally {
            setElfogadasFolyamatbanId(null)
        }
    }

    function handleOpenCamp(camp) {
        const id = getCampId(camp)
        if (typeof onSelectCamp === 'function') {
            onSelectCamp(id, camp)
            return
        }
        if (typeof onOpenCamp === 'function') {
            onOpenCamp(id, camp)
            return
        }
        onNavigalas?.('current-camp', { campId: id, camp })
    }

    async function handleCreateCamp(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = ujNev.trim()
        if (!trimmedName) {
            setHiba('Add meg az új kampány nevét.')
            return
        }

        const dmId = currentUser?.id != null ? Number(currentUser.id) : null
        const payload = {
            name: trimmedName,
            desc: ujLeiras.trim() || null,
            dm: dmId,
        }

        setLetrehozasFolyamatban(true)
        try {
            const res = await fetch('/api/camps', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token,
                },
                body: JSON.stringify(payload),
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a kampány létrehozásakor`
                )
                err.status = res.status
                throw err
            }

            setUjNev('')
            setUjLeiras('')
            setSiker(`"${trimmedName}" kampány létrehozva.`)
            await betoltKampanyokat()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült létrehozni a kampányt.')
        } finally {
            setLetrehozasFolyamatban(false)
        }
    }

    async function handleDeleteCamp(camp) {
        const id = getCampId(camp)
        if (id == null) return

        const dmId = getCampDmId(camp)
        const isDm = currentUserId != null && dmId != null && String(dmId) === currentUserId
        if (!isDm) {
            setHiba('Csak a kampány DM-je törölheti a kampányt.')
            return
        }

        const nev = getCampName(camp, id)
        if (!window.confirm(`Biztosan törölni szeretnéd a(z) "${nev}" kampányt?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/camps/${id}`, {
                method: 'DELETE',
                headers: { Authorization: 'Bearer ' + token },
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a kampány törlésekor`
                )
                err.status = res.status
                throw err
            }

            setCamps((elozo) => elozo.filter((item) => getCampId(item) !== id))
            setSiker(`"${nev}" kampány törölve.`)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült törölni a kampányt.')
        } finally {
            setTorlesFolyamatbanId(null)
        }
    }

    function handleBack() {
        if (typeof onVissza === 'function') {
            onVissza()
            return
        }
        onNavigalas?.('home')
    }

    return (
        <div className="dnd-camp-lista-oldal">
            <div className="dnd-camp-lista-fejlec">
                <div>
                    <h1>Kampányok</h1>
                    <span className="dnd-camp-lista-alcim">
                        {currentUser
                            ? `Bejelentkezve: ${currentUser.username} (#${currentUser.id})`
                            : 'Kampányok kezelése és megnyitása'}
                    </span>
                </div>

                <div className="dnd-camp-lista-gombok">
                    <button type="button" onClick={handleBack}>
                        Vissza
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-camp-lista-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-lista-siker">{siker}</p>}

            <div className="dnd-camp-lista-keret">
                {meghivasok.length > 0 && (
                    <div className="dnd-camp-meghivas-sav">
                        <h2>Beérkezett meghívások</h2>
                        <div className="dnd-camp-meghivas-lista">
                            {meghivasok.map((meghivas) => (
                                <div key={meghivas.linkId} className="dnd-camp-meghivas-sor">
                                    <span>
                                        <strong>{meghivas.characterName}</strong> meghívást kapott a(z){' '}
                                        <strong>{meghivas.campName}</strong> kampányba.
                                    </span>
                                    <button
                                        type="button"
                                        disabled={elfogadasFolyamatbanId === meghivas.linkId || tolt}
                                        onClick={() => handleAcceptInvite(meghivas)}
                                    >
                                        {elfogadasFolyamatbanId === meghivas.linkId
                                            ? 'Elfogadás...'
                                            : 'Meghívás elfogadása'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <form className="dnd-camp-uj-urlap" onSubmit={handleCreateCamp}>
                    <input
                        type="text"
                        placeholder="Új kampány neve *"
                        value={ujNev}
                        onChange={(e) => setUjNev(e.target.value)}
                        required
                    />
                    <input
                        type="text"
                        placeholder="Rövid leírás (opcionális)"
                        value={ujLeiras}
                        onChange={(e) => setUjLeiras(e.target.value)}
                    />
                    <button type="submit" disabled={letrehozasFolyamatban}>
                        {letrehozasFolyamatban ? 'Létrehozás...' : 'Új kampány'}
                    </button>
                </form>

                {tolt ? (
                    <p>Kampányok betöltése...</p>
                ) : camps.length === 0 ? (
                    <p>Még nincs egyetlen kampány sem.</p>
                ) : (
                    <div className="dnd-camp-racs">
                        {camps.map((camp, idx) => {
                            const id = getCampId(camp)
                            const nev = getCampName(camp, id)
                            const leiras = getCampDesc(camp)
                            const dmId = getCampDmId(camp)
                            const isDm =
                                currentUserId != null && dmId != null && String(dmId) === currentUserId
                            const torlesFolyamatban =
                                id != null && torlesFolyamatbanId === id

                            return (
                                <div key={id ?? idx} className="dnd-camp-kartya">
                                    <div>
                                        <h2 className="dnd-camp-kartya-cim">{nev}</h2>
                                        <span className="dnd-camp-kartya-meta">
                                            {id != null ? `ID: #${id}` : ''}
                                            {dmId != null ? ` • DM: #${dmId}` : ''}
                                        </span>
                                    </div>

                                    {leiras ? (
                                        <p className="dnd-camp-kartya-leiras">{leiras}</p>
                                    ) : (
                                        <p
                                            className="dnd-camp-kartya-leiras"
                                            style={{ opacity: 0.7 }}
                                        >
                                            Nincs leírás megadva.
                                        </p>
                                    )}

                                    <div className="dnd-camp-kartya-gombok">
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleOpenCamp(camp)}
                                        >
                                            Megnyitás
                                        </button>
                                        {isDm && (
                                            <button
                                                type="button"
                                                disabled={id == null || torlesFolyamatban}
                                                onClick={() => handleDeleteCamp(camp)}
                                            >
                                                {torlesFolyamatban ? 'Törlés...' : 'Törlés'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
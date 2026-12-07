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
    return fallbackId != null ? `Campaign #${fallbackId}` : 'Unnamed Campaign'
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
            setHiba('You do not have permission for this action')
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
                const err = new Error('Error loading campaigns')
                err.status = campsRes.status
                throw err
            }

            setCamps(kicsomagolLista(await campsRes.json()))
            setCampCharacters(ccRes && ccRes.ok ? kicsomagolLista(await ccRes.json()) : [])
            setCharacters(charRes && charRes.ok ? kicsomagolLista(await charRes.json()) : [])
        } catch (err) {
            kezeliHibat(err, 'Failed to load campaigns.')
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
                    campName: campObj ? getCampName(campObj, cId) : `Campaign #${cId}`,
                    characterId: charId,
                    characterName:
                        link?.characterName ??
                        charObj?.name ??
                        (typeof link?.character === 'object' ? link?.character?.name : null) ??
                        `Character #${charId}`,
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
                const err = new Error('Error accepting invitation')
                err.status = res.status
                throw err
            }

            setSiker(
                `"${meghivas.characterName}" accepted the invitation to "${meghivas.campName}".`
            )
            await betoltKampanyokat()
        } catch (err) {
            kezeliHibat(err, 'Failed to accept invitation.')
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
            setHiba('Enter a name for the new campaign.')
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
                const err = new Error('Error creating campaign')
                err.status = res.status
                throw err
            }

            setUjNev('')
            setUjLeiras('')
            setSiker(`Campaign "${trimmedName}" created.`)
            await betoltKampanyokat()
        } catch (err) {
            kezeliHibat(err, 'Failed to create campaign.')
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
            setHiba('Only the campaign DM can delete the campaign.')
            return
        }

        const nev = getCampName(camp, id)
        if (!window.confirm(`Are you sure you want to delete "${nev}"?`)) {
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
                const err = new Error('Error deleting campaign')
                err.status = res.status
                throw err
            }

            setCamps((elozo) => elozo.filter((item) => getCampId(item) !== id))
            setSiker(`Campaign "${nev}" deleted.`)
        } catch (err) {
            kezeliHibat(err, 'Failed to delete campaign.')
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
                    <h1>Campaigns</h1>
                    <span className="dnd-camp-lista-alcim">
                        {currentUser
                            ? `Signed in: ${currentUser.username} (#${currentUser.id})`
                            : 'Manage and open campaigns'}
                    </span>
                </div>

                <div className="dnd-camp-lista-gombok">
                    <button type="button" onClick={handleBack}>
                        Back
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Logout
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-camp-lista-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-lista-siker">{siker}</p>}

            <div className="dnd-camp-lista-keret">
                {meghivasok.length > 0 && (
                    <div className="dnd-camp-meghivas-sav">
                        <h2>Incoming Invitations</h2>
                        <div className="dnd-camp-meghivas-lista">
                            {meghivasok.map((meghivas) => (
                                <div key={meghivas.linkId} className="dnd-camp-meghivas-sor">
                                    <span>
                                        <strong>{meghivas.characterName}</strong> was invited to{' '}
                                        <strong>{meghivas.campName}</strong>.
                                    </span>
                                    <button
                                        type="button"
                                        disabled={elfogadasFolyamatbanId === meghivas.linkId || tolt}
                                        onClick={() => handleAcceptInvite(meghivas)}
                                    >
                                        {elfogadasFolyamatbanId === meghivas.linkId
                                            ? 'Accepting...'
                                            : 'Accept Invitation'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <form className="dnd-camp-uj-urlap" onSubmit={handleCreateCamp}>
                    <input
                        type="text"
                        placeholder="New campaign name *"
                        value={ujNev}
                        onChange={(e) => setUjNev(e.target.value)}
                        required
                    />
                    <input
                        type="text"
                        placeholder="Short description (optional)"
                        value={ujLeiras}
                        onChange={(e) => setUjLeiras(e.target.value)}
                    />
                    <button type="submit" disabled={letrehozasFolyamatban}>
                        {letrehozasFolyamatban ? 'Creating...' : 'New Campaign'}
                    </button>
                </form>

                {tolt ? (
                    <p>Loading campaigns...</p>
                ) : camps.length === 0 ? (
                    <p>No campaigns yet.</p>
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
                                            No description provided.
                                        </p>
                                    )}

                                    <div className="dnd-camp-kartya-gombok">
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleOpenCamp(camp)}
                                        >
                                            Open
                                        </button>
                                        {isDm && (
                                            <button
                                                type="button"
                                                disabled={id == null || torlesFolyamatban}
                                                onClick={() => handleDeleteCamp(camp)}
                                            >
                                                {torlesFolyamatban ? 'Deleting...' : 'Delete'}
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
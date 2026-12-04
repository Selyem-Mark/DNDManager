import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './CurrentCampPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function getLocationId(loc) {
    return loc?.id ?? loc?.locationId ?? loc?.location_id ?? null
}

function getLocationName(loc, fallbackId) {
    const name = loc?.name ?? loc?.title ?? loc?.locationName
    if (name && String(name).trim()) return String(name).trim()
    return fallbackId != null ? `Helyszín #${fallbackId}` : 'Névtelen helyszín'
}

function getLocationLabel(loc) {
    const id = getLocationId(loc)
    const name = loc?.name ?? loc?.title ?? loc?.locationName
    const type = loc?.type ? ` (${loc.type})` : ''
    if (name && String(name).trim()) {
        return `${String(name).trim()}${type}${id != null ? ` [#${id}]` : ''}`
    }
    return id != null ? `Sablon #${id}${type}` : 'Névtelen sablon'
}

function getOwnerId(loc, fallbackUserId) {
    if (loc?.ownerId != null) return Number(loc.ownerId)
    if (loc?.userId != null) return Number(loc.userId)
    if (typeof loc?.owner === 'number' || typeof loc?.owner === 'string') return Number(loc.owner)
    if (loc?.owner?.id != null) return Number(loc.owner.id)
    if (typeof loc?.user === 'number' || typeof loc?.user === 'string') return Number(loc.user)
    if (loc?.user?.id != null) return Number(loc.user.id)
    if (fallbackUserId != null) return Number(fallbackUserId)
    return null
}

function isOwnLocation(loc, currentUserId) {
    if (currentUserId == null) return false
    const ownerId = getOwnerId(loc, null)
    return ownerId != null && !Number.isNaN(ownerId) && String(ownerId) === String(currentUserId)
}

export default function CampLocationPage({
                                             token,
                                             campId,
                                             onNavigalas,
                                             onOpenCurrentLocation,
                                             onVissza,
                                             onKilepes,
                                         }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [locations, setLocations] = useState([])
    const [templateLocations, setTemplateLocations] = useState([])
    const [selectedTemplateId, setSelectedTemplateId] = useState('')

    // Mini létrehozó állapotok
    const [miniName, setMiniName] = useState('')
    const [miniType, setMiniType] = useState('')
    const [miniDesc, setMiniDesc] = useState('')
    const [miniDmNote, setMiniDmNote] = useState('')

    const [tolt, setTolt] = useState(false)
    const [letrehozasFolyamatban, setLetrehozasFolyamatban] = useState(false)
    const [torlesFolyamatbanId, setTorlesFolyamatbanId] = useState(null)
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

    function handleTemplateSelect(e) {
        const val = e.target.value
        setSelectedTemplateId(val)
        if (!val) return

        const tpl = templateLocations.find((item) => String(getLocationId(item)) === String(val))
        if (!tpl) return

        setMiniName(tpl?.name ?? '')
        setMiniType(tpl?.type ?? '')
        setMiniDesc(tpl?.desc ?? '')
        setMiniDmNote(tpl?.dmNote ?? '')
        setSiker(`Sablon betöltve: "${tpl?.name ?? 'Névtelen sablon'}".`)
    }

    async function betoltes() {
        setTolt(true)
        setHiba('')
        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            const res = await fetch('/api/locations?page=0&size=500', {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a helyszínek betöltésekor`
                )
                err.status = res.status
                throw err
            }

            const all = kicsomagolLista(await res.json())
            const activeUserId = me?.id ?? currentUser?.id ?? null

            // A sablon kiválasztónál minden sablon marad, a helyszínlistában csak a sajátok
            setTemplateLocations(all.filter((l) => Boolean(l?.isTemplate)))
            setLocations(
                all.filter((l) => !Boolean(l?.isTemplate) && isOwnLocation(l, activeUserId))
            )
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a helyszíneket.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!token) return
        betoltes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, campId])

    function handleGoToCurrentLocation(loc = null) {
        const id = loc ? getLocationId(loc) : null
        if (typeof onOpenCurrentLocation === 'function') {
            onOpenCurrentLocation(id, loc)
            return
        }
        onNavigalas?.('current-location', {
            locationId: id,
            location: loc,
            campId,
        })
    }

    async function handleMiniCreate(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = miniName.trim()
        if (!trimmedName) {
            setHiba('Add meg az új helyszín nevét.')
            return
        }

        const resolvedUser = getOwnerId(null, currentUser?.id)
        if (resolvedUser == null) {
            setHiba('Nem sikerült azonosítani a felhasználót.')
            return
        }

        const payload = {
            name: trimmedName,
            type: miniType.trim() || null,
            isTemplate: false,
            desc: miniDesc.trim() || null,
            dmNote: miniDmNote.trim() || null,
            user: resolvedUser,
        }

        setLetrehozasFolyamatban(true)
        try {
            const res = await fetch('/api/locations', {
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
                    `Hiba létrehozáskor`
                )
                err.status = res.status
                throw err
            }

            setSelectedTemplateId('')
            setMiniName('')
            setMiniType('')
            setMiniDesc('')
            setMiniDmNote('')
            setSiker(`"${trimmedName}" helyszín létrehozva.`)
            await betoltes()
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült létrehozni a helyszínt.')
        } finally {
            setLetrehozasFolyamatban(false)
        }
    }

    async function handleDelete(loc) {
        const id = getLocationId(loc)
        if (id == null) return

        const nev = getLocationName(loc, id)
        if (!window.confirm(`Biztosan törölni szeretnéd a(z) "${nev}" helyszínt?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/locations/${id}`, {
                method: 'DELETE',
                headers: { Authorization: 'Bearer ' + token },
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error(
                    `Hiba a törléskor`
                )
                err.status = res.status
                throw err
            }

            setLocations((elozo) => elozo.filter((item) => getLocationId(item) !== id))
            setSiker(`"${nev}" helyszín törölve.`)
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült törölni a helyszínt.')
        } finally {
            setTorlesFolyamatbanId(null)
        }
    }

    return (
        <div className="dnd-camp-oldal">
            <div className="dnd-camp-fejlec-sav">
                <div>
                    <h1>
                        {campId != null
                            ? `Kampány #${campId} – Helyszínek kezelése`
                            : 'Kampányhelyszínek kezelése'}
                    </h1>
                    {currentUser && (
                        <span>
                            Felhasználó: <strong>{currentUser.username}</strong> (#{currentUser.id})
                        </span>
                    )}
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Vissza a kampányhoz
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-camp-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-siker">{siker}</p>}

            <div className="dnd-camp-lap" style={{ marginBottom: '18px' }}>
                <form onSubmit={handleMiniCreate} className="dnd-camp-blokk">
                    <h2 className="dnd-camp-blokk-cim">GYORS LÉTREHOZÓ (MINI LÉTREHOZÓ)</h2>

                    <div className="dnd-camp-meta-racs">
                        <div className="dnd-camp-meta-mezo">
                            <span className="dnd-camp-felirat">SABLON HELYSZÍNEK</span>
                            <select
                                className="dnd-camp-select"
                                value={selectedTemplateId}
                                onChange={handleTemplateSelect}
                            >
                                <option value="">-- Válassz sablont --</option>
                                {templateLocations.map((tpl, idx) => {
                                    const tplId = getLocationId(tpl)
                                    if (tplId == null) return null
                                    return (
                                        <option key={tplId ?? idx} value={String(tplId)}>
                                            {getLocationLabel(tpl)}
                                        </option>
                                    )
                                })}
                            </select>
                        </div>

                        <div className="dnd-camp-meta-mezo">
                            <span className="dnd-camp-felirat">NÉV *</span>
                            <input
                                type="text"
                                className="dnd-camp-input"
                                value={miniName}
                                onChange={(e) => setMiniName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="dnd-camp-meta-mezo">
                            <span className="dnd-camp-felirat">TÍPUS</span>
                            <input
                                type="text"
                                className="dnd-camp-input"
                                value={miniType}
                                onChange={(e) => setMiniType(e.target.value)}
                            />
                        </div>

                        <div className="dnd-camp-meta-mezo">
                            <span className="dnd-camp-felirat">LEÍRÁS</span>
                            <input
                                type="text"
                                className="dnd-camp-input"
                                value={miniDesc}
                                onChange={(e) => setMiniDesc(e.target.value)}
                            />
                        </div>

                        <div className="dnd-camp-meta-mezo">
                            <span className="dnd-camp-felirat">DM JEGYZET</span>
                            <input
                                type="text"
                                className="dnd-camp-input"
                                value={miniDmNote}
                                onChange={(e) => setMiniDmNote(e.target.value)}
                            />
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            gap: '12px',
                            marginTop: '6px',
                            flexWrap: 'wrap',
                        }}
                    >
                        <div className="dnd-camp-gombok">
                            <button type="submit" disabled={letrehozasFolyamatban}>
                                {letrehozasFolyamatban ? 'Létrehozás...' : 'Helyszín létrehozása'}
                            </button>
                            <button type="button" onClick={() => handleGoToCurrentLocation(null)}>
                                Teljes szerkesztő (Current Location)
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            <div className="dnd-camp-lap">
                <h2 className="dnd-camp-blokk-cim" style={{ marginBottom: '14px' }}>
                    HELYSZÍNEK
                </h2>

                {tolt ? (
                    <p>Helyszínek betöltése...</p>
                ) : locations.length === 0 ? (
                    <p>Még nincs saját helyszín a listában.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                            gap: '14px',
                        }}
                    >
                        {locations.map((loc, idx) => {
                            const id = getLocationId(loc)
                            const nev = getLocationName(loc, id)
                            const torlesFolyamatban =
                                id != null && torlesFolyamatbanId === id

                            return (
                                <div key={id ?? idx} className="dnd-camp-blokk">
                                    <div>
                                        <h3 className="dnd-camp-blokk-cim">{nev}</h3>
                                        <span className="dnd-camp-felirat">
                                            {id != null ? `ID: #${id}` : ''}
                                            {loc?.type ? ` • Típus: ${loc.type}` : ''}
                                        </span>
                                    </div>

                                    {loc?.desc && (
                                        <p style={{ margin: '2px 0', fontSize: '0.9rem' }}>
                                            {loc.desc}
                                        </p>
                                    )}

                                    {loc?.dmNote && (
                                        <p
                                            style={{
                                                margin: '2px 0',
                                                fontSize: '0.85rem',
                                                color: '#5c4f42',
                                            }}
                                        >
                                            DM: {loc.dmNote}
                                        </p>
                                    )}

                                    <div
                                        className="dnd-camp-gombok"
                                        style={{
                                            marginTop: 'auto',
                                            paddingTop: '8px',
                                            borderTop: '1px solid #b8a78e',
                                        }}
                                    >
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleGoToCurrentLocation(loc)}
                                        >
                                            Módosítás
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleDelete(loc)}
                                        >
                                            {torlesFolyamatban ? 'Törlés...' : 'Törlés'}
                                        </button>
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
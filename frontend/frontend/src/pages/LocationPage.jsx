import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './LocationPage.css'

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

function getLocationDesc(loc) {
    return loc?.desc ?? loc?.description ?? loc?.note ?? ''
}

function getOwnerId(loc) {
    if (loc?.ownerId != null) return Number(loc.ownerId)
    if (loc?.userId != null) return Number(loc.userId)
    if (typeof loc?.owner === 'number') return loc.owner
    if (loc?.owner?.id != null) return Number(loc.owner.id)
    if (typeof loc?.user === 'number') return loc.user
    if (loc?.user?.id != null) return Number(loc.user.id)
    return null
}

function sajatHelyszinE(loc, currentUserId) {
    if (Boolean(loc?.isTemplate)) return false
    const ownerId = getOwnerId(loc)
    if (currentUserId == null || ownerId == null) return true
    return String(ownerId) === String(currentUserId)
}

export default function LocationPage({
                                         token,
                                         campId,
                                         onNavigalas,
                                         onSelectLocation,
                                         onModositas,
                                         onNewLocation,
                                         onUjLocation,
                                         onVissza,
                                         onKilepes,
                                     }) {
    const [locations, setLocations] = useState([])
    const [tolt, setTolt] = useState(false)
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

    async function betoltHelyszineket() {
        setTolt(true)
        setHiba('')
        try {
            const me = await getCurrentUser(token).catch(() => null)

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

            const data = await res.json()
            const osszes = kicsomagolLista(data)
            setLocations(osszes.filter((loc) => sajatHelyszinE(loc, me?.id)))
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a helyszíneket.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!token) return
        betoltHelyszineket()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    function handleNewClick() {
        if (typeof onNewLocation === 'function') {
            onNewLocation()
            return
        }
        if (typeof onUjLocation === 'function') {
            onUjLocation()
            return
        }
        onNavigalas?.('current-location', { locationId: null, location: null })
    }

    function handleEditClick(loc) {
        const id = getLocationId(loc)
        if (typeof onModositas === 'function') {
            onModositas(loc)
            return
        }
        if (typeof onSelectLocation === 'function') {
            onSelectLocation(id, loc)
            return
        }
        onNavigalas?.('current-location', { locationId: id, location: loc })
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

    function handleBackClick() {
        if (typeof onVissza === 'function') {
            onVissza()
            return
        }
        if (campId != null) {
            onNavigalas?.('camp-locations', { campId })
            return
        }
        onNavigalas?.('home')
    }

    return (
        <div className="dnd-loc-oldal">
            <div className="dnd-loc-fejlec">
                <div>
                    <h1>Helyszínek</h1>
                    <span className="dnd-loc-alcim">Saját mentett helyszínek kezelése</span>
                </div>

                <div className="dnd-loc-gombok">
                    <button type="button" onClick={handleNewClick}>
                        New Location
                    </button>
                    <button type="button" onClick={handleBackClick}>
                        Vissza
                    </button>
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-loc-hiba">{hiba}</p>}
            {siker && <p className="dnd-loc-siker">{siker}</p>}

            <div className="dnd-loc-lap">
                {tolt ? (
                    <p>Helyszínek betöltése...</p>
                ) : locations.length === 0 ? (
                    <p>Még nincs saját helyszíned.</p>
                ) : (
                    <div className="dnd-loc-racs">
                        {locations.map((loc, idx) => {
                            const id = getLocationId(loc)
                            const nev = getLocationName(loc, id)
                            const leiras = getLocationDesc(loc)
                            const torlesFolyamatban =
                                id != null && torlesFolyamatbanId === id

                            return (
                                <div key={id ?? idx} className="dnd-loc-kartya">
                                    <div>
                                        <h2 className="dnd-loc-kartya-cim">{nev}</h2>
                                        <span className="dnd-loc-kartya-meta">
                                            {id != null ? `ID: #${id}` : ''}
                                            {loc?.type ? ` • ${loc.type}` : ''}
                                        </span>
                                    </div>

                                    {leiras ? (
                                        <p className="dnd-loc-kartya-leiras">{leiras}</p>
                                    ) : (
                                        <p className="dnd-loc-kartya-leiras dnd-loc-kartya-ures">
                                            Nincs leírás megadva.
                                        </p>
                                    )}

                                    <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleEditClick(loc)}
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
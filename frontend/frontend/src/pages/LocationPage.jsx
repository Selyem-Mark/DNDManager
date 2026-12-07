import { useEffect, useState } from 'react'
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
    return fallbackId != null ? `Location #${fallbackId}` : 'Unnamed Location'
}

function getLocationDesc(loc) {
    return loc?.desc ?? loc?.description ?? loc?.note ?? ''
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
    const [search, setSearch] = useState('')
    const [typeFilter, setTypeFilter] = useState('')
    const [megnyitottLocation, setMegnyitottLocation] = useState(null)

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
            setHiba('You do not have permission for this action')
            return
        }
        setHiba(err?.message || alapUzenet)
    }

    async function betoltHelyszineket(nameQuery = search, typeQuery = typeFilter) {
        setTolt(true)
        setHiba('')
        try {
            const params = new URLSearchParams({ page: '0', size: '500' })
            if (nameQuery.trim()) {
                params.set('name', nameQuery.trim())
            }

            const res = await fetch(`/api/locations?${params.toString()}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error loading locations')
                err.status = res.status
                throw err
            }

            const data = await res.json()
            const trimmedType = typeQuery.trim().toLowerCase()
            const sajatVagyNemSablon = kicsomagolLista(data)
                .filter((loc) => !loc?.isTemplate)
                .filter((loc) => {
                    if (!trimmedType) return true
                    return String(loc?.type ?? '').toLowerCase().includes(trimmedType)
                })

            setLocations(sajatVagyNemSablon)
        } catch (err) {
            kezeliHibat(err, 'Failed to load locations.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!token) return
        setSiker('')
        betoltHelyszineket('', '')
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
        if (!window.confirm(`Are you sure you want to delete "${nev}"?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/locations/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error deleting location')
                err.status = res.status
                throw err
            }

            if (megnyitottLocation && getLocationId(megnyitottLocation) === id) {
                setMegnyitottLocation(null)
            }
            setLocations((elozo) => elozo.filter((item) => getLocationId(item) !== id))
            setSiker(`"${nev}" deleted.`)
        } catch (err) {
            kezeliHibat(err, 'Failed to delete location.')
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
                    <h1>Locations</h1>
                    <span className="dnd-loc-alcim">Manage your saved locations</span>
                </div>

                <div className="dnd-loc-gombok">
                    <button type="button" onClick={handleNewClick}>
                        New Location
                    </button>
                    <button type="button" onClick={handleBackClick}>
                        Back
                    </button>
                    {onKilepes && (
                        <button type="button" onClick={onKilepes}>
                            Logout
                        </button>
                    )}
                </div>
            </div>

            {hiba && <p className="dnd-loc-hiba">{hiba}</p>}
            {siker && <p className="dnd-loc-siker">{siker}</p>}

            <div className="dnd-loc-lap">
                <div className="dnd-loc-gombok" style={{ marginBottom: '1rem' }}>
                    <input
                        type="text"
                        placeholder="Search by name..."
                        value={search}
                        onChange={(e) => {
                            const val = e.target.value
                            setSearch(val)
                            betoltHelyszineket(val, typeFilter)
                        }}
                    />
                    <input
                        type="text"
                        placeholder="Filter by type..."
                        value={typeFilter}
                        onChange={(e) => {
                            const val = e.target.value
                            setTypeFilter(val)
                            betoltHelyszineket(search, val)
                        }}
                    />
                </div>

                {tolt ? (
                    <p>Loading locations...</p>
                ) : locations.length === 0 ? (
                    <p>No locations to display yet.</p>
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
                                            No description provided.
                                        </p>
                                    )}

                                    <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                        <button
                                            type="button"
                                            onClick={() => setMegnyitottLocation(loc)}
                                        >
                                            Open
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleEditClick(loc)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleDelete(loc)}
                                        >
                                            {torlesFolyamatban ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            {megnyitottLocation && (
                <div className="dnd-loc-lap" style={{ marginTop: '1rem' }}>
                    <div className="dnd-loc-fejlec">
                        <div>
                            <h2>{getLocationName(megnyitottLocation, getLocationId(megnyitottLocation))}</h2>
                            <span className="dnd-loc-alcim">
                                {megnyitottLocation.type || 'Unknown Type'}
                            </span>
                        </div>
                        <button type="button" onClick={() => setMegnyitottLocation(null)}>
                            Close
                        </button>
                    </div>
                    {megnyitottLocation.dmNote && (
                        <p>
                            <strong>DM Note:</strong> {megnyitottLocation.dmNote}
                        </p>
                    )}
                    <p style={{ whiteSpace: 'pre-wrap' }}>
                        {getLocationDesc(megnyitottLocation) || 'No description provided.'}
                    </p>
                </div>
            )}
        </div>
    )
}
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

function getOwnerId(loc) {
    if (loc?.ownerId != null) return Number(loc.ownerId)
    if (loc?.userId != null) return Number(loc.userId)
    if (typeof loc?.owner === 'number') return loc.owner
    if (loc?.owner?.id != null) return Number(loc.owner.id)
    if (typeof loc?.user === 'number') return loc.user
    if (loc?.user?.id != null) return Number(loc.user.id)
    return null
}

export default function CurrentLocationPage({
                                                token,
                                                locationId,
                                                initialLocation,
                                                onLocationCreated,
                                                onVissza,
                                                onKilepes,
                                            }) {
    const [activeLocationId, setActiveLocationId] = useState(locationId ?? null)
    const [locationObj, setLocationObj] = useState(initialLocation ?? null)

    const [templates, setTemplates] = useState([])
    const [selectedTemplateId, setSelectedTemplateId] = useState('')

    const [name, setName] = useState('')
    const [type, setType] = useState('')
    const [desc, setDesc] = useState('')
    const [dmNote, setDmNote] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const isNewMode = activeLocationId == null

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

    function uresUrlap() {
        setLocationObj(null)
        setSelectedTemplateId('')
        setName('')
        setType('')
        setDesc('')
        setDmNote('')
    }

    function kitoltMezoket(adat) {
        const obj = adat?.location ?? adat
        setLocationObj(obj)
        const resolvedId = getLocationId(obj)
        if (resolvedId != null) {
            setActiveLocationId(resolvedId)
        }
        setName(obj?.name ?? '')
        setType(obj?.type ?? '')
        setDesc(obj?.desc ?? '')
        setDmNote(obj?.dmNote ?? '')
    }

    function handleTemplateSelect(e) {
        const val = e.target.value
        setSelectedTemplateId(val)
        if (!val) return

        const sablon = templates.find((item) => String(getLocationId(item)) === String(val))
        if (!sablon) return

        setName(sablon?.name ?? '')
        setType(sablon?.type ?? '')
        setDesc(sablon?.desc ?? '')
        setDmNote(sablon?.dmNote ?? '')
    }

    async function betoltes(targetId, fallbackObj = null) {
        setTolt(true)
        setHiba('')
        try {
            if (targetId == null) {
                uresUrlap()
                return
            }

            if (fallbackObj && String(getLocationId(fallbackObj)) === String(targetId)) {
                kitoltMezoket(fallbackObj)
            }

            const res = await fetch(`/api/locations/${targetId}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (res.ok) {
                const data = await res.json()
                kitoltMezoket(data)
                return
            }

            if (!fallbackObj) {
                const err = new Error('Error loading location')
                err.status = res.status
                throw err
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to load location data.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!isNewMode) return

        let aktiv = true
        async function betoltSablonokat() {
            try {
                const res = await fetch('/api/locations/templates', {
                    method: 'GET',
                    headers: token ? { Authorization: 'Bearer ' + token } : {},
                })
                if (res.status === 401) {
                    onKilepes?.()
                    return
                }
                if (!res.ok || !aktiv) return

                const data = await res.json()
                const sablonok = kicsomagolLista(data)
                    .sort((a, b) => (a?.name || '').localeCompare(b?.name || ''))
                if (aktiv) {
                    setTemplates(sablonok)
                }
            } catch {
                // Keep empty form usable if templates fail to load
            }
        }

        betoltSablonokat()
        return () => {
            aktiv = false
        }
    }, [token, isNewMode, onKilepes])

    useEffect(() => {
        const nextId = locationId ?? getLocationId(initialLocation) ?? null
        setActiveLocationId(nextId)
        setSiker('')
        betoltes(nextId, initialLocation ?? null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, locationId, initialLocation])

    async function handleSave(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setHiba('Enter a location name.')
            return
        }

        let ownerId = getOwnerId(locationObj)
        try {
            const me = await getCurrentUser(token)
            if (ownerId == null) {
                ownerId = me?.id ?? null
            }
        } catch {
            if (ownerId == null) {
                setHiba('Authentication error')
                return
            }
        }

        if (ownerId == null) {
            setHiba('Failed to determine location owner.')
            return
        }

        const payload = {
            name: trimmedName,
            type: type.trim() || null,
            desc: desc.trim() || null,
            dmNote: dmNote.trim() || null,
            isTemplate: false,
            user: Number(ownerId),
        }

        setMentesFolyamatban(true)
        try {
            if (isNewMode) {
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
                    const err = new Error('Error creating location')
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.location ?? createdData
                const createdId = getLocationId(createdObj)

                if (createdId != null) {
                    setActiveLocationId(createdId)
                    setLocationObj(createdObj)
                    setSelectedTemplateId('')
                    onLocationCreated?.(createdId, createdObj)
                    setSiker('New location created.')
                    await betoltes(createdId, createdObj)
                } else {
                    setSiker('New location created.')
                }
            } else {
                const res = await fetch(`/api/locations/${activeLocationId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: 'Bearer ' + token } : {}),
                    },
                    body: JSON.stringify(payload),
                })

                if (res.status === 401) {
                    onKilepes?.()
                    return
                }

                if (!res.ok) {
                    const err = new Error('Error updating location')
                    err.status = res.status
                    throw err
                }

                setSiker('Location changes saved.')
                await betoltes(activeLocationId)
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to save location.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    return (
        <div className="dnd-camp-oldal">
            <div className="dnd-camp-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'New Location'
                            : locationObj?.name
                                ? `${locationObj.name} – Edit`
                                : 'Edit Location'}
                    </h1>
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back to Locations
                        </button>
                    )}
                    {onKilepes && (
                        <button type="button" onClick={onKilepes}>
                            Logout
                        </button>
                    )}
                </div>
            </div>

            {hiba && <p className="dnd-camp-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-siker">{siker}</p>}

            {tolt ? (
                <p className="dnd-camp-lap">Loading location...</p>
            ) : !isNewMode && !locationObj ? (
                <p className="dnd-camp-lap">Selected location not found.</p>
            ) : (
                <form className="dnd-camp-lap" onSubmit={handleSave}>
                    {isNewMode && (
                        <div className="dnd-camp-meta-mezo" style={{ marginBottom: '1rem' }}>
                            <span className="dnd-camp-felirat">FILL FROM TEMPLATE</span>
                            <select
                                className="dnd-camp-input"
                                value={selectedTemplateId}
                                onChange={handleTemplateSelect}
                            >
                                <option value="">
                                    {templates.length > 0
                                        ? '-- Select a template (optional) --'
                                        : '-- No templates available --'}
                                </option>
                                {templates.map((t, idx) => {
                                    const tplId = getLocationId(t)
                                    if (tplId == null) return null
                                    return (
                                        <option key={tplId ?? idx} value={String(tplId)}>
                                            {t.name}
                                            {t.type ? ` (${t.type})` : ''}
                                        </option>
                                    )
                                })}
                            </select>
                        </div>
                    )}

                    <div className="dnd-camp-top">
                        <div className="dnd-camp-nev-doboz">
                            <input
                                type="text"
                                className="dnd-camp-input"
                                style={{ fontSize: '1.15rem', fontWeight: 700 }}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <span className="dnd-camp-felirat">LOCATION NAME *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">TYPE</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-fo-racs">
                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">DESCRIPTION</h2>
                                <textarea
                                    className="dnd-camp-textarea"
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-camp-lab">LOCATION DESCRIPTION</span>
                            </div>

                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">DM NOTES</h2>
                                <textarea
                                    className="dnd-camp-textarea"
                                    value={dmNote}
                                    onChange={(e) => setDmNote(e.target.value)}
                                />
                                <span className="dnd-camp-lab">DM NOTES</span>
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-mentes-sor">
                        <button type="submit" disabled={mentesFolyamatban || tolt}>
                            {mentesFolyamatban
                                ? 'Saving...'
                                : isNewMode
                                    ? 'Create'
                                    : 'Save Changes'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    )
}
import { useEffect, useMemo, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './CurrentCampPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function parseOptionalInt(val) {
    if (val === '' || val == null) return null
    const num = Number(val)
    return Number.isNaN(num) ? null : Math.trunc(num)
}

function getCampId(camp) {
    return camp?.id ?? camp?.campId ?? null
}

function getLocationId(loc) {
    return loc?.id ?? loc?.locationId ?? null
}

function getLocationLabel(loc) {
    const id = getLocationId(loc)
    const name = loc?.name ?? loc?.title ?? loc?.locationName ?? null
    const typePart = loc?.type ? ` (${loc.type})` : ''
    if (name && id != null) return `${name}${typePart} (#${id})`
    if (name) return `${name}${typePart}`
    return id != null ? `Location #${id}` : 'Unknown Location'
}

function getOwnerId(loc) {
    if (loc?.ownerId != null) return Number(loc.ownerId)
    if (loc?.userId != null) return Number(loc.userId)
    if (typeof loc?.owner === 'number' || typeof loc?.owner === 'string') return Number(loc.owner)
    if (loc?.owner?.id != null) return Number(loc.owner.id)
    if (typeof loc?.user === 'number' || typeof loc?.user === 'string') return Number(loc.user)
    if (loc?.user?.id != null) return Number(loc.user.id)
    return null
}

function getCampLocationId(camp) {
    if (camp?.currentLocationId != null) return camp.currentLocationId
    if (typeof camp?.currentLocation === 'number') return camp.currentLocation
    if (camp?.currentLocation?.id != null) return camp.currentLocation.id
    return ''
}

function extractCampDmId(camp) {
    if (!camp) return null
    if (camp?.dmId != null) return Number(camp.dmId)
    if (typeof camp?.dm === 'number' || typeof camp?.dm === 'string') return Number(camp.dm)
    if (camp?.dm?.id != null) return Number(camp.dm.id)
    if (camp?.userId != null) return Number(camp.userId)
    if (camp?.ownerId != null) return Number(camp.ownerId)
    if (camp?.user?.id != null) return Number(camp.user.id)
    if (camp?.owner?.id != null) return Number(camp.owner.id)
    return null
}

function getDmId(camp, fallbackUserId) {
    const existingDm = extractCampDmId(camp)
    if (existingDm != null && !Number.isNaN(existingDm)) return existingDm
    if (fallbackUserId != null) return Number(fallbackUserId)
    return null
}

export default function CurrentCampPage({
                                            token,
                                            campId,
                                            onCampCreated,
                                            onOpenCampCharacters,
                                            onOpenCampMonsters,
                                            onOpenCampLocations,
                                            onVissza,
                                            onKilepes,
                                        }) {
    const [activeCampId, setActiveCampId] = useState(campId !== undefined ? campId : null)
    const [currentUser, setCurrentUser] = useState(null)
    const [camp, setCamp] = useState(null)
    const [templateLocations, setTemplateLocations] = useState([])
    const [ownLocations, setOwnLocations] = useState([])

    const [name, setName] = useState('')
    const [setting, setSetting] = useState('')
    const [desc, setDesc] = useState('')
    const [status, setStatus] = useState('')
    const [currentLocationId, setCurrentLocationId] = useState('')
    const [sessionNumber, setSessionNumber] = useState('')
    const [campStart, setCampStart] = useState('')
    const [dmNote, setDmNote] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const isNewMode = activeCampId == null
    const campDmId = extractCampDmId(camp)
    const isDm = useMemo(() => {
        if (isNewMode) return currentUser?.id != null
        if (currentUser?.id == null || campDmId == null || Number.isNaN(campDmId)) return false
        return String(currentUser.id) === String(campDmId)
    }, [isNewMode, currentUser?.id, campDmId])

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
        setCamp(null)
        setName('')
        setSetting('')
        setDesc('')
        setStatus('')
        setCurrentLocationId('')
        setSessionNumber('')
        setCampStart('')
        setDmNote('')
    }

    function kitoltMezoket(adat, userObj) {
        const obj = adat?.camp ?? adat
        setCamp(obj)
        setName(obj?.name ?? '')
        setSetting(obj?.setting ?? '')
        setDesc(obj?.desc ?? '')
        setStatus(obj?.status ?? '')
        const locId = getCampLocationId(obj)
        setCurrentLocationId(locId !== '' && locId != null ? String(locId) : '')
        setSessionNumber(
            obj?.sessionNumber !== undefined && obj?.sessionNumber !== null
                ? String(obj.sessionNumber)
                : ''
        )
        setCampStart(obj?.campStart ? String(obj.campStart).slice(0, 10) : '')

        const dmId = extractCampDmId(obj)
        const userId = userObj?.id ?? currentUser?.id
        const userIsDm = userId != null && dmId != null && !Number.isNaN(dmId) && String(userId) === String(dmId)
        setDmNote(userIsDm ? (obj?.dmNote ?? '') : '')
    }

    async function betoltes(targetId) {
        setTolt(true)
        setHiba('')

        try {
            const me = await getCurrentUser(token).catch(() => null)
            const resolvedUser = me ?? currentUser
            if (me) setCurrentUser(me)

            const headers = { Authorization: 'Bearer ' + token }
            const [locRes, tplRes] = await Promise.all([
                fetch('/api/locations?page=0&size=500', { method: 'GET', headers }).catch(() => null),
                fetch('/api/locations/templates', { method: 'GET', headers }).catch(() => null),
            ])

            if (locRes?.status === 401 || tplRes?.status === 401) {
                onKilepes?.()
                return
            }

            const allLocations = locRes?.ok ? kicsomagolLista(await locRes.json()) : []
            const activeUserId = resolvedUser?.id ?? null

            let templates = []
            if (tplRes?.ok) {
                templates = kicsomagolLista(await tplRes.json())
            } else {
                templates = allLocations.filter((l) => Boolean(l?.isTemplate))
            }

            const own = allLocations.filter((l) => {
                if (Boolean(l?.isTemplate)) return false
                const ownerId = getOwnerId(l)
                if (activeUserId != null && ownerId != null) {
                    return String(ownerId) === String(activeUserId)
                }
                return true
            })

            setTemplateLocations(templates)
            setOwnLocations(own)

            if (targetId == null) {
                uresUrlap()
                return
            }

            const res = await fetch(`/api/camps/${targetId}`, {
                method: 'GET',
                headers,
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (res.ok) {
                const data = await res.json()
                kitoltMezoket(data, resolvedUser)
                return
            }

            const listRes = await fetch('/api/camps', {
                method: 'GET',
                headers,
            })
            if (listRes.ok) {
                const allCamps = kicsomagolLista(await listRes.json())
                const found = allCamps.find((c) => String(getCampId(c)) === String(targetId))
                if (found) {
                    kitoltMezoket(found, resolvedUser)
                    return
                }
            }

            const err = new Error('Error loading campaign')
            err.status = res.status
            throw err
        } catch (err) {
            kezeliHibat(err, 'Failed to load campaign data.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        const nextId = campId !== undefined ? campId : null
        setActiveCampId(nextId)
        setSiker('')
        betoltes(nextId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, campId])

    async function handleSave(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setHiba('Enter a campaign name.')
            return
        }

        const resolvedDm = getDmId(camp, currentUser?.id)
        if (resolvedDm == null) {
            setHiba('Failed to identify the DM (signed-in user).')
            return
        }

        const payload = {
            name: trimmedName,
            setting: setting.trim() || null,
            desc: desc.trim() || null,
            status: status.trim() || null,
            currentLocation: parseOptionalInt(currentLocationId),
            sessionNumber: parseOptionalInt(sessionNumber),
            campStart: campStart.trim() ? campStart.trim() : null,
            dm: resolvedDm,
            dmNote: isDm ? (dmNote.trim() || null) : (camp?.dmNote ?? null),
        }

        setMentesFolyamatban(true)
        try {
            if (isNewMode) {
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

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.camp ?? createdData
                const createdId = getCampId(createdObj)

                if (createdId != null) {
                    setActiveCampId(createdId)
                    onCampCreated?.(createdId, createdObj)
                    setSiker('New campaign created.')
                    await betoltes(createdId)
                } else {
                    setSiker('New campaign created.')
                }
            } else {
                const res = await fetch(`/api/camps/${activeCampId}`, {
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
                    const err = new Error('Error updating campaign')
                    err.status = res.status
                    throw err
                }

                setSiker('Campaign changes saved.')
                await betoltes(activeCampId)
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to save campaign.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    const hasCurrentLocationInList = useMemo(() => {
        if (currentLocationId === '') return false
        const allAvailable = [...templateLocations, ...ownLocations]
        return allAvailable.some((loc) => String(getLocationId(loc)) === String(currentLocationId))
    }, [currentLocationId, templateLocations, ownLocations])

    return (
        <div className="dnd-camp-oldal">
            <div className="dnd-camp-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'New Campaign'
                            : camp?.name
                                ? `${camp.name} – Edit`
                                : 'Edit Campaign'}
                    </h1>
                    {currentUser && (
                        <span>
                            User: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                            {currentUser.type ? `, type: ${currentUser.type}` : ''})
                        </span>
                    )}
                </div>
                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back to Campaigns
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Logout
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-camp-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-siker">{siker}</p>}

            {tolt ? (
                <p className="dnd-camp-lap">Loading campaign...</p>
            ) : !isNewMode && !camp ? (
                <p className="dnd-camp-lap">Selected campaign not found.</p>
            ) : (
                <form className="dnd-camp-lap" onSubmit={handleSave}>
                    <div className="dnd-camp-top">
                        <div className="dnd-camp-nev-doboz">
                            <input
                                type="text"
                                maxLength={100}
                                className="dnd-camp-input"
                                style={{ fontSize: '1.15rem', fontWeight: 700 }}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <span className="dnd-camp-felirat">CAMPAIGN NAME *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">STATUS</span>
                                <input
                                    type="text"
                                    maxLength={100}
                                    className="dnd-camp-input"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">SESSION NUMBER</span>
                                <input
                                    type="number"
                                    className="dnd-camp-input"
                                    value={sessionNumber}
                                    onChange={(e) => setSessionNumber(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">START DATE</span>
                                <input
                                    type="date"
                                    className="dnd-camp-input"
                                    value={campStart}
                                    onChange={(e) => setCampStart(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">CURRENT LOCATION</span>
                                <select
                                    className="dnd-camp-select"
                                    value={currentLocationId}
                                    onChange={(e) => setCurrentLocationId(e.target.value)}
                                >
                                    <option value="">-- None selected --</option>
                                    {!hasCurrentLocationInList && currentLocationId !== '' && (
                                        <option value={currentLocationId}>
                                            Current Location (#{currentLocationId})
                                        </option>
                                    )}
                                    {templateLocations.length > 0 && (
                                        <optgroup label="Templates">
                                            {templateLocations.map((loc, idx) => {
                                                const locId = getLocationId(loc)
                                                if (locId == null) return null
                                                return (
                                                    <option key={`tpl-${locId ?? idx}`} value={String(locId)}>
                                                        {getLocationLabel(loc)}
                                                    </option>
                                                )
                                            })}
                                        </optgroup>
                                    )}
                                    {ownLocations.length > 0 && (
                                        <optgroup label="Custom">
                                            {ownLocations.map((loc, idx) => {
                                                const locId = getLocationId(loc)
                                                if (locId == null) return null
                                                return (
                                                    <option key={`own-${locId ?? idx}`} value={String(locId)}>
                                                        {getLocationLabel(loc)}
                                                    </option>
                                                )
                                            })}
                                        </optgroup>
                                    )}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-fo-racs">
                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <span className="dnd-camp-felirat">SETTING</span>
                                <div className="dnd-camp-mezo-sor">
                                    <input
                                        type="text"
                                        maxLength={300}
                                        className="dnd-camp-input"
                                        value={setting}
                                        onChange={(e) => setSetting(e.target.value)}
                                    />
                                </div>
                            </div>

                            {isDm && (
                                <div className="dnd-camp-blokk">
                                    <h2 className="dnd-camp-blokk-cim">DM NOTES</h2>
                                    <textarea
                                        maxLength={2000}
                                        className="dnd-camp-textarea"
                                        value={dmNote}
                                        onChange={(e) => setDmNote(e.target.value)}
                                    />
                                    <span className="dnd-camp-lab">SECRET DM NOTES AND OBSERVATIONS</span>
                                </div>
                            )}
                        </div>

                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">CAMPAIGN ELEMENTS</h2>
                                <div className="dnd-camp-aloldal-gombok">
                                    <button
                                        type="button"
                                        className="dnd-camp-aloldal-gomb"
                                        disabled={isNewMode || !onOpenCampCharacters}
                                        onClick={() => onOpenCampCharacters?.(activeCampId)}
                                    >
                                        Manage Characters
                                    </button>
                                    <button
                                        type="button"
                                        className="dnd-camp-aloldal-gomb"
                                        disabled={isNewMode || !onOpenCampMonsters}
                                        onClick={() => onOpenCampMonsters?.(activeCampId)}
                                    >
                                        Manage Monsters
                                    </button>
                                </div>
                            </div>

                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">CAMPAIGN DESCRIPTION</h2>
                                <textarea
                                    maxLength={2000}
                                    className="dnd-camp-textarea"
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-camp-lab">NOTES, STORY, AND GOALS</span>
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
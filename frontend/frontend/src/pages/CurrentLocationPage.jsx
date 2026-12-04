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
    if (fallbackUserId != null) return Number(fallbackUserId)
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
    const [currentUser, setCurrentUser] = useState(null)
    const [locationObj, setLocationObj] = useState(initialLocation ?? null)
    const [templateLocations, setTemplateLocations] = useState([])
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
            setHiba('Nincs jogosultságod ehhez a művelethez')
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

        const tpl = templateLocations.find((item) => String(getLocationId(item)) === String(val))
        if (!tpl) return

        setName(tpl?.name ?? '')
        setType(tpl?.type ?? '')
        setDesc(tpl?.desc ?? '')
        setDmNote(tpl?.dmNote ?? '')
        setSiker(`Sablon betöltve: "${tpl?.name ?? 'Névtelen sablon'}".`)
    }

    async function betoltes(targetId, fallbackObj = null) {
        setTolt(true)
        setHiba('')

        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            const listRes = await fetch('/api/locations?page=0&size=500', {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
            })

            if (listRes.status === 401) {
                onKilepes?.()
                return
            }

            let allLocations = []
            if (listRes.ok) {
                allLocations = kicsomagolLista(await listRes.json())
                setTemplateLocations(allLocations.filter((l) => Boolean(l?.isTemplate)))
            } else {
                setTemplateLocations([])
            }

            if (targetId == null) {
                uresUrlap()
                return
            }

            if (fallbackObj && String(getLocationId(fallbackObj)) === String(targetId)) {
                kitoltMezoket(fallbackObj)
            }

            const res = await fetch(`/api/locations/${targetId}`, {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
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

            const found = allLocations.find(
                (l) => String(getLocationId(l)) === String(targetId)
            )
            if (found) {
                kitoltMezoket(found)
                return
            }

            if (!fallbackObj) {
                const err = new Error(
                    `Hiba a helyszín betöltésekor`
                )
                err.status = res.status
                throw err
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a helyszín adatait.')
        } finally {
            setTolt(false)
        }
    }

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
            setHiba('Add meg a helyszín nevét.')
            return
        }

        const resolvedOwner = getOwnerId(locationObj, currentUser?.id)
        if (resolvedOwner == null) {
            setHiba('Nem sikerült azonosítani a tulajdonost (bejelentkezett felhasználó).')
            return
        }

        const payload = {
            name: trimmedName,
            type: type.trim() || null,
            isTemplate: false,
            desc: desc.trim() || null,
            dmNote: dmNote.trim() || null,
            user: resolvedOwner,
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
                    const err = new Error(
                        `Hiba létrehozáskor`
                    )
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.location ?? createdData
                const createdId = getLocationId(createdObj)

                if (createdId != null) {
                    setActiveLocationId(createdId)
                    setLocationObj(createdObj)
                    onLocationCreated?.(createdId, createdObj)
                    setSiker('Új helyszín létrehozva.')
                    await betoltes(createdId, createdObj)
                } else {
                    setSiker('Új helyszín létrehozva.')
                }
            } else {
                const res = await fetch(`/api/locations/${activeLocationId}`, {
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
                        `Hiba a módosításkor`
                    )
                    err.status = res.status
                    throw err
                }

                setSiker('Helyszín módosításai elmentve.')
                await betoltes(activeLocationId)
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült menteni a helyszínt.')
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
                            ? 'Új helyszín'
                            : locationObj?.name
                                ? `${locationObj.name} – Módosítás`
                                : 'Helyszín módosítása'}
                    </h1>
                    {currentUser && (
                        <span>
                            Tulajdonos: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                            {currentUser.type ? `, típus: ${currentUser.type}` : ''})
                        </span>
                    )}
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Vissza a helyszínekhez
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-camp-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-siker">{siker}</p>}

            {tolt ? (
                <p className="dnd-camp-lap">Helyszín betöltése...</p>
            ) : !isNewMode && !locationObj ? (
                <p className="dnd-camp-lap">A kiválasztott helyszín nem található.</p>
            ) : (
                <form className="dnd-camp-lap" onSubmit={handleSave}>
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
                            <span className="dnd-camp-felirat">HELYSZÍN NÉV *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">TÍPUS</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                />
                            </div>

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
                        </div>
                    </div>

                    <div className="dnd-camp-fo-racs">
                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">LEÍRÁS</h2>
                                <textarea
                                    className="dnd-camp-textarea"
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-camp-lab">HELYSZÍN LEÍRÁSA</span>
                            </div>
                        </div>

                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">DM JEGYZET</h2>
                                <textarea
                                    className="dnd-camp-textarea"
                                    value={dmNote}
                                    onChange={(e) => setDmNote(e.target.value)}
                                />
                                <span className="dnd-camp-lab">TITKOS DM JEGYZETEK</span>
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-mentes-sor">
                        <button type="submit" disabled={mentesFolyamatban || tolt}>
                            {mentesFolyamatban
                                ? 'Mentés...'
                                : isNewMode
                                    ? 'Létrehozás'
                                    : 'Módosítások mentése'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    )
}
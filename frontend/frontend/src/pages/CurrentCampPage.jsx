import { useEffect, useState } from 'react'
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
    if (name && id != null) return `${name} (#${id})`
    if (name) return name
    return id != null ? `Helyszín #${id}` : 'Ismeretlen helyszín'
}

function getCampLocationId(camp) {
    if (camp?.currentLocationId != null) return camp.currentLocationId
    if (typeof camp?.currentLocation === 'number') return camp.currentLocation
    if (camp?.currentLocation?.id != null) return camp.currentLocation.id
    return ''
}

function getDmId(camp, fallbackUserId) {
    if (fallbackUserId != null) return Number(fallbackUserId)
    if (camp?.dmId != null) return Number(camp.dmId)
    if (typeof camp?.dm === 'number') return camp.dm
    if (camp?.dm?.id != null) return Number(camp.dm.id)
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
    const [locations, setLocations] = useState([])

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

    function kitoltMezoket(adat) {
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
        setDmNote(obj?.dmNote ?? '')
    }

    async function betoltes(targetId) {
        setTolt(true)
        setHiba('')

        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            const locRes = await fetch('/api/locations?page=0&size=500', {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
            }).catch(() => null)

            if (locRes?.status === 401) {
                onKilepes?.()
                return
            }
            if (locRes?.ok) {
                setLocations(kicsomagolLista(await locRes.json()))
            } else {
                setLocations([])
            }

            if (targetId == null) {
                uresUrlap()
                return
            }

            const res = await fetch(`/api/camps/${targetId}`, {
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

            const listRes = await fetch('/api/camps', {
                method: 'GET',
                headers: { Authorization: 'Bearer ' + token },
            })
            if (listRes.ok) {
                const allCamps = kicsomagolLista(await listRes.json())
                const found = allCamps.find((c) => String(getCampId(c)) === String(targetId))
                if (found) {
                    kitoltMezoket(found)
                    return
                }
            }

            const err = new Error(
                `Hiba a kampány betöltésekor`
            )
            err.status = res.status
            throw err
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a kampány adatait.')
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
            setHiba('Add meg a kampány nevét.')
            return
        }

        const resolvedDm = getDmId(camp, currentUser?.id)
        if (resolvedDm == null) {
            setHiba('Nem sikerült azonosítani a DM-et (bejelentkezett felhasználó).')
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
            dmNote: dmNote.trim() || null,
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
                    const err = new Error(
                        `Hiba létrehozáskor`
                    )
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.camp ?? createdData
                const createdId = getCampId(createdObj)

                if (createdId != null) {
                    setActiveCampId(createdId)
                    onCampCreated?.(createdId, createdObj)
                    setSiker('Új kampány létrehozva.')
                    await betoltes(createdId)
                } else {
                    setSiker('Új kampány létrehozva.')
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
                    const err = new Error(
                        `Hiba a módosításkor`
                    )
                    err.status = res.status
                    throw err
                }

                setSiker('Kampány módosításai elmentve.')
                await betoltes(activeCampId)
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült menteni a kampányt.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    const hasCurrentLocationInList =
        currentLocationId !== '' &&
        locations.some((loc) => String(getLocationId(loc)) === String(currentLocationId))

    return (
        <div className="dnd-camp-oldal">
            <div className="dnd-camp-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'Új kampány'
                            : camp?.name
                                ? `${camp.name} – Módosítás`
                                : 'Kampány módosítása'}
                    </h1>
                    {currentUser && (
                        <span>
                            DM: <strong>{currentUser.username}</strong> (ID: {currentUser.id}
                            {currentUser.type ? `, típus: ${currentUser.type}` : ''})
                        </span>
                    )}
                </div>
                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Vissza a kampányokhoz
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
                <p className="dnd-camp-lap">Kampány betöltése...</p>
            ) : !isNewMode && !camp ? (
                <p className="dnd-camp-lap">A kiválasztott kampány nem található.</p>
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
                            <span className="dnd-camp-felirat">KAMPÁNY NÉV *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">STÁTUSZ</span>
                                <input
                                    type="text"
                                    maxLength={100}
                                    className="dnd-camp-input"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">ALKALOM (SESSION #)</span>
                                <input
                                    type="number"
                                    className="dnd-camp-input"
                                    value={sessionNumber}
                                    onChange={(e) => setSessionNumber(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">KEZDÉS DÁTUMA</span>
                                <input
                                    type="date"
                                    className="dnd-camp-input"
                                    value={campStart}
                                    onChange={(e) => setCampStart(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">JELENLEGI HELYSZÍN</span>
                                <select
                                    className="dnd-camp-select"
                                    value={currentLocationId}
                                    onChange={(e) => setCurrentLocationId(e.target.value)}
                                >
                                    <option value="">-- Nincs kiválasztva --</option>
                                    {!hasCurrentLocationInList && currentLocationId !== '' && (
                                        <option value={currentLocationId}>
                                            Jelenlegi helyszín (#{currentLocationId})
                                        </option>
                                    )}
                                    {locations.map((loc, idx) => {
                                        const locId = getLocationId(loc)
                                        if (locId == null) return null
                                        return (
                                            <option key={locId ?? idx} value={String(locId)}>
                                                {getLocationLabel(loc)}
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
                                <span className="dnd-camp-felirat">HELYSZÍN / VILÁG (SETTING)</span>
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

                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">DM JEGYZET</h2>
                                <textarea
                                    maxLength={2000}
                                    className="dnd-camp-textarea"
                                    value={dmNote}
                                    onChange={(e) => setDmNote(e.target.value)}
                                />
                                <span className="dnd-camp-lab">TITKOS DM JEGYZETEK ÉS FELJEGYZÉSEK</span>
                            </div>
                        </div>

                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">KAMPÁNY ELEMEI</h2>
                                <div className="dnd-camp-aloldal-gombok">
                                    <button
                                        type="button"
                                        className="dnd-camp-aloldal-gomb"
                                        disabled={isNewMode || !onOpenCampCharacters}
                                        onClick={() => onOpenCampCharacters?.(activeCampId)}
                                    >
                                        Karakterek kezelése
                                    </button>
                                    <button
                                        type="button"
                                        className="dnd-camp-aloldal-gomb"
                                        disabled={isNewMode || !onOpenCampMonsters}
                                        onClick={() => onOpenCampMonsters?.(activeCampId)}
                                    >
                                        Szörnyek kezelése
                                    </button>
                                    <button
                                        type="button"
                                        className="dnd-camp-aloldal-gomb"
                                        disabled={isNewMode || !onOpenCampLocations}
                                        onClick={() => onOpenCampLocations?.(activeCampId)}
                                    >
                                        Helyszínek kezelése
                                    </button>
                                </div>
                            </div>

                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">KAMPÁNY LEÍRÁS</h2>
                                <textarea
                                    maxLength={2000}
                                    className="dnd-camp-textarea"
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-camp-lab">JEGYZETEK, TÖRTÉNET ÉS CÉLOK</span>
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
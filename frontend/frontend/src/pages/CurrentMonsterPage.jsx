import { useEffect, useState } from 'react'
import './CurrentCampPage.css'
import { getCurrentUser } from '../api.js'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function getOwnerId(monster) {
    return (
        monster?.userId ??
        monster?.ownerId ??
        monster?.user?.id ??
        (typeof monster?.user === 'number' || typeof monster?.user === 'string'
            ? monster.user
            : null)
    )
}

export default function CurrentMonsterPage({
                                               token,
                                               monsterId,
                                               initialMonster,
                                               onMonsterCreated,
                                               onVissza,
                                               onKilepes,
                                           }) {
    const [activeMonsterId, setActiveMonsterId] = useState(monsterId ?? null)
    const [monsterObj, setMonsterObj] = useState(initialMonster ?? null)

    const [templates, setTemplates] = useState([])
    const [selectedTemplateId, setSelectedTemplateId] = useState('')

    const [name, setName] = useState('')
    const [type, setType] = useState('')
    const [maxHp, setMaxHp] = useState('')
    const [ac, setAc] = useState('')
    const [dl, setDl] = useState('')
    const [desc, setDesc] = useState('')
    const [dmNote, setDmNote] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const isNewMode = activeMonsterId == null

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
        setMonsterObj(null)
        setSelectedTemplateId('')
        setName('')
        setType('')
        setMaxHp('')
        setAc('')
        setDl('')
        setDesc('')
        setDmNote('')
    }

    function kitoltMezoket(adat) {
        const obj = adat?.monster ?? adat
        setMonsterObj(obj)
        if (obj?.id != null) {
            setActiveMonsterId(obj.id)
        }
        setName(obj?.name ?? '')
        setType(obj?.type ?? '')
        const hpVal = obj?.maxHp ?? obj?.hp
        setMaxHp(hpVal != null ? String(hpVal) : '')
        setAc(obj?.ac != null ? String(obj.ac) : '')
        setDl(obj?.dl != null ? String(obj.dl) : '')
        setDesc(obj?.desc ?? '')
        setDmNote(obj?.dmNote ?? '')
    }

    function handleTemplateSelect(e) {
        const val = e.target.value
        setSelectedTemplateId(val)
        if (!val) return

        const sablon = templates.find((t) => String(t?.id) === String(val))
        if (!sablon) return

        setName(sablon.name ?? '')
        setType(sablon.type ?? '')
        const hpVal = sablon.maxHp ?? sablon.hp
        setMaxHp(hpVal != null ? String(hpVal) : '')
        setAc(sablon.ac != null ? String(sablon.ac) : '')
        setDl(sablon.dl != null ? String(sablon.dl) : '')
        setDesc(sablon.desc ?? '')
        setDmNote(sablon.dmNote ?? '')
    }

    async function betoltes(targetId, fallbackObj = null) {
        setTolt(true)
        setHiba('')
        try {
            if (targetId == null) {
                uresUrlap()
                return
            }

            if (fallbackObj && String(fallbackObj?.id) === String(targetId)) {
                kitoltMezoket(fallbackObj)
            }

            const res = await fetch(`/api/monsters/${targetId}`, {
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
                const err = new Error('Error loading monster')
                err.status = res.status
                throw err
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to load monster data.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!isNewMode) return

        let aktiv = true
        async function betoltSablonokat() {
            try {
                const res = await fetch('/api/monsters/templates', {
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
        const nextId = monsterId ?? initialMonster?.id ?? null
        setActiveMonsterId(nextId)
        setSiker('')
        betoltes(nextId, initialMonster ?? null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, monsterId, initialMonster])

    async function handleSave(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setHiba('Enter a monster name.')
            return
        }

        const parsedHp = maxHp.trim() === '' ? null : Number(maxHp)
        if (parsedHp != null && (Number.isNaN(parsedHp) || parsedHp < 0)) {
            setHiba('Max HP cannot be negative or invalid.')
            return
        }

        const parsedAc = ac.trim() === '' ? null : Number(ac)
        if (parsedAc != null && (Number.isNaN(parsedAc) || parsedAc < 0)) {
            setHiba('AC cannot be negative or invalid.')
            return
        }

        const parsedDl = dl.trim() === '' ? null : Number(dl)
        if (parsedDl != null && (Number.isNaN(parsedDl) || parsedDl < 0)) {
            setHiba('Danger level cannot be negative or invalid.')
            return
        }

        let ownerId = getOwnerId(monsterObj)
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
            setHiba('Failed to determine monster owner.')
            return
        }

        const payload = {
            name: trimmedName,
            type: type.trim() || null,
            maxHp: parsedHp,
            ac: parsedAc,
            dl: parsedDl,
            desc: desc.trim() || null,
            dmNote: dmNote.trim() || null,
            isTemplate: false,
            user: Number(ownerId),
        }

        setMentesFolyamatban(true)
        try {
            if (isNewMode) {
                const res = await fetch('/api/monsters', {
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
                    const err = new Error('Error creating monster')
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.monster ?? createdData
                const createdId = createdObj?.id ?? null

                if (createdId != null) {
                    setActiveMonsterId(createdId)
                    setMonsterObj(createdObj)
                    setSelectedTemplateId('')
                    onMonsterCreated?.(createdId, createdObj)
                    setSiker('New monster created.')
                    await betoltes(createdId, createdObj)
                } else {
                    setSiker('New monster created.')
                }
            } else {
                const res = await fetch(`/api/monsters/${activeMonsterId}`, {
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
                    const err = new Error('Error updating monster')
                    err.status = res.status
                    throw err
                }

                setSiker('Monster changes saved.')
                await betoltes(activeMonsterId)
            }
        } catch (err) {
            kezeliHibat(err, 'Failed to save monster.')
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
                            ? 'New Monster'
                            : monsterObj?.name
                                ? `${monsterObj.name} – Edit`
                                : 'Edit Monster'}
                    </h1>
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back to Monsters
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
                <p className="dnd-camp-lap">Loading monster...</p>
            ) : !isNewMode && !monsterObj ? (
                <p className="dnd-camp-lap">Selected monster not found.</p>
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
                                {templates.map((t) => (
                                    <option key={t.id} value={String(t.id)}>
                                        {t.name}
                                        {t.type ? ` (${t.type})` : ''}
                                        {t.dl != null ? ` • DL ${t.dl}` : ''}
                                    </option>
                                ))}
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
                            <span className="dnd-camp-felirat">MONSTER NAME *</span>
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

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">MAX HP</span>
                                <input
                                    type="number"
                                    min={0}
                                    className="dnd-camp-input"
                                    value={maxHp}
                                    onChange={(e) => setMaxHp(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">AC</span>
                                <input
                                    type="number"
                                    min={0}
                                    className="dnd-camp-input"
                                    value={ac}
                                    onChange={(e) => setAc(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">DANGER LEVEL</span>
                                <input
                                    type="number"
                                    min={0}
                                    className="dnd-camp-input"
                                    value={dl}
                                    onChange={(e) => setDl(e.target.value)}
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
                                <span className="dnd-camp-lab">MONSTER DESCRIPTION</span>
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
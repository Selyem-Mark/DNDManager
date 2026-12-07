import { useEffect, useState } from 'react'
import './CurrentCampPage.css'

const BONUS_TARGETS = [
    { value: 'STR', label: 'STR' },
    { value: 'DEX', label: 'DEX' },
    { value: 'CON', label: 'CON' },
    { value: 'INT', label: 'INT' },
    { value: 'WIS', label: 'WIS' },
    { value: 'CHA', label: 'CHA' },
    { value: 'AC', label: 'AC' },
    { value: 'MAX_HP', label: 'MAX HP' },
    { value: 'INITIATIVE', label: 'INITIATIVE' },
    { value: 'SPEED', label: 'SPEED' },
    { value: 'PASSIVE_PERCEPTION', label: 'PASSIVE PERCEPTION' },
    { value: 'PERCEPTION', label: 'PERCEPTION' },
    { value: 'SAVE_STR', label: 'STR SAVE' },
    { value: 'SAVE_DEX', label: 'DEX SAVE' },
    { value: 'SAVE_CON', label: 'CON SAVE' },
    { value: 'SAVE_INT', label: 'INT SAVE' },
    { value: 'SAVE_WIS', label: 'WIS SAVE' },
    { value: 'SAVE_CHA', label: 'CHA SAVE' },
]

const EMPTY_BONUS = { target: 'AC', value: 0, note: '' }

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function normalizalBonuszokat(rawBonuses) {
    if (!Array.isArray(rawBonuses)) return []
    return rawBonuses.map((b) => ({
        target: b?.target ? String(b.target).toUpperCase() : 'AC',
        value: b?.value ?? 0,
        note: b?.note ?? '',
    }))
}

export default function CurrentFeatPage({
                                            token,
                                            featId,
                                            initialFeat,
                                            onFeatCreated,
                                            onVissza,
                                            onKilepes,
                                        }) {
    const [activeFeatId, setActiveFeatId] = useState(featId ?? null)
    const [featObj, setFeatObj] = useState(initialFeat ?? null)

    const [templates, setTemplates] = useState([])
    const [selectedTemplateId, setSelectedTemplateId] = useState('')

    const [name, setName] = useState('')
    const [minLevel, setMinLevel] = useState('')
    const [description, setDescription] = useState('')
    const [bonuses, setBonuses] = useState([])
    const [bonusDraft, setBonusDraft] = useState(EMPTY_BONUS)

    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    const isNewMode = activeFeatId == null

    function handleError(err, fallbackMsg) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setErrorMsg('No permission for this action')
            return
        }
        setErrorMsg(err?.message || fallbackMsg)
    }

    function resetForm() {
        setFeatObj(null)
        setSelectedTemplateId('')
        setName('')
        setMinLevel('')
        setDescription('')
        setBonuses([])
        setBonusDraft(EMPTY_BONUS)
    }

    function populateFields(data) {
        const obj = data?.feat ?? data
        setFeatObj(obj)
        if (obj?.id != null) {
            setActiveFeatId(obj.id)
        }
        setName(obj?.name ?? '')
        setMinLevel(obj?.minLevel != null ? String(obj.minLevel) : '')
        setDescription(obj?.description ?? '')
        setBonuses(normalizalBonuszokat(obj?.bonuses))
    }

    function handleTemplateSelect(e) {
        const val = e.target.value
        setSelectedTemplateId(val)
        if (!val) return

        const sablon = templates.find((t) => String(t?.id) === String(val))
        if (!sablon) return

        setName(sablon.name ?? '')
        setMinLevel(sablon.minLevel != null ? String(sablon.minLevel) : '')
        setDescription(sablon.description ?? '')
        setBonuses(normalizalBonuszokat(sablon.bonuses))
        setBonusDraft(EMPTY_BONUS)
    }

    async function loadFeat(targetId, fallbackObj = null) {
        setLoading(true)
        setErrorMsg('')
        try {
            if (targetId == null) {
                resetForm()
                return
            }

            if (fallbackObj && String(fallbackObj?.id) === String(targetId)) {
                populateFields(fallbackObj)
            }

            const res = await fetch(`/api/feats/${targetId}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (res.ok) {
                const data = await res.json()
                populateFields(data)
                return
            }

            if (!fallbackObj) {
                const err = new Error('Error loading feat')
                err.status = res.status
                throw err
            }
        } catch (err) {
            handleError(err, 'Failed to load feat data.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!isNewMode) return

        let aktiv = true
        async function betoltSablonokat() {
            try {
                const res = await fetch('/api/feats/templates', {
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
        const nextId = featId ?? initialFeat?.id ?? null
        setActiveFeatId(nextId)
        setSuccessMsg('')
        loadFeat(nextId, initialFeat ?? null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, featId, initialFeat])

    function handleAddBonus() {
        const trimmedTarget = String(bonusDraft.target || '').trim().toUpperCase()
        const numericValue = Number(bonusDraft.value)
        if (!trimmedTarget || Number.isNaN(numericValue)) {
            setErrorMsg('Select a bonus target and enter a valid number.')
            return
        }
        setErrorMsg('')
        setBonuses((prev) => [
            ...prev,
            {
                target: trimmedTarget,
                value: numericValue,
                note: bonusDraft.note.trim(),
            },
        ])
        setBonusDraft(EMPTY_BONUS)
    }

    function handleRemoveBonus(idx) {
        setBonuses((prev) => prev.filter((_, i) => i !== idx))
    }

    async function handleSave(e) {
        e.preventDefault()
        setErrorMsg('')
        setSuccessMsg('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setErrorMsg('Enter a feat name.')
            return
        }

        const payload = {
            name: trimmedName,
            minLevel: minLevel === '' ? null : Number(minLevel),
            description: description.trim() || null,
            bonuses: bonuses
                .filter((b) => b.target && String(b.target).trim() && !Number.isNaN(Number(b.value)))
                .map((b) => ({
                    target: String(b.target).trim().toUpperCase(),
                    value: Number(b.value),
                    note: b.note && String(b.note).trim() ? String(b.note).trim() : null,
                })),
            ...(isNewMode ? { isTemplate: false } : {}),
        }

        setSaving(true)
        try {
            if (isNewMode) {
                const res = await fetch('/api/feats', {
                    method: 'POST',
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
                    const err = new Error('Error creating feat')
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.feat ?? createdData
                const createdId = createdObj?.id ?? null

                if (createdId != null) {
                    setActiveFeatId(createdId)
                    setFeatObj(createdObj)
                    setSelectedTemplateId('')
                    onFeatCreated?.(createdId, createdObj)
                    setSuccessMsg('New feat created.')
                    await loadFeat(createdId, createdObj)
                } else {
                    setSuccessMsg('New feat created.')
                }
            } else {
                const res = await fetch(`/api/feats/${activeFeatId}`, {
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
                    const err = new Error('Error updating feat')
                    err.status = res.status
                    throw err
                }

                setSuccessMsg('Feat changes saved.')
                await loadFeat(activeFeatId)
            }
        } catch (err) {
            handleError(err, 'Failed to save feat.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="dnd-camp-oldal">
            <div className="dnd-camp-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'New Feat'
                            : featObj?.name
                                ? `${featObj.name} – Edit`
                                : 'Edit Feat'}
                    </h1>
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back to Feats
                        </button>
                    )}
                    {onKilepes && (
                        <button type="button" onClick={onKilepes}>
                            Logout
                        </button>
                    )}
                </div>
            </div>

            {errorMsg && <p className="dnd-camp-hiba">{errorMsg}</p>}
            {successMsg && <p className="dnd-camp-siker">{successMsg}</p>}

            {loading ? (
                <p className="dnd-camp-lap">Loading feat...</p>
            ) : !isNewMode && !featObj ? (
                <p className="dnd-camp-lap">Feat not found.</p>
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
                                        {t.minLevel != null ? ` (Min. LVL ${t.minLevel})` : ''}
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
                            <span className="dnd-camp-felirat">FEAT NAME *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">MIN LEVEL</span>
                                <input
                                    type="number"
                                    min={1}
                                    className="dnd-camp-input"
                                    value={minLevel}
                                    onChange={(e) => setMinLevel(e.target.value)}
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
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                                <span className="dnd-camp-lab">FEAT DESCRIPTION</span>
                            </div>
                        </div>

                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">BONUSES</h2>
                                <div className="dnd-camp-gombok" style={{ marginBottom: '0.75rem' }}>
                                    <select
                                        className="dnd-camp-select"
                                        value={bonusDraft.target}
                                        onChange={(e) =>
                                            setBonusDraft((prev) => ({ ...prev, target: e.target.value }))
                                        }
                                    >
                                        {BONUS_TARGETS.map((t) => (
                                            <option key={t.value} value={t.value}>
                                                {t.label}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        type="number"
                                        className="dnd-camp-input"
                                        placeholder="Value"
                                        value={bonusDraft.value}
                                        onChange={(e) =>
                                            setBonusDraft((prev) => ({ ...prev, value: e.target.value }))
                                        }
                                    />
                                    <input
                                        type="text"
                                        className="dnd-camp-input"
                                        placeholder="Note"
                                        value={bonusDraft.note}
                                        onChange={(e) =>
                                            setBonusDraft((prev) => ({ ...prev, note: e.target.value }))
                                        }
                                    />
                                    <button type="button" onClick={handleAddBonus}>
                                        Add
                                    </button>
                                </div>

                                {bonuses.length === 0 ? (
                                    <p>No bonuses added.</p>
                                ) : (
                                    <ul style={{ paddingLeft: '1.1rem', margin: 0 }}>
                                        {bonuses.map((b, idx) => (
                                            <li key={idx} style={{ marginBottom: '0.4rem' }}>
                                                <span>
                                                    <strong>{b.target}</strong>:{' '}
                                                    {Number(b.value) >= 0 ? `+${b.value}` : b.value}
                                                    {b.note ? ` (${b.note})` : ''}
                                                </span>{' '}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveBonus(idx)}
                                                >
                                                    Remove
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <span className="dnd-camp-lab">FEAT MODIFIERS</span>
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-mentes-sor">
                        <button type="submit" disabled={saving || loading}>
                            {saving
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
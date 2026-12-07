import { useEffect, useState } from 'react'
import './CurrentCampPage.css'
import { getCurrentUser } from '../api.js'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

export default function CurrentSpellPage({
                                             token,
                                             spellId,
                                             initialSpell,
                                             onSpellCreated,
                                             onVissza,
                                             onKilepes,
                                         }) {
    const [activeSpellId, setActiveSpellId] = useState(spellId ?? null)
    const [spellObj, setSpellObj] = useState(initialSpell ?? null)

    const [templates, setTemplates] = useState([])
    const [selectedTemplateId, setSelectedTemplateId] = useState('')

    const [name, setName] = useState('')
    const [spellLevel, setSpellLevel] = useState('0')
    const [school, setSchool] = useState('')
    const [castingTime, setCastingTime] = useState('')
    const [range, setRange] = useState('')
    const [duration, setDuration] = useState('')
    const [attacSave, setAttacSave] = useState('')
    const [effect, setEffect] = useState('')
    const [classes, setClasses] = useState('')
    const [description, setDescription] = useState('')

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const isNewMode = activeSpellId == null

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
        setSpellObj(null)
        setSelectedTemplateId('')
        setName('')
        setSpellLevel('0')
        setSchool('')
        setCastingTime('')
        setRange('')
        setDuration('')
        setAttacSave('')
        setEffect('')
        setClasses('')
        setDescription('')
    }

    function kitoltMezoket(adat) {
        const obj = adat?.spell ?? adat
        setSpellObj(obj)
        if (obj?.id != null) {
            setActiveSpellId(obj.id)
        }
        setName(obj?.name ?? '')
        setSpellLevel(obj?.spellLevel != null ? String(obj.spellLevel) : '0')
        setSchool(obj?.school ?? '')
        setCastingTime(obj?.castingTime ?? '')
        setRange(obj?.range ?? '')
        setDuration(obj?.duration ?? '')
        setAttacSave(obj?.attacSave ?? '')
        setEffect(obj?.effect ?? '')
        setClasses(obj?.classes ?? '')
        setDescription(obj?.description ?? '')
    }

    function handleTemplateSelect(e) {
        const val = e.target.value
        setSelectedTemplateId(val)
        if (!val) return

        const sablon = templates.find((t) => String(t?.id) === String(val))
        if (!sablon) return

        setName(sablon.name ?? '')
        setSpellLevel(sablon.spellLevel != null ? String(sablon.spellLevel) : '0')
        setSchool(sablon.school ?? '')
        setCastingTime(sablon.castingTime ?? '')
        setRange(sablon.range ?? '')
        setDuration(sablon.duration ?? '')
        setAttacSave(sablon.attacSave ?? '')
        setEffect(sablon.effect ?? '')
        setClasses(sablon.classes ?? '')
        setDescription(sablon.description ?? '')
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

            const res = await fetch(`/api/spells/${targetId}`, {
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
                const err = new Error('Hiba a varázslat betöltésekor')
                err.status = res.status
                throw err
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült betölteni a varázslat adatait.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        if (!isNewMode) return

        let aktiv = true
        async function betoltSablonokat() {
            try {
                const res = await fetch('/api/spells/templates', {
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
                // ha nem sikerül betölteni a sablonokat, az üres űrlap ugyanúgy használható
            }
        }

        betoltSablonokat()
        return () => {
            aktiv = false
        }
    }, [token, isNewMode, onKilepes])

    useEffect(() => {
        const nextId = spellId ?? initialSpell?.id ?? null
        setActiveSpellId(nextId)
        setSiker('')
        betoltes(nextId, initialSpell ?? null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, spellId, initialSpell])

    async function handleSave(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setHiba('Add meg a varázslat nevét.')
            return
        }

        const parsedLevel = Number(spellLevel)
        if (Number.isNaN(parsedLevel) || parsedLevel < 0 || parsedLevel > 9) {
            setHiba('A varázslat szintje 0 és 9 között legyen.')
            return
        }

        let currentUserId = null
        try {
            const me = await getCurrentUser(token)
            currentUserId = me.id
        } catch {
            setHiba('Hiba az azonosításba')
        }

        const payload = {
            name: trimmedName,
            spellLevel: parsedLevel,
            school: school.trim() || null,
            castingTime: castingTime.trim() || null,
            range: range.trim() || null,
            duration: duration.trim() || null,
            attacSave: attacSave.trim() || null,
            effect: effect.trim() || null,
            classes: classes.trim() || null,
            description: description.trim() || null,
            isTemplate: false,
            user: currentUserId,
        }

        setMentesFolyamatban(true)
        try {
            if (isNewMode) {
                const res = await fetch('/api/spells', {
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
                    const err = new Error('Hiba a varázslat létrehozásakor')
                    err.status = res.status
                    throw err
                }

                const createdData = await res.json().catch(() => null)
                const createdObj = createdData?.spell ?? createdData
                const createdId = createdObj?.id ?? null

                if (createdId != null) {
                    setActiveSpellId(createdId)
                    setSpellObj(createdObj)
                    setSelectedTemplateId('')
                    onSpellCreated?.(createdId, createdObj)
                    setSiker('Új varázslat létrehozva.')
                    await betoltes(createdId, createdObj)
                } else {
                    setSiker('Új varázslat létrehozva.')
                }
            } else {
                const res = await fetch(`/api/spells/${activeSpellId}`, {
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
                    const err = new Error('Hiba a varázslat módosításakor')
                    err.status = res.status
                    throw err
                }

                setSiker('Varázslat módosításai elmentve.')
                await betoltes(activeSpellId)
            }
        } catch (err) {
            kezeliHibat(err, 'Nem sikerült menteni a varázslatot.')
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
                            ? 'Új varázslat'
                            : spellObj?.name
                                ? `${spellObj.name} – Módosítás`
                                : 'Varázslat módosítása'}
                    </h1>
                </div>

                <div className="dnd-camp-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Vissza a varázslatokhoz
                        </button>
                    )}
                    {onKilepes && (
                        <button type="button" onClick={onKilepes}>
                            Kilépés
                        </button>
                    )}
                </div>
            </div>

            {hiba && <p className="dnd-camp-hiba">{hiba}</p>}
            {siker && <p className="dnd-camp-siker">{siker}</p>}

            {tolt ? (
                <p className="dnd-camp-lap">Varázslat betöltése...</p>
            ) : !isNewMode && !spellObj ? (
                <p className="dnd-camp-lap">A kiválasztott varázslat nem található.</p>
            ) : (
                <form className="dnd-camp-lap" onSubmit={handleSave}>
                    {isNewMode && (
                        <div className="dnd-camp-meta-mezo" style={{ marginBottom: '1rem' }}>
                            <span className="dnd-camp-felirat">KITÖLTÉS SABLONBÓL</span>
                            <select
                                className="dnd-camp-input"
                                value={selectedTemplateId}
                                onChange={handleTemplateSelect}
                            >
                                <option value="">
                                    {templates.length > 0
                                        ? '-- Válassz sablont (opcionális) --'
                                        : '-- Nincs elérhető sablon --'}
                                </option>
                                {templates.map((t) => (
                                    <option key={t.id} value={String(t.id)}>
                                        {t.name} (LVL {t.spellLevel ?? 0})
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
                            <span className="dnd-camp-felirat">VARÁZSLAT NÉV *</span>
                        </div>

                        <div className="dnd-camp-meta-racs">
                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">SZINT (0-9) *</span>
                                <input
                                    type="number"
                                    min={0}
                                    max={9}
                                    className="dnd-camp-input"
                                    value={spellLevel}
                                    onChange={(e) => setSpellLevel(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">ISKOLA</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={school}
                                    onChange={(e) => setSchool(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">VARÁZSLÁSI IDŐ</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={castingTime}
                                    onChange={(e) => setCastingTime(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">HATÓTÁV</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={range}
                                    onChange={(e) => setRange(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">IDŐTARTAM</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">TÁMADÁS / MENTŐ</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={attacSave}
                                    onChange={(e) => setAttacSave(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">HATÁS (EFFECT)</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={effect}
                                    onChange={(e) => setEffect(e.target.value)}
                                />
                            </div>

                            <div className="dnd-camp-meta-mezo">
                                <span className="dnd-camp-felirat">KASZTOK</span>
                                <input
                                    type="text"
                                    className="dnd-camp-input"
                                    value={classes}
                                    onChange={(e) => setClasses(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="dnd-camp-fo-racs">
                        <div className="dnd-camp-oszlop">
                            <div className="dnd-camp-blokk">
                                <h2 className="dnd-camp-blokk-cim">LEÍRÁS</h2>
                                <textarea
                                    className="dnd-camp-textarea"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                                <span className="dnd-camp-lab">VARÁZSLAT LEÍRÁSA</span>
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
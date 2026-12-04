import { useEffect, useMemo, useState } from 'react'
import { createCharacter, getCharacters, getCurrentUser } from '../api.js'
import './CurrentCharacterPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function parseOptionalInt(val, fallback = null) {
    if (val === '' || val == null) return fallback
    const num = Number(val)
    return Number.isNaN(num) ? fallback : Math.trunc(num)
}

function getCharacterId(karakter) {
    return karakter?.id ?? karakter?.characterId ?? null
}

function getClassName(cc) {
    return (
        cc?.classname ??
        cc?.className ??
        cc?.name ??
        cc?.characterClassName ??
        cc?.type ??
        'Kaszt'
    )
}

function getClassLevel(cc) {
    const raw = cc?.level ?? cc?.lvl ?? cc?.classLvl ?? 1
    const num = Number(raw)
    return Number.isNaN(num) ? 1 : Math.max(1, Math.trunc(num))
}

function getClassId(cc) {
    return cc?.id ?? cc?.characterClassId ?? null
}

function getClassCharacterId(cc, fallbackCharacterId) {
    return (
        cc?.characterId ??
        cc?.character?.id ??
        (typeof cc?.character === 'number' ? cc.character : null) ??
        fallbackCharacterId
    )
}

function belongsToCharacter(cc, characterId) {
    if (characterId == null) return false
    const charId = cc?.characterId ?? cc?.character?.id ?? cc?.character ?? null
    return charId != null && String(charId) === String(characterId)
}

function normalizeSpellSlots(rawSlots) {
    if (!Array.isArray(rawSlots)) return []
    const byLevel = new Map()

    for (const item of rawSlots) {
        const lvl = Math.min(9, Math.max(1, parseOptionalInt(item?.level ?? item?.spellLevel, 0) ?? 0))
        const max = Math.max(0, parseOptionalInt(item?.max ?? item?.maxSlots, 0) ?? 0)
        const rawUsed = parseOptionalInt(item?.used ?? item?.usedSlots, 0) ?? 0
        if (!lvl || max <= 0) continue

        const used = Math.min(Math.max(0, rawUsed), max)
        byLevel.set(lvl, { level: lvl, max, used })
    }

    return Array.from(byLevel.values()).sort((a, b) => a.level - b.level)
}

export default function CurrentCharacterPage({
                                                 token,
                                                 characterId,
                                                 onCharacterCreated,
                                                 onVissza,
                                                 onKilepes,
                                             }) {
    const [activeCharacterId, setActiveCharacterId] = useState(
        characterId !== undefined ? characterId : null
    )
    const [currentUser, setCurrentUser] = useState(null)
    const [character, setCharacter] = useState(null)
    const [savedClasses, setSavedClasses] = useState([])

    const [name, setName] = useState('')
    const [race, setRace] = useState('')
    const [str, setStr] = useState('')
    const [dex, setDex] = useState('')
    const [con, setCon] = useState('')
    const [inte, setInte] = useState('')
    const [wis, setWis] = useState('')
    const [cha, setCha] = useState('')
    const [backGround, setBackGround] = useState('')
    const [desc, setDesc] = useState('')
    const [currentHp, setCurrentHp] = useState('')
    const [maxHp, setMaxHp] = useState('')
    const [ac, setAc] = useState('')

    const [classNameInput, setClassNameInput] = useState('')
    const [classLvlInput, setClassLvlInput] = useState('')
    const [draftClasses, setDraftClasses] = useState([])

    const [slotLvlInput, setSlotLvlInput] = useState('')
    const [slotCountInput, setSlotCountInput] = useState('')
    const [spellSlots, setSpellSlots] = useState([])

    const [tolt, setTolt] = useState(false)
    const [mentesFolyamatban, setMentesFolyamatban] = useState(false)
    const [hiba, setHiba] = useState('')
    const [siker, setSiker] = useState('')

    const isNewMode = activeCharacterId == null

    const authHeaders = useMemo(
        () => ({
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        }),
        [token]
    )

    function kezeliAuthVagyHiba(err, alapertelmezettUzenet) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setHiba('Nincs jogosultságod ehhez a művelethez')
            return
        }
        setHiba(err?.message || alapertelmezettUzenet)
    }

    function resetEmptySheet() {
        setCharacter(null)
        setSavedClasses([])
        setName('')
        setRace('')
        setStr('')
        setDex('')
        setCon('')
        setInte('')
        setWis('')
        setCha('')
        setBackGround('')
        setDesc('')
        setCurrentHp('')
        setMaxHp('')
        setAc('')
        setClassNameInput('')
        setClassLvlInput('')
        setDraftClasses([])
        setSlotLvlInput('')
        setSlotCountInput('')
        setSpellSlots([])
    }

    function populateFromCharacter(data, classesList, targetId) {
        const charObj = data?.character ?? data
        setCharacter(charObj)
        setName(charObj?.name ?? '')
        setRace(charObj?.race ?? '')
        setStr(charObj?.str ?? '')
        setDex(charObj?.dex ?? '')
        setCon(charObj?.con ?? '')
        setInte(charObj?.inte ?? '')
        setWis(charObj?.wis ?? '')
        setCha(charObj?.cha ?? '')
        setBackGround(charObj?.backGround ?? '')
        setDesc(charObj?.desc ?? '')
        const resolvedMaxHp = charObj?.maxHp ?? ''
        setMaxHp(resolvedMaxHp)
        setCurrentHp(charObj?.currentHp ?? resolvedMaxHp)
        setAc(charObj?.ac ?? '')

        const directClasses = charObj?.classes ?? charObj?.characterClasses ?? []
        const resolvedId = getCharacterId(charObj) ?? targetId
        const rawClasses =
            Array.isArray(directClasses) && directClasses.length > 0
                ? directClasses
                : (classesList || []).filter((cc) => belongsToCharacter(cc, resolvedId))

        setSavedClasses(
            rawClasses.map((cc, idx) => ({
                ...cc,
                _key: getClassId(cc) ?? `saved-${idx}`,
                name: getClassName(cc),
                lvl: getClassLevel(cc),
                _origName: getClassName(cc),
                _origLvl: getClassLevel(cc),
            }))
        )

        setSpellSlots(normalizeSpellSlots(charObj?.spellSlots))
    }

    async function betoltes(targetId) {
        setTolt(true)
        setHiba('')
        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            if (targetId == null) {
                resetEmptySheet()
                return
            }

            const [charRes, classesRes] = await Promise.all([
                fetch(`/api/characters/${targetId}`, { headers: authHeaders }),
                fetch('/api/character-classes?page=0&size=500', { headers: authHeaders }).catch(
                    () => null
                ),
            ])

            if (charRes.status === 401) {
                onKilepes?.()
                return
            }

            const classesList =
                classesRes && classesRes.ok ? kicsomagolLista(await classesRes.json()) : []

            if (charRes.ok) {
                const charData = await charRes.json()
                populateFromCharacter(charData, classesList, targetId)
                return
            }

            const allChars = kicsomagolLista(await getCharacters(token).catch(() => []))
            const found = allChars.find((c) => String(getCharacterId(c)) === String(targetId))
            if (found) {
                populateFromCharacter(found, classesList, targetId)
                return
            }

            const err = new Error('Hiba a karakter betöltésekor')
            err.status = charRes.status
            throw err
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült betölteni a karakter adatait.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        const nextId = characterId !== undefined ? characterId : null
        setActiveCharacterId(nextId)
        setSiker('')
        setDraftClasses([])
        betoltes(nextId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, characterId])

    const savedLvlSum = savedClasses.reduce(
        (sum, cc) => sum + Math.max(1, Number(cc.lvl) || 1),
        0
    )
    const draftLvlSum = draftClasses.reduce(
        (sum, dc) => sum + Math.max(1, Number(dc.lvl) || 1),
        0
    )
    const totalClassLvl =
        savedClasses.length + draftClasses.length > 0
            ? savedLvlSum + draftLvlSum
            : (character?.lvl ?? 1)

    function handleAddSpellSlot() {
        const parsedLvl = parseOptionalInt(slotLvlInput, null)
        const parsedCount = parseOptionalInt(slotCountInput, null)

        if (parsedLvl == null || parsedLvl < 1 || parsedLvl > 9) {
            setHiba('A spell slot szintje 1 és 9 között legyen.')
            return
        }
        if (parsedCount == null || parsedCount < 0) {
            setHiba('A spell slot darabszáma legalább 0 legyen.')
            return
        }

        setHiba('')
        setSpellSlots((prev) => {
            if (parsedCount === 0) {
                return prev.filter((slot) => slot.level !== parsedLvl)
            }
            const existing = prev.find((slot) => slot.level === parsedLvl)
            const nextItem = {
                level: parsedLvl,
                max: parsedCount,
                used: existing ? Math.min(existing.used, parsedCount) : 0,
            }
            const withoutLvl = prev.filter((slot) => slot.level !== parsedLvl)
            return [...withoutLvl, nextItem].sort((a, b) => a.level - b.level)
        })
        setSlotLvlInput('')
        setSlotCountInput('')
    }

    function handleToggleSpellSlotCheckbox(level, index, isChecked) {
        setSpellSlots((prev) =>
            prev.map((slot) => {
                if (slot.level !== level) return slot
                const nextUsed = isChecked ? index : index + 1
                return {
                    ...slot,
                    used: Math.min(Math.max(nextUsed, 0), slot.max),
                }
            })
        )
    }

    function handleRemoveSpellSlotLevel(level) {
        setSpellSlots((prev) => prev.filter((slot) => slot.level !== level))
    }

    function handleUpdateSavedClassField(key, field, value) {
        setSavedClasses((prev) =>
            prev.map((cc) => (cc._key === key ? { ...cc, [field]: value } : cc))
        )
    }

    function handleUpdateDraftClassField(tempId, field, value) {
        setDraftClasses((prev) =>
            prev.map((dc) => (dc.tempId === tempId ? { ...dc, [field]: value } : dc))
        )
    }

    function handleAddDraftClass() {
        const trimmed = classNameInput.trim()
        if (!trimmed) {
            setHiba('Add meg a kaszt nevét.')
            return
        }
        const parsedLvl = Math.max(1, parseOptionalInt(classLvlInput, 1) ?? 1)
        setHiba('')
        setDraftClasses((prev) => [
            ...prev,
            {
                tempId: `${Date.now()}-${Math.random()}`,
                name: trimmed,
                lvl: parsedLvl,
            },
        ])
        setClassNameInput('')
        setClassLvlInput('')
    }

    function handleRemoveDraftClass(tempId) {
        setDraftClasses((prev) => prev.filter((item) => item.tempId !== tempId))
    }

    async function handleDeleteSavedClass(cc) {
        const classId = getClassId(cc)
        if (!classId || activeCharacterId == null) return

        setHiba('')
        setSiker('')
        setMentesFolyamatban(true)
        try {
            const res = await fetch(`/api/character-classes/${classId}`, {
                method: 'DELETE',
                headers: authHeaders,
            })
            if (res.status === 401) {
                onKilepes?.()
                return
            }
            if (res.status === 403) {
                setHiba('Nincs jogosultságod törölni ezt a kasztot (403 Forbidden).')
                return
            }
            if (!res.ok) {
                const err = new Error('Hiba a kaszt törlésekor')
                err.status = res.status
                throw err
            }
            setSiker('Kaszt eltávolítva.')
            await betoltes(activeCharacterId)
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült törölni a kasztot.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    async function mentModositottKasztokat(targetCharacterId) {
        let forbiddenOccurred = false
        for (const cc of savedClasses) {
            const trimmedName = String(cc.name ?? '').trim()
            if (!trimmedName) {
                throw new Error('A mentett kaszt neve nem lehet üres.')
            }
            const normalizedLvl = Math.max(1, parseOptionalInt(cc.lvl, 1) ?? 1)
            const changed =
                trimmedName !== cc._origName || normalizedLvl !== Number(cc._origLvl)

            if (!changed) continue

            const classId = getClassId(cc)
            const ownerCharId = Number(getClassCharacterId(cc, targetCharacterId))
            const classPayload = {
                character: ownerCharId,
                classname: trimmedName,
                level: normalizedLvl,
            }

            if (classId != null) {
                const putRes = await fetch(`/api/character-classes/${classId}`, {
                    method: 'PUT',
                    headers: authHeaders,
                    body: JSON.stringify(classPayload),
                })

                if (putRes.status === 401) {
                    onKilepes?.()
                    return { ok: false, forbidden: false }
                }

                if (putRes.ok) {
                    continue
                }

                if (putRes.status === 403) {
                    forbiddenOccurred = true
                    continue
                }

                if (putRes.status === 405) {
                    const delRes = await fetch(`/api/character-classes/${classId}`, {
                        method: 'DELETE',
                        headers: authHeaders,
                    })
                    if (delRes.status === 401) {
                        onKilepes?.()
                        return { ok: false, forbidden: false }
                    }
                    if (delRes.status === 403) {
                        forbiddenOccurred = true
                        continue
                    }
                    const postRes = await fetch('/api/character-classes', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify(classPayload),
                    })
                    if (postRes.status === 401) {
                        onKilepes?.()
                        return { ok: false, forbidden: false }
                    }
                    if (postRes.status === 403) {
                        forbiddenOccurred = true
                        continue
                    }
                    if (!postRes.ok) {
                        const err = new Error('Hiba a kaszt frissítésekor')
                        err.status = postRes.status
                        throw err
                    }
                    continue
                }

                const err = new Error('Hiba a kaszt módosításakor')
                err.status = putRes.status
                throw err
            }
        }
        return { ok: true, forbidden: forbiddenOccurred }
    }

    async function mentUjKasztokat(targetCharacterId, classesToSave) {
        let forbiddenOccurred = false
        for (const dc of classesToSave) {
            const trimmedName = String(dc.name ?? '').trim()
            if (!trimmedName) continue
            const classPayload = {
                character: Number(targetCharacterId),
                classname: trimmedName,
                level: Math.max(1, parseOptionalInt(dc.lvl, 1) ?? 1),
            }
            const ccRes = await fetch('/api/character-classes', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify(classPayload),
            })
            if (ccRes.status === 401) {
                onKilepes?.()
                return { ok: false, forbidden: false }
            }
            if (ccRes.status === 403) {
                forbiddenOccurred = true
                continue
            }
            if (!ccRes.ok) {
                const err = new Error('Hiba a kaszt mentésekor')
                err.status = ccRes.status
                throw err
            }
        }
        return { ok: true, forbidden: forbiddenOccurred }
    }

    async function handleSaveCharacter(e) {
        e.preventDefault()
        setHiba('')
        setSiker('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setHiba('Add meg a karakter nevét.')
            return
        }

        const ownerId =
            character?.userId ??
            character?.user?.id ??
            (typeof character?.user === 'number' ? character.user : currentUser?.id)

        if (ownerId == null) {
            setHiba('Nem sikerült azonosítani a bejelentkezett felhasználót.')
            return
        }

        const trimmedClassName = classNameInput.trim()
        const classesToPersist = trimmedClassName
            ? [
                ...draftClasses,
                {
                    tempId: `pending-${Date.now()}`,
                    name: trimmedClassName,
                    lvl: Math.max(1, parseOptionalInt(classLvlInput, 1) ?? 1),
                },
            ]
            : draftClasses

        const draftAndPendingSum = classesToPersist.reduce(
            (sum, dc) => sum + Math.max(1, parseOptionalInt(dc.lvl, 1) ?? 1),
            0
        )
        const finalLvl =
            savedClasses.length + classesToPersist.length > 0
                ? savedLvlSum + draftAndPendingSum
                : (character?.lvl ?? 1)

        const resolvedMaxHp = parseOptionalInt(maxHp, 10) ?? 10
        const resolvedCurrentHp = isNewMode
            ? resolvedMaxHp
            : currentHp === '' || currentHp == null
                ? resolvedMaxHp
                : (parseOptionalInt(currentHp, resolvedMaxHp) ?? resolvedMaxHp)

        const normalizedSlots = normalizeSpellSlots(spellSlots)

        const payload = {
            name: trimmedName,
            race: race.trim() || null,
            lvl: finalLvl,
            str: parseOptionalInt(str),
            dex: parseOptionalInt(dex),
            con: parseOptionalInt(con),
            inte: parseOptionalInt(inte),
            wis: parseOptionalInt(wis),
            cha: parseOptionalInt(cha),
            backGround: backGround.trim() || null,
            desc: desc.trim() || null,
            currentHp: resolvedCurrentHp,
            maxHp: resolvedMaxHp,
            ac: parseOptionalInt(ac, 10),
            user: Number(ownerId),
            spellSlots: normalizedSlots,
        }

        setMentesFolyamatban(true)
        try {
            if (isNewMode) {
                const ujKarakter = await createCharacter(token, payload)
                const kimenet = ujKarakter?.character ?? ujKarakter
                const createdId = getCharacterId(kimenet)

                let classForbidden = false
                if (createdId != null && classesToPersist.length > 0) {
                    const resObj = await mentUjKasztokat(createdId, classesToPersist)
                    if (!resObj.ok) return
                    classForbidden = resObj.forbidden
                }

                setDraftClasses([])
                setClassNameInput('')
                setClassLvlInput('')
                if (createdId != null) {
                    setActiveCharacterId(createdId)
                    onCharacterCreated?.(createdId, kimenet)
                    setSiker(
                        classForbidden
                            ? 'Új karakter létrehozva, de a kasztok mentéséhez nincs jogosultság (403).'
                            : 'Új karakter létrehozva.'
                    )
                    await betoltes(createdId)
                } else {
                    setSiker('Új karakter létrehozva.')
                }
            } else {
                const res = await fetch(`/api/characters/${activeCharacterId}`, {
                    method: 'PUT',
                    headers: authHeaders,
                    body: JSON.stringify(payload),
                })

                if (res.status === 401) {
                    onKilepes?.()
                    return
                }
                if (!res.ok) {
                    const err = new Error('Hiba a karakter mentésekor')
                    err.status = res.status
                    throw err
                }

                const updObj = await mentModositottKasztokat(activeCharacterId)
                if (!updObj.ok) return

                let newObj = { ok: true, forbidden: false }
                if (classesToPersist.length > 0) {
                    newObj = await mentUjKasztokat(activeCharacterId, classesToPersist)
                    if (!newObj.ok) return
                }

                const anyForbidden = updObj.forbidden || newObj.forbidden
                setDraftClasses([])
                setClassNameInput('')
                setClassLvlInput('')
                setSiker(
                    anyForbidden
                        ? 'Karakterlap mentve, de legalább egy kaszt módosításához/mentéséhez nincs jogosultság (403).'
                        : 'Karakterlap, kasztok és spell slotok sikeresen mentve.'
                )
                await betoltes(activeCharacterId)
            }
        } catch (err) {
            kezeliAuthVagyHiba(err, 'Nem sikerült menteni a karaktert.')
        } finally {
            setMentesFolyamatban(false)
        }
    }

    const abilities = [
        { label: 'ERŐ', value: str, setter: setStr },
        { label: 'ÜGYESSÉG', value: dex, setter: setDex },
        { label: 'ÁLLÓKÉPESSÉG', value: con, setter: setCon },
        { label: 'INTELLIGENCIA', value: inte, setter: setInte },
        { label: 'BÖLCSESSÉG', value: wis, setter: setWis },
        { label: 'KARIZMA', value: cha, setter: setCha },
    ]

    return (
        <div className="dnd-lap-oldal">
            <div className="dnd-lap-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'Új karakter'
                            : character?.name
                                ? `${character.name} – Módosítás`
                                : 'Karakterlap'}
                    </h1>
                    {currentUser && (
                        <span>
                            Bejelentkezve: <strong>{currentUser.username}</strong> (ID: {currentUser.id})
                        </span>
                    )}
                </div>
                <div className="dnd-lap-gombok">
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Vissza a karakterekhez
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Kilépés
                    </button>
                </div>
            </div>

            {hiba && <p className="dnd-hiba">{hiba}</p>}
            {siker && <p className="dnd-keretes-blokk">{siker}</p>}

            {tolt ? (
                <p className="dnd-keretes-blokk">Karakter betöltése...</p>
            ) : !isNewMode && !character ? (
                <p className="dnd-keretes-blokk">A kiválasztott karakter nem található.</p>
            ) : (
                <form className="dnd-karakterlap" onSubmit={handleSaveCharacter}>
                    <div className="dnd-lap-top">
                        <div className="dnd-nev-doboz">
                            <input
                                className="dnd-lap-input"
                                style={{ fontSize: '1.15rem', fontWeight: 700 }}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <span className="dnd-felirat">KARAKTER NÉV</span>
                        </div>

                        <div className="dnd-meta-racs">
                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">KARAKTER SZINT</span>
                                <span style={{ fontWeight: 700, padding: '2px 4px' }}>
                                    {totalClassLvl} lvl
                                </span>
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">FAJ</span>
                                <input
                                    className="dnd-lap-input"
                                    value={race}
                                    onChange={(e) => setRace(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">HÁTTÉR</span>
                                <input
                                    className="dnd-lap-input"
                                    value={backGround}
                                    onChange={(e) => setBackGround(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="dnd-fo-racs">
                        <div className="dnd-tulajdonsag-oszlop">
                            {abilities.map((ab) => (
                                <div className="dnd-kocka" key={ab.label}>
                                    <span className="dnd-felirat">{ab.label}</span>
                                    <input
                                        type="number"
                                        className="dnd-lap-input dnd-kocka-input"
                                        value={ab.value}
                                        onChange={(e) => ab.setter(e.target.value)}
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="dnd-kozep-oszlop">
                            <div className="dnd-harci-sor">
                                <div className="dnd-kocka dnd-kocka-kicsi">
                                    <input
                                        type="number"
                                        className="dnd-lap-input dnd-kocka-input"
                                        value={ac}
                                        onChange={(e) => setAc(e.target.value)}
                                        required
                                    />
                                    <span className="dnd-felirat">VÉDELMI OSZTÁLY (AC)</span>
                                </div>

                                <div className="dnd-kocka dnd-kocka-kicsi">
                                    <input
                                        type="number"
                                        className="dnd-lap-input dnd-kocka-input"
                                        value={maxHp}
                                        onChange={(e) => setMaxHp(e.target.value)}
                                        required
                                    />
                                    <span className="dnd-felirat">MAX HP</span>
                                </div>
                            </div>

                            {!isNewMode && (
                                <div className="dnd-kocka dnd-kocka-kicsi">
                                    <input
                                        type="number"
                                        className="dnd-lap-input dnd-kocka-input"
                                        value={currentHp}
                                        onChange={(e) => setCurrentHp(e.target.value)}
                                    />
                                    <span className="dnd-felirat">JELENLEGI HP</span>
                                </div>
                            )}

                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">KASZTOK (CHARACTERCLASS)</h2>
                                <div
                                    style={{
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 80px auto',
                                        gap: '8px',
                                        alignItems: 'end',
                                        marginBottom: '6px',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '2px',
                                            borderBottom: '1px solid #444',
                                            paddingBottom: '2px',
                                        }}
                                    >
                                        <span className="dnd-felirat">KASZT NÉV</span>
                                        <input
                                            type="text"
                                            className="dnd-lap-input"
                                            value={classNameInput}
                                            onChange={(e) => setClassNameInput(e.target.value)}
                                        />
                                    </div>

                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '2px',
                                            borderBottom: '1px solid #444',
                                            paddingBottom: '2px',
                                        }}
                                    >
                                        <span className="dnd-felirat">LVL</span>
                                        <input
                                            type="number"
                                            min="1"
                                            className="dnd-lap-input"
                                            style={{ textAlign: 'center' }}
                                            value={classLvlInput}
                                            onChange={(e) => setClassLvlInput(e.target.value)}
                                        />
                                    </div>

                                    <button type="button" onClick={handleAddDraftClass}>
                                        Felvesz
                                    </button>
                                </div>

                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'flex-end',
                                        fontSize: '0.75rem',
                                    }}
                                >
                                    <span className="dnd-felirat">ÖSSZ: {totalClassLvl} LVL</span>
                                </div>

                                {savedClasses.length > 0 && (
                                    <ul className="dnd-kaszt-lista">
                                        {savedClasses.map((cc) => (
                                            <li className="dnd-kaszt-elem" key={cc._key}>
                                                <input
                                                    type="text"
                                                    className="dnd-lap-input"
                                                    value={cc.name}
                                                    onChange={(e) =>
                                                        handleUpdateSavedClassField(
                                                            cc._key,
                                                            'name',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    className="dnd-lap-input"
                                                    style={{ width: '64px', textAlign: 'center' }}
                                                    value={cc.lvl}
                                                    onChange={(e) =>
                                                        handleUpdateSavedClassField(
                                                            cc._key,
                                                            'lvl',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteSavedClass(cc)}
                                                    disabled={mentesFolyamatban}
                                                >
                                                    Törlés
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {draftClasses.length > 0 && (
                                    <ul className="dnd-kaszt-lista">
                                        {draftClasses.map((dc) => (
                                            <li className="dnd-kaszt-elem" key={dc.tempId}>
                                                <input
                                                    type="text"
                                                    className="dnd-lap-input"
                                                    value={dc.name}
                                                    onChange={(e) =>
                                                        handleUpdateDraftClassField(
                                                            dc.tempId,
                                                            'name',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    className="dnd-lap-input"
                                                    style={{ width: '64px', textAlign: 'center' }}
                                                    value={dc.lvl}
                                                    onChange={(e) =>
                                                        handleUpdateDraftClassField(
                                                            dc.tempId,
                                                            'lvl',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveDraftClass(dc.tempId)}
                                                >
                                                    X
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>

                        <div className="dnd-jobb-oszlop">
                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">KARAKTER LEÍRÁS</h2>
                                <textarea
                                    className="dnd-lap-textarea"
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-lap-lab">JELLEMZŐK ÉS JEGYZETEK</span>
                            </div>

                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">SPELL SLOT</h2>

                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '10px',
                                    }}
                                >
                                    <input
                                        type="number"
                                        min="1"
                                        max="9"
                                        placeholder="LVL"
                                        aria-label="LVL"
                                        className="dnd-lap-input"
                                        style={{ width: '58px', textAlign: 'center', padding: '3px 4px' }}
                                        value={slotLvlInput}
                                        onChange={(e) => setSlotLvlInput(e.target.value)}
                                    />

                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="DB"
                                        aria-label="DB"
                                        className="dnd-lap-input"
                                        style={{ width: '58px', textAlign: 'center', padding: '3px 4px' }}
                                        value={slotCountInput}
                                        onChange={(e) => setSlotCountInput(e.target.value)}
                                    />

                                    <button
                                        type="button"
                                        style={{
                                            padding: '3px 8px',
                                            fontSize: '0.8rem',
                                            lineHeight: 1.2,
                                        }}
                                        onClick={handleAddSpellSlot}
                                    >
                                        add
                                    </button>
                                </div>

                                {spellSlots.length > 0 && (
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '8px',
                                        }}
                                    >
                                        {spellSlots.map((slot) => (
                                            <div
                                                key={slot.level}
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '4px',
                                                    paddingBottom: '6px',
                                                    borderBottom: '1px dashed #555',
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                    }}
                                                >
                        <span className="dnd-felirat">
                            {slot.level}. SZINT ({slot.used}/{slot.max})
                        </span>
                                                    <button
                                                        type="button"
                                                        style={{
                                                            padding: '1px 6px',
                                                            fontSize: '0.72rem',
                                                            lineHeight: 1.2,
                                                        }}
                                                        onClick={() => handleRemoveSpellSlotLevel(slot.level)}
                                                    >
                                                        X
                                                    </button>
                                                </div>

                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        flexWrap: 'wrap',
                                                        gap: '6px',
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    {Array.from({ length: slot.max }, (_, index) => {
                                                        const isChecked = index < slot.used
                                                        return (
                                                            <input
                                                                key={index}
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                aria-label={`${slot.level}. szintű spell slot ${index + 1}`}
                                                                onChange={() =>
                                                                    handleToggleSpellSlotCheckbox(
                                                                        slot.level,
                                                                        index,
                                                                        isChecked
                                                                    )
                                                                }
                                                            />
                                                        )
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="dnd-mentes-sor">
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
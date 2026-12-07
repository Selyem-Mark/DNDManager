import { useEffect, useMemo, useState } from 'react'
import { createCharacter, getCharacters, getCurrentUser } from '../api.js'
import './CurrentCharacterPage.css'

const MAX_STAT_VALUE = 20

function unpackList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.content)) return data.content
    return []
}

function mergeUniqueById(primaryList, secondaryList) {
    const merged = []
    const seenIds = new Set()

    for (const item of [...(primaryList || []), ...(secondaryList || [])]) {
        const id = item?.id
        if (id != null) {
            const key = String(id)
            if (seenIds.has(key)) continue
            seenIds.add(key)
        }
        merged.push(item)
    }

    return merged
}

function parseOptionalInt(val, fallback = null) {
    if (val === '' || val == null) return fallback
    const num = Number(val)
    return Number.isNaN(num) ? fallback : Math.trunc(num)
}

function clampStatScore(val, max = MAX_STAT_VALUE) {
    if (val === '' || val == null) return ''
    const num = Number(val)
    if (Number.isNaN(num)) return ''
    return Math.min(max, Math.max(1, Math.trunc(num)))
}

function clampHpValue(val, maxHp) {
    if (val === '' || val == null) return ''
    const num = Number(val)
    if (Number.isNaN(num)) return ''
    const cap = Math.max(0, Number(maxHp) || 0)
    return Math.min(cap, Math.max(0, Math.trunc(num)))
}

function getCharacterId(character) {
    return character?.id ?? character?.characterId ?? null
}

function getClassName(cc) {
    return (
        cc?.classname ??
        cc?.className ??
        cc?.name ??
        cc?.characterClassName ??
        cc?.type ??
        'Class'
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

function calcAbilityModifier(score) {
    const num = parseOptionalInt(score, null)
    if (num == null) return 0
    return Math.floor((num - 10) / 2)
}

function formatMod(mod) {
    const num = Number(mod) || 0
    return num >= 0 ? `+${num}` : `${num}`
}

function calcProficiencyBonus(level) {
    const lvl = Math.max(1, Number(level) || 1)
    return Math.floor((lvl - 1) / 4) + 2
}

function formatBonusValue(val) {
    const num = Number(val) || 0
    return num >= 0 ? `+${num}` : `${num}`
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

    const [availableFeats, setAvailableFeats] = useState([])
    const [selectedFeatIds, setSelectedFeatIds] = useState([])
    const [featPickerId, setFeatPickerId] = useState('')

    const [availableSpells, setAvailableSpells] = useState([])
    const [selectedSpellIds, setSelectedSpellIds] = useState([])
    const [spellPickerId, setSpellPickerId] = useState('')
    const [openedSpell, setOpenedSpell] = useState(null)

    const [name, setName] = useState('')
    const [race, setRace] = useState('')
    const [alignment, setAlignment] = useState('')
    const [xp, setXp] = useState('')
    const [speed, setSpeed] = useState('30 ft')
    const [str, setStr] = useState('')
    const [dex, setDex] = useState('')
    const [con, setCon] = useState('')
    const [inte, setInte] = useState('')
    const [wis, setWis] = useState('')
    const [cha, setCha] = useState('')
    const [focusedStat, setFocusedStat] = useState(null)

    const [backGround, setBackGround] = useState('')
    const [desc, setDesc] = useState('')
    const [currentHp, setCurrentHp] = useState('')
    const [maxHp, setMaxHp] = useState('')
    const [tempHp, setTempHp] = useState('')
    const [ac, setAc] = useState('')

    const [proficientSaves, setProficientSaves] = useState(() => new Set())

    const [classNameInput, setClassNameInput] = useState('')
    const [classLvlInput, setClassLvlInput] = useState('')
    const [draftClasses, setDraftClasses] = useState([])

    const [slotLvlInput, setSlotLvlInput] = useState('')
    const [slotCountInput, setSlotCountInput] = useState('')
    const [spellSlots, setSpellSlots] = useState([])

    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    const isNewMode = activeCharacterId == null

    const authHeaders = useMemo(
        () => ({
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        }),
        [token]
    )

    function handleAuthOrError(err, fallbackMsg) {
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

    function resetEmptySheet() {
        setCharacter(null)
        setSavedClasses([])
        setSelectedFeatIds([])
        setSelectedSpellIds([])
        setFeatPickerId('')
        setSpellPickerId('')
        setOpenedSpell(null)
        setProficientSaves(new Set())
        setFocusedStat(null)
        setName('')
        setRace('')
        setAlignment('')
        setXp('')
        setSpeed('30 ft')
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
        setTempHp('')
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
        setAlignment(charObj?.alignment ?? '')
        setXp(charObj?.xp ?? charObj?.experience ?? '')
        setSpeed(charObj?.speed ?? '30 ft')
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
        setTempHp(charObj?.tempHp ?? '')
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

        const featList = Array.isArray(charObj?.feats) ? charObj.feats : []
        const spellList = Array.isArray(charObj?.spells) ? charObj.spells : []

        setSelectedFeatIds(
            featList
                .map((f) => (typeof f === 'number' ? f : f?.id))
                .filter((id) => id != null)
        )
        setSelectedSpellIds(
            spellList
                .map((s) => (typeof s === 'number' ? s : s?.id))
                .filter((id) => id != null)
        )
    }

    async function loadCharacterSheet(targetId) {
        setLoading(true)
        setErrorMsg('')
        try {
            const me = await getCurrentUser(token).catch(() => null)
            if (me) setCurrentUser(me)

            const [featsRes, featTemplatesRes, spellsRes, spellTemplatesRes] = await Promise.all([
                fetch('/api/feats?page=0&size=500', { headers: authHeaders }).catch(() => null),
                fetch('/api/feats/templates', { headers: authHeaders }).catch(() => null),
                fetch('/api/spells?page=0&size=500', { headers: authHeaders }).catch(() => null),
                fetch('/api/spells/templates', { headers: authHeaders }).catch(() => null),
            ])

            const ownFeats = featsRes && featsRes.ok ? unpackList(await featsRes.json()) : []
            const templateFeats =
                featTemplatesRes && featTemplatesRes.ok ? unpackList(await featTemplatesRes.json()) : []
            setAvailableFeats(mergeUniqueById(ownFeats, templateFeats))

            const ownSpells = spellsRes && spellsRes.ok ? unpackList(await spellsRes.json()) : []
            const templateSpells =
                spellTemplatesRes && spellTemplatesRes.ok
                    ? unpackList(await spellTemplatesRes.json())
                    : []
            setAvailableSpells(mergeUniqueById(ownSpells, templateSpells))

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
                classesRes && classesRes.ok ? unpackList(await classesRes.json()) : []

            if (charRes.ok) {
                const charData = await charRes.json()
                populateFromCharacter(charData, classesList, targetId)
                return
            }

            const allChars = unpackList(await getCharacters(token).catch(() => []))
            const found = allChars.find((c) => String(getCharacterId(c)) === String(targetId))
            if (found) {
                populateFromCharacter(found, classesList, targetId)
                return
            }

            const err = new Error('Error loading character')
            err.status = charRes.status
            throw err
        } catch (err) {
            handleAuthOrError(err, 'Failed to load character data.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const nextId = characterId !== undefined ? characterId : null
        setActiveCharacterId(nextId)
        setSuccessMsg('')
        setDraftClasses([])
        loadCharacterSheet(nextId)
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

    const proficiencyBonus = calcProficiencyBonus(totalClassLvl)

    const selectedFeats = useMemo(() => {
        const byId = new Map(availableFeats.map((f) => [String(f.id), f]))
        if (Array.isArray(character?.feats)) {
            for (const f of character.feats) {
                if (f?.id != null && !byId.has(String(f.id))) {
                    byId.set(String(f.id), f)
                }
            }
        }
        return selectedFeatIds
            .map((id) => byId.get(String(id)))
            .filter(Boolean)
    }, [availableFeats, character?.feats, selectedFeatIds])

    const selectedSpells = useMemo(() => {
        const byId = new Map(availableSpells.map((s) => [String(s.id), s]))
        if (Array.isArray(character?.spells)) {
            for (const s of character.spells) {
                if (s?.id != null && !byId.has(String(s.id))) {
                    byId.set(String(s.id), s)
                }
            }
        }
        return selectedSpellIds
            .map((id) => byId.get(String(id)))
            .filter(Boolean)
    }, [availableSpells, character?.spells, selectedSpellIds])

    const bonusByTarget = useMemo(() => {
        const map = new Map()
        for (const feat of selectedFeats) {
            const list = Array.isArray(feat?.bonuses) ? feat.bonuses : []
            for (const b of list) {
                const key = String(b?.target ?? '').trim().toUpperCase()
                const val = Number(b?.value)
                if (!key || Number.isNaN(val)) continue
                map.set(key, (map.get(key) ?? 0) + val)
            }
        }
        return map
    }, [selectedFeats])

    function getEffectiveStat(rawVal, targetKey) {
        const base = parseOptionalInt(rawVal, null)
        const bonus = bonusByTarget.get(targetKey) ?? 0
        if (base == null) return bonus !== 0 ? Math.min(MAX_STAT_VALUE, Math.max(1, bonus)) : ''
        return Math.min(MAX_STAT_VALUE, Math.max(1, base + bonus))
    }

    const effectiveStr = getEffectiveStat(str, 'STR')
    const effectiveDex = getEffectiveStat(dex, 'DEX')
    const effectiveCon = getEffectiveStat(con, 'CON')
    const effectiveInt = getEffectiveStat(inte, 'INT')
    const effectiveWis = getEffectiveStat(wis, 'WIS')
    const effectiveCha = getEffectiveStat(cha, 'CHA')

    const strMod = calcAbilityModifier(effectiveStr === '' ? 10 : effectiveStr)
    const dexMod = calcAbilityModifier(effectiveDex === '' ? 10 : effectiveDex)
    const conMod = calcAbilityModifier(effectiveCon === '' ? 10 : effectiveCon)
    const intMod = calcAbilityModifier(effectiveInt === '' ? 10 : effectiveInt)
    const wisMod = calcAbilityModifier(effectiveWis === '' ? 10 : effectiveWis)
    const chaMod = calcAbilityModifier(effectiveCha === '' ? 10 : effectiveCha)

    const effectiveAc =
        ac === '' || ac == null
            ? 10 + (bonusByTarget.get('AC') ?? 0)
            : (parseOptionalInt(ac, 10) ?? 10) + (bonusByTarget.get('AC') ?? 0)

    const effectiveMaxHp =
        maxHp === '' || maxHp == null
            ? 10 + (bonusByTarget.get('MAX_HP') ?? 0)
            : (parseOptionalInt(maxHp, 10) ?? 10) + (bonusByTarget.get('MAX_HP') ?? 0)

    useEffect(() => {
        if (currentHp === '' || currentHp == null) return
        const parsed = Number(currentHp)
        if (!Number.isNaN(parsed) && parsed > effectiveMaxHp) {
            setCurrentHp(effectiveMaxHp)
        }
    }, [currentHp, effectiveMaxHp])

    const initiativeBonus = dexMod + (bonusByTarget.get('INITIATIVE') ?? 0)
    const passivePerception =
        10 +
        wisMod +
        (bonusByTarget.get('PASSIVE_PERCEPTION') ?? bonusByTarget.get('PERCEPTION') ?? 0)

    const totalSlotMax = spellSlots.reduce((sum, s) => sum + s.max, 0)
    const totalSlotUsed = spellSlots.reduce((sum, s) => sum + s.used, 0)

    const savingThrows = [
        { code: 'STR', label: 'Strength', mod: strMod, extra: bonusByTarget.get('SAVE_STR') ?? 0 },
        { code: 'DEX', label: 'Dexterity', mod: dexMod, extra: bonusByTarget.get('SAVE_DEX') ?? 0 },
        { code: 'CON', label: 'Constitution', mod: conMod, extra: bonusByTarget.get('SAVE_CON') ?? 0 },
        { code: 'INT', label: 'Intelligence', mod: intMod, extra: bonusByTarget.get('SAVE_INT') ?? 0 },
        { code: 'WIS', label: 'Wisdom', mod: wisMod, extra: bonusByTarget.get('SAVE_WIS') ?? 0 },
        { code: 'CHA', label: 'Charisma', mod: chaMod, extra: bonusByTarget.get('SAVE_CHA') ?? 0 },
    ]

    function handleStatBlur(code, rawVal, setter) {
        setFocusedStat((prev) => (prev === code ? null : prev))
        if (rawVal === '' || rawVal == null) return
        setter(clampStatScore(rawVal, MAX_STAT_VALUE))
    }

    function handleCurrentHpChange(val) {
        if (val === '') {
            setCurrentHp('')
            return
        }
        const num = Number(val)
        if (Number.isNaN(num)) return
        setCurrentHp(Math.min(effectiveMaxHp, Math.max(0, Math.trunc(num))))
    }

    function handleCurrentHpBlur() {
        if (currentHp === '' || currentHp == null) return
        setCurrentHp(clampHpValue(currentHp, effectiveMaxHp))
    }

    function handleShortRest() {
        setErrorMsg('')
        setTempHp(0)
        setCurrentHp((prev) => {
            if (prev === '' || prev == null) return effectiveMaxHp
            return Math.min(effectiveMaxHp, Math.max(0, Number(prev) || 0))
        })

        const classNamesLower = [
            ...savedClasses.map((c) => String(c.name ?? '').toLowerCase()),
            ...draftClasses.map((d) => String(d.name ?? '').toLowerCase()),
        ]
        const isPureWarlock =
            classNamesLower.length > 0 &&
            classNamesLower.every((n) => n.includes('warlock'))

        if (isPureWarlock) {
            setSpellSlots((prev) => prev.map((slot) => ({ ...slot, used: 0 })))
            setSuccessMsg('Short rest taken: Temp HP cleared and Pact slots restored.')
        } else {
            setSuccessMsg('Short rest taken: Temp HP cleared.')
        }
    }

    function handleLongRest() {
        setErrorMsg('')
        setCurrentHp(effectiveMaxHp)
        setTempHp(0)
        setSpellSlots((prev) => prev.map((slot) => ({ ...slot, used: 0 })))
        setSuccessMsg('Long rest taken: HP restored to max, Temp HP cleared, and spell slots restored.')
    }

    function handleToggleSaveProficiency(code) {
        setProficientSaves((prev) => {
            const next = new Set(prev)
            if (next.has(code)) next.delete(code)
            else next.add(code)
            return next
        })
    }

    function handleAddFeat() {
        if (!featPickerId) return
        const numericId = Number(featPickerId)
        if (Number.isNaN(numericId)) return
        setSelectedFeatIds((prev) => (prev.includes(numericId) ? prev : [...prev, numericId]))
        setFeatPickerId('')
    }

    function handleRemoveFeat(idToRemove) {
        setSelectedFeatIds((prev) => prev.filter((id) => String(id) !== String(idToRemove)))
    }

    function handleAddSpell() {
        if (!spellPickerId) return
        const numericId = Number(spellPickerId)
        if (Number.isNaN(numericId)) return
        setSelectedSpellIds((prev) => (prev.includes(numericId) ? prev : [...prev, numericId]))
        setSpellPickerId('')
    }

    function handleRemoveSpell(idToRemove) {
        setSelectedSpellIds((prev) => prev.filter((id) => String(id) !== String(idToRemove)))
        if (openedSpell && String(openedSpell.id) === String(idToRemove)) {
            setOpenedSpell(null)
        }
    }

    function handleAddSpellSlot() {
        const parsedLvl = parseOptionalInt(slotLvlInput, null)
        const parsedCount = parseOptionalInt(slotCountInput, null)

        if (parsedLvl == null || parsedLvl < 1 || parsedLvl > 9) {
            setErrorMsg('Spell slot level must be between 1 and 9.')
            return
        }
        if (parsedCount == null || parsedCount < 0) {
            setErrorMsg('Spell slot count must be 0 or greater.')
            return
        }

        setErrorMsg('')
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
            setErrorMsg('Enter a class name.')
            return
        }
        const parsedLvl = Math.max(1, parseOptionalInt(classLvlInput, 1) ?? 1)
        setErrorMsg('')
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

        setErrorMsg('')
        setSuccessMsg('')
        setSaving(true)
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
                setErrorMsg('No permission to delete this class (403 Forbidden).')
                return
            }
            if (!res.ok) {
                const err = new Error('Error deleting class')
                err.status = res.status
                throw err
            }
            setSuccessMsg('Class removed.')
            await loadCharacterSheet(activeCharacterId)
        } catch (err) {
            handleAuthOrError(err, 'Failed to delete class.')
        } finally {
            setSaving(false)
        }
    }

    async function saveModifiedClasses(targetCharacterId) {
        let forbiddenOccurred = false
        for (const cc of savedClasses) {
            const trimmedName = String(cc.name ?? '').trim()
            if (!trimmedName) {
                throw new Error('Saved class name cannot be empty.')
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
                        const err = new Error('Error updating class')
                        err.status = postRes.status
                        throw err
                    }
                    continue
                }

                const err = new Error('Error updating class')
                err.status = putRes.status
                throw err
            }
        }
        return { ok: true, forbidden: forbiddenOccurred }
    }

    async function saveNewClasses(targetCharacterId, classesToSave) {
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
                const err = new Error('Error saving class')
                err.status = ccRes.status
                throw err
            }
        }
        return { ok: true, forbidden: forbiddenOccurred }
    }

    async function handleSaveCharacter(e) {
        e.preventDefault()
        setErrorMsg('')
        setSuccessMsg('')

        const trimmedName = name.trim()
        if (!trimmedName) {
            setErrorMsg('Enter a character name.')
            return
        }

        const ownerId =
            character?.userId ??
            character?.user?.id ??
            (typeof character?.user === 'number' ? character.user : currentUser?.id)

        if (ownerId == null) {
            setErrorMsg('Failed to identify the logged-in user.')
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
        const rawCurrentHp = isNewMode
            ? resolvedMaxHp
            : currentHp === '' || currentHp == null
                ? resolvedMaxHp
                : (parseOptionalInt(currentHp, resolvedMaxHp) ?? resolvedMaxHp)
        const resolvedCurrentHp = clampHpValue(rawCurrentHp, effectiveMaxHp)

        const normalizedSlots = normalizeSpellSlots(spellSlots)

        const payload = {
            name: trimmedName,
            race: race.trim() || null,
            lvl: finalLvl,
            str: str === '' ? null : clampStatScore(str, MAX_STAT_VALUE),
            dex: dex === '' ? null : clampStatScore(dex, MAX_STAT_VALUE),
            con: con === '' ? null : clampStatScore(con, MAX_STAT_VALUE),
            inte: inte === '' ? null : clampStatScore(inte, MAX_STAT_VALUE),
            wis: wis === '' ? null : clampStatScore(wis, MAX_STAT_VALUE),
            cha: cha === '' ? null : clampStatScore(cha, MAX_STAT_VALUE),
            backGround: backGround.trim() || null,
            desc: desc.trim() || null,
            currentHp: resolvedCurrentHp,
            maxHp: resolvedMaxHp,
            ac: parseOptionalInt(ac, 10),
            user: Number(ownerId),
            spellSlots: normalizedSlots,
            feats: selectedFeatIds.map(Number),
            spells: selectedSpellIds.map(Number),
        }

        setSaving(true)
        try {
            if (isNewMode) {
                const createdChar = await createCharacter(token, payload)
                const output = createdChar?.character ?? createdChar
                const createdId = getCharacterId(output)

                let classForbidden = false
                if (createdId != null && classesToPersist.length > 0) {
                    const resObj = await saveNewClasses(createdId, classesToPersist)
                    if (!resObj.ok) return
                    classForbidden = resObj.forbidden
                }

                setDraftClasses([])
                setClassNameInput('')
                setClassLvlInput('')
                if (createdId != null) {
                    setActiveCharacterId(createdId)
                    onCharacterCreated?.(createdId, output)
                    setSuccessMsg(
                        classForbidden
                            ? 'Character created, but no permission to save classes (403).'
                            : 'Character created.'
                    )
                    await loadCharacterSheet(createdId)
                } else {
                    setSuccessMsg('Character created.')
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
                    const err = new Error('Error saving character')
                    err.status = res.status
                    throw err
                }

                const updObj = await saveModifiedClasses(activeCharacterId)
                if (!updObj.ok) return

                let newObj = { ok: true, forbidden: false }
                if (classesToPersist.length > 0) {
                    newObj = await saveNewClasses(activeCharacterId, classesToPersist)
                    if (!newObj.ok) return
                }

                const anyForbidden = updObj.forbidden || newObj.forbidden
                setDraftClasses([])
                setClassNameInput('')
                setClassLvlInput('')
                setSuccessMsg(
                    anyForbidden
                        ? 'Character sheet saved, but no permission for at least one class change (403).'
                        : 'Character sheet, classes, feats, spells, and spell slots saved.'
                )
                await loadCharacterSheet(activeCharacterId)
            }
        } catch (err) {
            handleAuthOrError(err, 'Failed to save character.')
        } finally {
            setSaving(false)
        }
    }

    const abilities = [
        { code: 'STR', label: 'STRENGTH', effectiveValue: effectiveStr, rawValue: str, setter: setStr, mod: strMod },
        { code: 'DEX', label: 'DEXTERITY', effectiveValue: effectiveDex, rawValue: dex, setter: setDex, mod: dexMod },
        { code: 'CON', label: 'CONSTITUTION', effectiveValue: effectiveCon, rawValue: con, setter: setCon, mod: conMod },
        { code: 'INT', label: 'INTELLIGENCE', effectiveValue: effectiveInt, rawValue: inte, setter: setInte, mod: intMod },
        { code: 'WIS', label: 'WISDOM', effectiveValue: effectiveWis, rawValue: wis, setter: setWis, mod: wisMod },
        { code: 'CHA', label: 'CHARISMA', effectiveValue: effectiveCha, rawValue: cha, setter: setCha, mod: chaMod },
    ]

    const allClassNamesText = [
        ...savedClasses.map((c) => `${c.name} ${c.lvl}`),
        ...draftClasses.map((d) => `${d.name} ${d.lvl}`),
    ].join(', ')

    return (
        <div className="dnd-lap-oldal">
            <div className="dnd-lap-fejlec-sav">
                <div>
                    <h1>
                        {isNewMode
                            ? 'New Character'
                            : character?.name
                                ? `${character.name} – Character Sheet`
                                : 'Character Sheet'}
                    </h1>
                    {currentUser && (
                        <span>
                            Player: <strong>{currentUser.username}</strong> (ID: {currentUser.id})
                        </span>
                    )}
                </div>
                <div className="dnd-lap-gombok">
                    <button type="button" onClick={handleShortRest} disabled={loading || saving}>
                        Short Rest
                    </button>
                    <button type="button" onClick={handleLongRest} disabled={loading || saving}>
                        Long Rest
                    </button>
                    {onVissza && (
                        <button type="button" onClick={onVissza}>
                            Back to Characters
                        </button>
                    )}
                    <button type="button" onClick={onKilepes}>
                        Logout
                    </button>
                </div>
            </div>

            {errorMsg && <p className="dnd-hiba">{errorMsg}</p>}
            {successMsg && <p className="dnd-keretes-blokk dnd-siker-sav">{successMsg}</p>}

            {loading ? (
                <p className="dnd-keretes-blokk">Loading character...</p>
            ) : !isNewMode && !character ? (
                <p className="dnd-keretes-blokk">Character not found.</p>
            ) : (
                <form className="dnd-karakterlap" onSubmit={handleSaveCharacter}>
                    {/* Top Character Header */}
                    <div className="dnd-lap-top">
                        <div className="dnd-nev-doboz">
                            <input
                                className="dnd-lap-input dnd-karakter-nev-input"
                                placeholder="Character Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <span className="dnd-felirat">CHARACTER NAME</span>
                        </div>

                        <div className="dnd-meta-racs">
                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">CLASS & LEVEL</span>
                                <span className="dnd-meta-szamitott">
                                    {allClassNamesText
                                        ? `${allClassNamesText} (Total: ${totalClassLvl})`
                                        : `LVL ${totalClassLvl}`}
                                </span>
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">BACKGROUND</span>
                                <input
                                    className="dnd-lap-input"
                                    placeholder="Background"
                                    value={backGround}
                                    onChange={(e) => setBackGround(e.target.value)}
                                />
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">PLAYER NAME</span>
                                <span className="dnd-meta-szamitott">
                                    {currentUser?.username ?? '—'}
                                </span>
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">RACE</span>
                                <input
                                    className="dnd-lap-input"
                                    placeholder="Race"
                                    value={race}
                                    onChange={(e) => setRace(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">ALIGNMENT</span>
                                <input
                                    className="dnd-lap-input"
                                    placeholder="Alignment"
                                    value={alignment}
                                    onChange={(e) => setAlignment(e.target.value)}
                                />
                            </div>

                            <div className="dnd-meta-mezo">
                                <span className="dnd-felirat">EXPERIENCE POINTS</span>
                                <input
                                    type="number"
                                    className="dnd-lap-input"
                                    placeholder="0"
                                    value={xp}
                                    onChange={(e) => setXp(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 3-Column Character Sheet */}
                    <div className="dnd-fo-racs">
                        {/* Left Column: Abilities + Proficiency Bonus + Passive Perception */}
                        <div className="dnd-tulajdonsag-oszlop">
                            <div className="dnd-kocka dnd-kocka-szamitott">
                                <span className="dnd-felirat">PROFICIENCY BONUS</span>
                                <strong className="dnd-mod-karika">+{proficiencyBonus}</strong>
                            </div>

                            {abilities.map((ab) => {
                                const isFocused = focusedStat === ab.code
                                const displayValue = isFocused
                                    ? ab.rawValue
                                    : ab.rawValue === ''
                                        ? ab.effectiveValue
                                        : ab.effectiveValue

                                return (
                                    <div className="dnd-kocka" key={ab.label}>
                                        <span className="dnd-felirat">{ab.label}</span>
                                        <span className="dnd-mod-karika">{formatMod(ab.mod)}</span>
                                        <input
                                            type="number"
                                            min={1}
                                            max={MAX_STAT_VALUE}
                                            placeholder="10"
                                            className="dnd-lap-input dnd-kocka-input"
                                            value={displayValue}
                                            onFocus={() => setFocusedStat(ab.code)}
                                            onChange={(e) => ab.setter(e.target.value)}
                                            onBlur={() => handleStatBlur(ab.code, ab.rawValue, ab.setter)}
                                        />
                                    </div>
                                )
                            })}

                            <div className="dnd-kocka dnd-kocka-szamitott">
                                <span className="dnd-felirat">PASSIVE PERCEPTION</span>
                                <strong className="dnd-mod-karika">{passivePerception}</strong>
                            </div>
                        </div>

                        {/* Middle Column: AC / Initiative / Speed + HP + Saving Throws + Classes + Spells & Slots */}
                        <div className="dnd-kozep-oszlop">
                            <div className="dnd-harci-sor-harom">
                                <div className="dnd-kocka dnd-kocka-kicsi">
                                    <span className="dnd-felirat">ARMOR CLASS</span>
                                    <input
                                        type="number"
                                        placeholder="10"
                                        className="dnd-lap-input dnd-kocka-input"
                                        value={ac === '' ? '' : effectiveAc}
                                        onChange={(e) => setAc(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="dnd-kocka dnd-kocka-kicsi dnd-kocka-szamitott">
                                    <span className="dnd-felirat">INITIATIVE</span>
                                    <strong className="dnd-kocka-szam">
                                        {formatMod(initiativeBonus)}
                                    </strong>
                                </div>

                                <div className="dnd-kocka dnd-kocka-kicsi">
                                    <span className="dnd-felirat">SPEED</span>
                                    <input
                                        type="text"
                                        placeholder="30 ft"
                                        className="dnd-lap-input dnd-kocka-input dnd-sebesseg-input"
                                        value={speed}
                                        onChange={(e) => setSpeed(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="dnd-keretes-blokk dnd-hp-blokk">
                                <div className="dnd-hp-sor">
                                    <span className="dnd-felirat">HIT POINT MAXIMUM</span>
                                    <input
                                        type="number"
                                        placeholder="10"
                                        className="dnd-lap-input dnd-hp-mini-input"
                                        value={maxHp === '' ? '' : effectiveMaxHp}
                                        onChange={(e) => setMaxHp(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="dnd-hp-fo">
                                    <span className="dnd-felirat">CURRENT HIT POINTS</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={effectiveMaxHp}
                                        placeholder={String(effectiveMaxHp || 10)}
                                        className="dnd-lap-input dnd-hp-nagy-input"
                                        value={currentHp}
                                        onChange={(e) => handleCurrentHpChange(e.target.value)}
                                        onBlur={handleCurrentHpBlur}
                                    />
                                </div>

                                <div className="dnd-hp-sor dnd-hp-temp-sor">
                                    <span className="dnd-felirat">TEMPORARY HIT POINTS</span>
                                    <input
                                        type="number"
                                        min={0}
                                        placeholder="0"
                                        className="dnd-lap-input dnd-hp-mini-input"
                                        value={tempHp}
                                        onChange={(e) => setTempHp(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Dedicated Saving Throws Box */}
                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">SAVING THROWS</h2>
                                <ul className="dnd-elem-lista">
                                    {savingThrows.map((st) => {
                                        const isProf = proficientSaves.has(st.code)
                                        const totalSave =
                                            st.mod + (isProf ? proficiencyBonus : 0) + st.extra
                                        return (
                                            <li key={st.code} className="dnd-elem-sor">
                                                <label
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '8px',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isProf}
                                                        onChange={() => handleToggleSaveProficiency(st.code)}
                                                    />
                                                    <strong>{formatMod(totalSave)}</strong>
                                                    <span>{st.label}</span>
                                                </label>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </div>

                            {/* Classes Block */}
                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">CLASSES & LEVELS</h2>
                                <div className="dnd-kaszt-sor">
                                    <input
                                        type="text"
                                        placeholder="Class name"
                                        className="dnd-lap-input"
                                        value={classNameInput}
                                        onChange={(e) => setClassNameInput(e.target.value)}
                                    />
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="LVL"
                                        className="dnd-lap-input dnd-kaszt-lvl-input"
                                        value={classLvlInput}
                                        onChange={(e) => setClassLvlInput(e.target.value)}
                                    />
                                    <button type="button" className="dnd-mini-btn" onClick={handleAddDraftClass}>
                                        Add
                                    </button>
                                </div>

                                <div className="dnd-osszeg-sor">
                                    <span className="dnd-felirat">TOTAL LEVEL: {totalClassLvl}</span>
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
                                                    className="dnd-lap-input dnd-kaszt-lvl-input"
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
                                                    className="dnd-mini-btn"
                                                    onClick={() => handleDeleteSavedClass(cc)}
                                                    disabled={saving}
                                                >
                                                    Delete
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
                                                    className="dnd-lap-input dnd-kaszt-lvl-input"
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
                                                    className="dnd-mini-btn"
                                                    onClick={() => handleRemoveDraftClass(dc.tempId)}
                                                >
                                                    X
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Spells & Spell Slots */}
                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">SPELLS & SPELL SLOTS</h2>

                                <div className="dnd-slot-form">
                                    <input
                                        type="number"
                                        min="1"
                                        max="9"
                                        placeholder="LVL"
                                        aria-label="LVL"
                                        className="dnd-lap-input dnd-slot-input"
                                        value={slotLvlInput}
                                        onChange={(e) => setSlotLvlInput(e.target.value)}
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="CNT"
                                        aria-label="CNT"
                                        className="dnd-lap-input dnd-slot-input"
                                        value={slotCountInput}
                                        onChange={(e) => setSlotCountInput(e.target.value)}
                                    />
                                    <button type="button" className="dnd-mini-btn" onClick={handleAddSpellSlot}>
                                        Add
                                    </button>
                                    <span className="dnd-slot-osszesito">
                                        Used: {totalSlotUsed}/{totalSlotMax}
                                    </span>
                                </div>

                                {spellSlots.length > 0 && (
                                    <div className="dnd-slot-lista">
                                        {spellSlots.map((slot) => (
                                            <div key={slot.level} className="dnd-slot-sor">
                                                <div className="dnd-slot-sor-fej">
                                                    <span className="dnd-felirat">
                                                        LEVEL {slot.level} ({slot.used}/{slot.max})
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="dnd-mini-btn"
                                                        onClick={() => handleRemoveSpellSlotLevel(slot.level)}
                                                    >
                                                        X
                                                    </button>
                                                </div>
                                                <div className="dnd-slot-pipak">
                                                    {Array.from({ length: slot.max }, (_, index) => {
                                                        const isChecked = index < slot.used
                                                        return (
                                                            <input
                                                                key={index}
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                aria-label={`Level ${slot.level} spell slot ${index + 1}`}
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

                                <div className="dnd-al-szekcio">
                                    <span className="dnd-felirat">SPELLS</span>
                                    <div className="dnd-picker-sor">
                                        <select
                                            className="dnd-lap-select"
                                            value={spellPickerId}
                                            onChange={(e) => setSpellPickerId(e.target.value)}
                                        >
                                            <option value="">-- Add spell --</option>
                                            {availableSpells.map((sp) => (
                                                <option key={sp.id} value={String(sp.id)}>
                                                    {sp.name} ({sp.spellLevel === 0 ? 'Cantrip' : `LVL ${sp.spellLevel}`})
                                                </option>
                                            ))}
                                        </select>
                                        <button type="button" className="dnd-mini-btn" onClick={handleAddSpell}>
                                            Add
                                        </button>
                                    </div>

                                    {selectedSpells.length === 0 ? (
                                        <p className="dnd-ures-szoveg">No spells assigned.</p>
                                    ) : (
                                        <ul className="dnd-elem-lista">
                                            {selectedSpells.map((sp) => (
                                                <li key={sp.id} className="dnd-elem-sor">
                                                    <button
                                                        type="button"
                                                        className="dnd-link-gomb"
                                                        onClick={() => setOpenedSpell(sp)}
                                                    >
                                                        {sp.name}{' '}
                                                        <span>
                                                            ({sp.spellLevel === 0 ? 'Cantrip' : `LVL ${sp.spellLevel}`})
                                                        </span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="dnd-mini-btn"
                                                        onClick={() => handleRemoveSpell(sp.id)}
                                                    >
                                                        X
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Feats & Description */}
                        <div className="dnd-jobb-oszlop">
                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">FEATS & BONUSES</h2>

                                <div className="dnd-picker-sor">
                                    <select
                                        className="dnd-lap-select"
                                        value={featPickerId}
                                        onChange={(e) => setFeatPickerId(e.target.value)}
                                    >
                                        <option value="">-- Add feat --</option>
                                        {availableFeats.map((ft) => (
                                            <option key={ft.id} value={String(ft.id)}>
                                                {ft.name}
                                                {ft.minLevel != null ? ` (Min. LVL ${ft.minLevel})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <button type="button" className="dnd-mini-btn" onClick={handleAddFeat}>
                                        Add
                                    </button>
                                </div>

                                {selectedFeats.length === 0 ? (
                                    <p className="dnd-ures-szoveg">No feats selected.</p>
                                ) : (
                                    <ul className="dnd-feat-lista">
                                        {selectedFeats.map((ft) => {
                                            const bonuses = Array.isArray(ft?.bonuses) ? ft.bonuses : []
                                            return (
                                                <li key={ft.id} className="dnd-feat-kartya">
                                                    <div className="dnd-feat-fej">
                                                        <strong>{ft.name}</strong>
                                                        <button
                                                            type="button"
                                                            className="dnd-mini-btn"
                                                            onClick={() => handleRemoveFeat(ft.id)}
                                                        >
                                                            X
                                                        </button>
                                                    </div>
                                                    {ft.description && (
                                                        <p className="dnd-feat-leiras">{ft.description}</p>
                                                    )}
                                                    {bonuses.length > 0 && (
                                                        <div className="dnd-bonus-chipek">
                                                            {bonuses.map((b, idx) => (
                                                                <span key={idx} className="dnd-bonus-chip">
                                                                    {String(b.target || '').toUpperCase()}: {formatBonusValue(b.value)}
                                                                    {b.note ? ` (${b.note})` : ''}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </li>
                                            )
                                        })}
                                    </ul>
                                )}
                            </div>

                            <div className="dnd-keretes-blokk">
                                <h2 className="dnd-blokk-cim">CHARACTER DESCRIPTION</h2>
                                <textarea
                                    className="dnd-lap-textarea"
                                    placeholder="Personality traits, backstory, and notes..."
                                    value={desc}
                                    onChange={(e) => setDesc(e.target.value)}
                                />
                                <span className="dnd-lap-lab">FEATURES & NOTES</span>
                            </div>
                        </div>
                    </div>

                    {openedSpell && (
                        <div className="dnd-keretes-blokk dnd-spell-reszletek">
                            <div className="dnd-spell-reszletek-fej">
                                <div>
                                    <h2 className="dnd-blokk-cim" style={{ textAlign: 'left', border: 'none', margin: 0 }}>
                                        {openedSpell.name}
                                    </h2>
                                    <span className="dnd-felirat">
                                        {openedSpell.spellLevel === 0
                                            ? 'Cantrip (0)'
                                            : `Level ${openedSpell.spellLevel} spell`}
                                        {openedSpell.school ? ` • ${openedSpell.school}` : ''}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="dnd-mini-btn"
                                    onClick={() => setOpenedSpell(null)}
                                >
                                    Close
                                </button>
                            </div>

                            <div className="dnd-spell-meta-sor">
                                {openedSpell.castingTime && (
                                    <span><strong>Casting Time:</strong> {openedSpell.castingTime}</span>
                                )}
                                {openedSpell.range && (
                                    <span><strong>Range:</strong> {openedSpell.range}</span>
                                )}
                                {openedSpell.duration && (
                                    <span><strong>Duration:</strong> {openedSpell.duration}</span>
                                )}
                                {openedSpell.classes && (
                                    <span><strong>Classes:</strong> {openedSpell.classes}</span>
                                )}
                            </div>

                            <p className="dnd-spell-leiras-szoveg">
                                {openedSpell.description || 'No description available.'}
                            </p>
                        </div>
                    )}

                    <div className="dnd-mentes-sor">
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
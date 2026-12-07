import { useEffect, useState } from 'react'
import './LocationPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

function formatSpellLevel(lvl) {
    if (lvl === 0 || lvl === '0') return 'Cantrip (0)'
    return `LVL ${lvl}`
}

export default function SpellsPage({
                                       token,
                                       onNavigalas,
                                       onSelectSpell,
                                       onModositas,
                                       onNewSpell,
                                       onUjSpell,
                                       onVissza,
                                       onKilepes,
                                   }) {
    const [spells, setSpells] = useState([])
    const [search, setSearch] = useState('')
    const [levelFilter, setLevelFilter] = useState('')
    const [megnyitottSpell, setMegnyitottSpell] = useState(null)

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

    async function betoltSpelleket(nameQuery = search, lvlQuery = levelFilter) {
        setTolt(true)
        setHiba('')
        try {
            const params = new URLSearchParams({ page: '0', size: '500' })
            if (nameQuery.trim()) {
                params.set('name', nameQuery.trim())
            }
            if (lvlQuery !== '') {
                params.set('spellLevel', String(lvlQuery))
            }

            const res = await fetch(`/api/spells?${params.toString()}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error loading spells')
                err.status = res.status
                throw err
            }

            const data = await res.json()
            const sajatVagyNemSablon = kicsomagolLista(data).filter((spell) => !spell?.isTemplate)
            setSpells(sajatVagyNemSablon)
        } catch (err) {
            kezeliHibat(err, 'Failed to load spells.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        betoltSpelleket('', '')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    function handleNewClick() {
        if (typeof onNewSpell === 'function') {
            onNewSpell()
            return
        }
        if (typeof onUjSpell === 'function') {
            onUjSpell()
            return
        }
        onNavigalas?.('current-spell', { spellId: null, spell: null })
    }

    function handleEditClick(spell) {
        if (typeof onModositas === 'function') {
            onModositas(spell)
            return
        }
        if (typeof onSelectSpell === 'function') {
            onSelectSpell(spell?.id ?? null, spell)
            return
        }
        onNavigalas?.('current-spell', { spellId: spell?.id ?? null, spell })
    }

    async function handleDelete(spell) {
        const id = spell?.id
        if (id == null) return

        const nev = spell?.name || `Spell #${id}`
        if (!window.confirm(`Are you sure you want to delete "${nev}"?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/spells/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error deleting spell')
                err.status = res.status
                throw err
            }

            if (megnyitottSpell?.id === id) {
                setMegnyitottSpell(null)
            }
            setSpells((elozo) => elozo.filter((item) => item?.id !== id))
            setSiker(`"${nev}" deleted.`)
        } catch (err) {
            kezeliHibat(err, 'Failed to delete spell.')
        } finally {
            setTorlesFolyamatbanId(null)
        }
    }

    function handleBackClick() {
        if (typeof onVissza === 'function') {
            onVissza()
            return
        }
        onNavigalas?.('home')
    }

    return (
        <div className="dnd-loc-oldal">
            <div className="dnd-loc-fejlec">
                <div>
                    <h1>Spells</h1>
                    <span className="dnd-loc-alcim">Spellbook and descriptions</span>
                </div>

                <div className="dnd-loc-gombok">
                    <button type="button" onClick={handleNewClick}>
                        New Spell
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
                            betoltSpelleket(val, levelFilter)
                        }}
                    />
                    <select
                        value={levelFilter}
                        onChange={(e) => {
                            const val = e.target.value
                            setLevelFilter(val)
                            betoltSpelleket(search, val)
                        }}
                    >
                        <option value="">All Levels</option>
                        <option value="0">Cantrip (0)</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                            <option key={lvl} value={String(lvl)}>
                                LVL {lvl}
                            </option>
                        ))}
                    </select>
                </div>

                {tolt ? (
                    <p>Loading spells...</p>
                ) : spells.length === 0 ? (
                    <p>No spells to display yet.</p>
                ) : (
                    <div className="dnd-loc-racs">
                        {spells.map((spell, idx) => {
                            const id = spell?.id
                            const torlesFolyamatban = id != null && torlesFolyamatbanId === id

                            return (
                                <div key={id ?? idx} className="dnd-loc-kartya">
                                    <div>
                                        <h2 className="dnd-loc-kartya-cim">{spell?.name || `Spell #${id}`}</h2>
                                        <span className="dnd-loc-kartya-meta">
                                            {id != null ? `ID: #${id}` : ''}
                                            {spell?.spellLevel != null ? ` • ${formatSpellLevel(spell.spellLevel)}` : ''}
                                            {spell?.school ? ` • ${spell.school}` : ''}
                                        </span>
                                    </div>

                                    {spell?.description ? (
                                        <p className="dnd-loc-kartya-leiras">{spell.description}</p>
                                    ) : (
                                        <p className="dnd-loc-kartya-leiras dnd-loc-kartya-ures">
                                            No description provided.
                                        </p>
                                    )}

                                    <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                        <button
                                            type="button"
                                            onClick={() => setMegnyitottSpell(spell)}
                                        >
                                            Open
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleEditClick(spell)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleDelete(spell)}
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

            {megnyitottSpell && (
                <div
                    className="dnd-loc-lap"
                    style={{ marginTop: '1rem' }}
                >
                    <div className="dnd-loc-fejlec">
                        <div>
                            <h2>{megnyitottSpell.name}</h2>
                            <span className="dnd-loc-alcim">
                                {formatSpellLevel(megnyitottSpell.spellLevel)}
                                {megnyitottSpell.school ? ` • ${megnyitottSpell.school}` : ''}
                            </span>
                        </div>
                        <button type="button" onClick={() => setMegnyitottSpell(null)}>
                            Close
                        </button>
                    </div>
                    {megnyitottSpell.castingTime && (
                        <p><strong>Casting Time:</strong> {megnyitottSpell.castingTime}</p>
                    )}
                    {megnyitottSpell.range && (
                        <p><strong>Range:</strong> {megnyitottSpell.range}</p>
                    )}
                    {megnyitottSpell.duration && (
                        <p><strong>Duration:</strong> {megnyitottSpell.duration}</p>
                    )}
                    {megnyitottSpell.classes && (
                        <p><strong>Classes:</strong> {megnyitottSpell.classes}</p>
                    )}
                    <p style={{ whiteSpace: 'pre-wrap' }}>
                        {megnyitottSpell.description || 'No description provided.'}
                    </p>
                </div>
            )}
        </div>
    )
}
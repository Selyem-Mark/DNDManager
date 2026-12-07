import { useEffect, useState } from 'react'
import './LocationPage.css'

function kicsomagolLista(adat) {
    if (Array.isArray(adat)) return adat
    if (Array.isArray(adat?.content)) return adat.content
    return []
}

export default function MonsterPage({
                                        token,
                                        onNavigalas,
                                        onSelectMonster,
                                        onModositas,
                                        onNewMonster,
                                        onUjMonster,
                                        onVissza,
                                        onKilepes,
                                    }) {
    const [monsters, setMonsters] = useState([])
    const [search, setSearch] = useState('')
    const [typeFilter, setTypeFilter] = useState('')
    const [megnyitottMonster, setMegnyitottMonster] = useState(null)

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

    async function betoltSzornyeket(nameQuery = search, typeQuery = typeFilter) {
        setTolt(true)
        setHiba('')
        try {
            const params = new URLSearchParams({ page: '0', size: '500' })
            if (nameQuery.trim()) {
                params.set('name', nameQuery.trim())
            }
            if (typeQuery.trim()) {
                params.set('type', typeQuery.trim())
            }

            const res = await fetch(`/api/monsters?${params.toString()}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error loading monsters')
                err.status = res.status
                throw err
            }

            const data = await res.json()
            const sajatVagyNemSablon = kicsomagolLista(data).filter((monster) => !monster?.isTemplate)
            setMonsters(sajatVagyNemSablon)
        } catch (err) {
            kezeliHibat(err, 'Failed to load monsters.')
        } finally {
            setTolt(false)
        }
    }

    useEffect(() => {
        betoltSzornyeket('', '')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    function handleNewClick() {
        if (typeof onNewMonster === 'function') {
            onNewMonster()
            return
        }
        if (typeof onUjMonster === 'function') {
            onUjMonster()
            return
        }
        onNavigalas?.('current-monster', { monsterId: null, monster: null })
    }

    function handleEditClick(monster) {
        if (typeof onModositas === 'function') {
            onModositas(monster)
            return
        }
        if (typeof onSelectMonster === 'function') {
            onSelectMonster(monster?.id ?? null, monster)
            return
        }
        onNavigalas?.('current-monster', { monsterId: monster?.id ?? null, monster })
    }

    async function handleDelete(monster) {
        const id = monster?.id
        if (id == null) return

        const nev = monster?.name || `Monster #${id}`
        if (!window.confirm(`Are you sure you want to delete "${nev}"?`)) {
            return
        }

        setHiba('')
        setSiker('')
        setTorlesFolyamatbanId(id)

        try {
            const res = await fetch(`/api/monsters/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error deleting monster')
                err.status = res.status
                throw err
            }

            if (megnyitottMonster?.id === id) {
                setMegnyitottMonster(null)
            }
            setMonsters((elozo) => elozo.filter((item) => item?.id !== id))
            setSiker(`"${nev}" deleted.`)
        } catch (err) {
            kezeliHibat(err, 'Failed to delete monster.')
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
                    <h1>Monsters</h1>
                    <span className="dnd-loc-alcim">Monster bestiary and stats</span>
                </div>

                <div className="dnd-loc-gombok">
                    <button type="button" onClick={handleNewClick}>
                        New Monster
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
                            betoltSzornyeket(val, typeFilter)
                        }}
                    />
                    <input
                        type="text"
                        placeholder="Filter by type..."
                        value={typeFilter}
                        onChange={(e) => {
                            const val = e.target.value
                            setTypeFilter(val)
                            betoltSzornyeket(search, val)
                        }}
                    />
                </div>

                {tolt ? (
                    <p>Loading monsters...</p>
                ) : monsters.length === 0 ? (
                    <p>No monsters to display yet.</p>
                ) : (
                    <div className="dnd-loc-racs">
                        {monsters.map((monster, idx) => {
                            const id = monster?.id
                            const torlesFolyamatban = id != null && torlesFolyamatbanId === id
                            const displayMaxHp = monster?.maxHp ?? monster?.hp

                            return (
                                <div key={id ?? idx} className="dnd-loc-kartya">
                                    <div>
                                        <h2 className="dnd-loc-kartya-cim">
                                            {monster?.name || `Monster #${id}`}
                                        </h2>
                                        <span className="dnd-loc-kartya-meta">
                                            {id != null ? `ID: #${id}` : ''}
                                            {monster?.type ? ` • ${monster.type}` : ''}
                                            {displayMaxHp != null ? ` • HP: ${displayMaxHp}` : ''}
                                            {monster?.ac != null ? ` • AC: ${monster.ac}` : ''}
                                            {monster?.dl != null ? ` • DL: ${monster.dl}` : ''}
                                        </span>
                                    </div>

                                    {monster?.desc ? (
                                        <p className="dnd-loc-kartya-leiras">{monster.desc}</p>
                                    ) : (
                                        <p className="dnd-loc-kartya-leiras dnd-loc-kartya-ures">
                                            No description provided.
                                        </p>
                                    )}

                                    <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                        <button
                                            type="button"
                                            onClick={() => setMegnyitottMonster(monster)}
                                        >
                                            Open
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleEditClick(monster)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={id == null || torlesFolyamatban}
                                            onClick={() => handleDelete(monster)}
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

            {megnyitottMonster && (
                <div className="dnd-loc-lap" style={{ marginTop: '1rem' }}>
                    <div className="dnd-loc-fejlec">
                        <div>
                            <h2>{megnyitottMonster.name}</h2>
                            <span className="dnd-loc-alcim">
                                {megnyitottMonster.type || 'Unknown Type'}
                                {megnyitottMonster.dl != null ? ` • DL ${megnyitottMonster.dl}` : ''}
                            </span>
                        </div>
                        <button type="button" onClick={() => setMegnyitottMonster(null)}>
                            Close
                        </button>
                    </div>
                    {(megnyitottMonster.maxHp ?? megnyitottMonster.hp) != null && (
                        <p>
                            <strong>Max HP:</strong>{' '}
                            {megnyitottMonster.maxHp ?? megnyitottMonster.hp}
                        </p>
                    )}
                    {megnyitottMonster.ac != null && (
                        <p>
                            <strong>AC:</strong> {megnyitottMonster.ac}
                        </p>
                    )}
                    {megnyitottMonster.dmNote && (
                        <p>
                            <strong>DM Note:</strong> {megnyitottMonster.dmNote}
                        </p>
                    )}
                    <p style={{ whiteSpace: 'pre-wrap' }}>
                        {megnyitottMonster.desc || 'No description provided.'}
                    </p>
                </div>
            )}
        </div>
    )
}
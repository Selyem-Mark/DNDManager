import { useEffect, useState } from 'react'

export default function NavDrawer({
                                      currentView,
                                      currentUser,
                                      campId,
                                      camp,
                                      onNavigalas,
                                      onKilepes,
                                  }) {
    const [nyitva, setNyitva] = useState(false)

    useEffect(() => {
        setNyitva(false)
    }, [currentView, campId])

    function ugras(celOldal, extra = {}) {
        setNyitva(false)
        onNavigalas?.(celOldal, extra)
    }

    const isDm =
        currentUser != null &&
        camp != null &&
        String(currentUser.id) === String(camp.dm)

    const isDmOrAdmin =
        currentUser != null &&
        camp != null &&
        (String(currentUser.id) === String(camp.dm) || currentUser.type === 'ADMIN')

    return (
        <>
            <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setNyitva((prev) => !prev)}
                style={{
                    position: 'fixed',
                    top: '12px',
                    left: '12px',
                    zIndex: 1100,
                    padding: '8px 12px',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                }}
            >
                ☰
            </button>

            {nyitva && (
                <div
                    onClick={() => setNyitva(false)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.45)',
                        zIndex: 1150,
                    }}
                />
            )}

            <aside
                aria-label="Sidebar menu"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    height: '100vh',
                    width: '260px',
                    backgroundColor: '#fff',
                    borderRight: '1px solid #ddd',
                    padding: '3.5rem 1rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    zIndex: 1200,
                    transform: nyitva ? 'translateX(0)' : 'translateX(-100%)',
                    transition: 'transform 0.2s ease',
                    boxSizing: 'border-box',
                }}
            >
                {currentUser && (
                    <div style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                        <strong>{currentUser.username}</strong> (#{currentUser.id})
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => ugras('home')}
                    disabled={currentView === 'home'}
                >
                    Home
                </button>

                <button
                    type="button"
                    onClick={() => ugras('characters')}
                    disabled={currentView === 'characters'}
                >
                    Characters
                </button>

                <button
                    type="button"
                    onClick={() => ugras('monsters')}
                    disabled={currentView === 'monsters'}
                >
                    Monsters
                </button>

                <button
                    type="button"
                    onClick={() => ugras('locations')}
                    disabled={currentView === 'locations'}
                >
                    Locations
                </button>

                <button
                    type="button"
                    onClick={() => ugras('feats')}
                    disabled={currentView === 'feats' || currentView === 'current-feat'}
                >
                    Feats
                </button>

                <button
                    type="button"
                    onClick={() => ugras('spells')}
                    disabled={currentView === 'spells' || currentView === 'current-spell'}
                >
                    Spells
                </button>

                <button
                    type="button"
                    onClick={() => ugras('camp')}
                    disabled={currentView === 'camp'}
                >
                    Campaigns
                </button>

                {campId != null && (
                    <>
                        <hr style={{ width: '100%', margin: '0.5rem 0' }} />
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                            {camp?.name ? camp.name : `Campaign #${campId}`}
                        </div>

                        <button
                            type="button"
                            onClick={() => ugras('current-camp', { campId })}
                            disabled={currentView === 'current-camp'}
                        >
                            Current Campaign
                        </button>

                        {isDmOrAdmin && (
                            <button
                                type="button"
                                onClick={() => ugras('camp-characters', { campId })}
                                disabled={currentView === 'camp-characters'}
                            >
                                Campaign Characters
                            </button>
                        )}

                        {isDm && (
                            <button
                                type="button"
                                onClick={() => ugras('camp-monsters', { campId })}
                                disabled={currentView === 'camp-monsters'}
                            >
                                Campaign Monsters
                            </button>
                        )}
                    </>
                )}

                <div style={{ marginTop: 'auto' }}>
                    <button
                        type="button"
                        style={{ width: '100%' }}
                        onClick={() => {
                            setNyitva(false)
                            onKilepes?.()
                        }}
                    >
                        Logout
                    </button>
                </div>
            </aside>
        </>
    )
}
import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'

const H2_CONSOLE_URL = 'http://localhost:5173/h2'

export default function HomePage({ token, onNavigalas, onKilepes }) {
    const [currentUser, setCurrentUser] = useState(null)

    useEffect(() => {
        let aktiv = true
        getCurrentUser(token)
            .then((me) => {
                if (aktiv) setCurrentUser(me)
            })
            .catch(() => {})
        return () => {
            aktiv = false
        }
    }, [token])

    const isAdmin =
        String(currentUser?.type ?? '').trim().toUpperCase() === 'ADMIN'

    function ugras(celOldal) {
        onNavigalas?.(celOldal)
    }

    function megnyitH2Console() {
        if (!isAdmin) return
        window.open(H2_CONSOLE_URL, '_blank', 'noopener,noreferrer')
    }

    function megnyitUsersPage() {
        if (!isAdmin) return
        ugras('users')
    }

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>DNDManager</h1>
                {currentUser && (
                    <p>
                        Signed in: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}

                {isAdmin && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.5rem 0 1rem' }}>
                        <button type="button" onClick={megnyitH2Console}>
                            H2 Database Console
                        </button>
                        <button type="button" onClick={megnyitUsersPage}>
                            Users
                        </button>
                    </div>
                )}

                <p style={{ lineHeight: 1.55 }}>
                    Welcome to <strong>DNDManager</strong>! Here you can manage your campaigns,
                    characters, monsters, and locations all in one place.
                </p>

                <ul style={{ lineHeight: 1.6, paddingLeft: '1.25rem', margin: '0.75rem 0 1.25rem' }}>
                    <li>
                        <strong>Campaigns:</strong> Create, open, and edit campaigns, and manage
                        campaign characters, monsters, and locations.
                    </li>
                    <li>
                        <strong>Characters:</strong> Browse, create, and edit your characters.
                    </li>
                    <li>
                        <strong>Monsters:</strong> Manage monsters and encounters for your adventures.
                    </li>
                    <li>
                        <strong>Locations:</strong> Create and edit your own locations, quickly fill
                        from location templates, and keep DM notes.
                    </li>
                </ul>
            </div>
        </div>
    )
}
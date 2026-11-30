import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'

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

    return (
        <div className="oldal">
            <div className="kartya">
                <h1>DNDManager</h1>
                {currentUser && (
                    <p>
                        Bejelentkezve: <strong>{currentUser.username}</strong> (#{currentUser.id} –{' '}
                        {currentUser.type})
                    </p>
                )}
                <button type="button" onClick={onKilepes}>
                    Kilépés
                </button>
            </div>

            <div className="kartya">
                <h2>Oldalak</h2>
                <div className="gombok">
                    <button type="button" onClick={() => onNavigalas?.('characters')}>
                        Karakterek
                    </button>
                    <button type="button" onClick={() => onNavigalas?.('camp')}>
                        Camp
                    </button>
                    <button type="button" onClick={() => onNavigalas?.('monsters')}>
                        Monster
                    </button>
                </div>
            </div>
        </div>
    )
}
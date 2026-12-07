import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api.js'
import './LocationPage.css'

function unpackList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.content)) return data.content
    return []
}

export default function UsersPage({
                                      token,
                                      onNavigalas,
                                      onVissza,
                                      onKilepes,
                                  }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [users, setUsers] = useState([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(false)
    const [deletingId, setDeletingId] = useState(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const isAdmin =
        String(currentUser?.type ?? '').trim().toUpperCase() === 'ADMIN'

    function handleError(err, fallbackMessage) {
        if (err?.status === 401) {
            onKilepes?.()
            return
        }
        if (err?.status === 403) {
            setError('You do not have permission to view or manage users.')
            return
        }
        setError(err?.message || fallbackMessage)
    }

    async function loadUsers(query = search) {
        setLoading(true)
        setError('')
        try {
            const params = new URLSearchParams({ page: '0', size: '100', sort: 'id' })
            if (query.trim()) {
                params.set('username', query.trim())
            }

            const res = await fetch(`/api/users?${params.toString()}`, {
                method: 'GET',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error loading users')
                err.status = res.status
                throw err
            }

            const data = await res.json()
            setUsers(unpackList(data))
        } catch (err) {
            handleError(err, 'Failed to load users.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!token) return
        let active = true
        setError('')
        getCurrentUser(token)
            .then((me) => {
                if (!active) return
                setCurrentUser(me)
                const admin = String(me?.type ?? '').trim().toUpperCase() === 'ADMIN'
                if (admin) {
                    loadUsers('')
                } else {
                    setError('Admin access required to manage users.')
                }
            })
            .catch((err) => {
                if (active) handleError(err, 'Failed to verify user permissions.')
            })
        return () => {
            active = false
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])

    async function handleDelete(user) {
        const id = user?.id
        if (id == null) return

        if (Number(id) === 1) {
            setError('Template user (#1) cannot be deleted.')
            return
        }

        const name = user?.username || `User #${id}`
        if (currentUser?.id != null && currentUser.id === id) {
            setError('You cannot delete your own active admin account here.')
            return
        }

        if (!window.confirm(`Are you sure you want to delete user "${name}"?`)) {
            return
        }

        setError('')
        setSuccess('')
        setDeletingId(id)

        try {
            const res = await fetch(`/api/users/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: 'Bearer ' + token } : {},
            })

            if (res.status === 401) {
                onKilepes?.()
                return
            }

            if (!res.ok) {
                const err = new Error('Error deleting user')
                err.status = res.status
                throw err
            }

            setUsers((prev) => prev.filter((item) => item?.id !== id))
            setSuccess(`User "${name}" deleted.`)
        } catch (err) {
            handleError(err, 'Failed to delete user.')
        } finally {
            setDeletingId(null)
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
                    <h1>Users</h1>
                    <span className="dnd-loc-alcim">Admin user management</span>
                </div>

                <div className="dnd-loc-gombok">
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

            {error && <p className="dnd-loc-hiba">{error}</p>}
            {success && <p className="dnd-loc-siker">{success}</p>}

            {currentUser && !isAdmin ? (
                <div className="dnd-loc-lap">
                    <p>Only administrators can access this page.</p>
                </div>
            ) : (
                <div className="dnd-loc-lap">
                    <div style={{ marginBottom: '1rem' }}>
                        <input
                            type="text"
                            placeholder="Search by username..."
                            value={search}
                            onChange={(e) => {
                                const val = e.target.value
                                setSearch(val)
                                loadUsers(val)
                            }}
                        />
                    </div>

                    {loading ? (
                        <p>Loading users...</p>
                    ) : users.length === 0 ? (
                        <p>No users to display.</p>
                    ) : (
                        <div className="dnd-loc-racs">
                            {users.map((user, idx) => {
                                const id = user?.id
                                const isDeleting = id != null && deletingId === id
                                const isSelf = currentUser?.id != null && currentUser.id === id
                                const isTemplate = Number(id) === 1

                                return (
                                    <div key={id ?? idx} className="dnd-loc-kartya">
                                        <div>
                                            <h2 className="dnd-loc-kartya-cim">
                                                {user?.username || `User #${id}`}
                                            </h2>
                                            <span className="dnd-loc-kartya-meta">
                                                {id != null ? `ID: #${id}` : ''}
                                                {user?.type ? ` • ${String(user.type).toUpperCase()}` : ''}
                                                {user?.nem ? ` • ${user.nem}` : ''}
                                            </span>
                                        </div>

                                        <p className="dnd-loc-kartya-leiras">
                                            {user?.email ? `Email: ${user.email}` : 'No email provided.'}
                                        </p>

                                        <div className="dnd-loc-gombok dnd-loc-kartya-gombok">
                                            <button
                                                type="button"
                                                disabled={id == null || isDeleting || isSelf || isTemplate}
                                                onClick={() => handleDelete(user)}
                                            >
                                                {isDeleting
                                                    ? 'Deleting...'
                                                    : isTemplate
                                                        ? 'Not deletable'
                                                        : isSelf
                                                            ? 'Current Admin'
                                                            : 'Delete'}
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
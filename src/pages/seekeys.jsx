import { useEffect, useState } from 'react';

function formatDate(sqliteTimestamp){
    // SQLite CURRENT_TIMESTAMP is UTC: "YYYY-MM-DD HH:MM:SS"
    const date = new Date(sqliteTimestamp.replace(' ', 'T') + 'Z');
    return Number.isNaN(date.getTime()) ? sqliteTimestamp : date.toLocaleString();
}

function SeeKeysPage(){
    const [keys, setKeys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function loadKeys(){
            try{
                const response = await fetch('/api/getkeys', { credentials: 'include' });
                const data = await response.json().catch(() => ({}));
                if(!response.ok){
                    if(!cancelled) setError(data.error || 'Could not load keys');
                    return;
                }
                if(!cancelled) setKeys(data);
            }
            catch{
                if(!cancelled) setError('Could not reach the server');
            }
            finally{
                if(!cancelled) setLoading(false);
            }
        }

        loadKeys();
        return () => { cancelled = true; };
    }, []);

    async function handleDelete(id, name){
        if(!window.confirm(`Delete the key "${name}"? Anything using it will stop working.`)) return;

        setError('');
        setDeletingId(id);
        try{
            const response = await fetch(`/api/keys/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if(!response.ok){
                const data = await response.json().catch(() => ({}));
                setError(data.error || 'Could not delete key');
                return;
            }
            setKeys(prev => prev.filter(k => k.id !== id));
        }
        catch{
            setError('Could not reach the server');
        }
        finally{
            setDeletingId(null);
        }
    }

    return (
        <main>
            <h1>See Keys</h1>

            {error && <p role="alert">{error}</p>}
            {loading && <p>Loading keys...</p>}
            {!loading && !error && keys.length === 0 && <p>You don't have any keys yet.</p>}

            {keys.length > 0 && (
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Key</th>
                            <th>Created</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {keys.map((k) => (
                            <tr key={k.id}>
                                <td>{k.name}</td>
                                <td><code>{k.key_prefix}…</code></td>
                                <td>{formatDate(k.created_at)}</td>
                                <td>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(k.id, k.name)}
                                        disabled={deletingId === k.id}
                                    >
                                        {deletingId === k.id ? 'Deleting...' : 'Delete'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </main>
    );
}

export default SeeKeysPage;

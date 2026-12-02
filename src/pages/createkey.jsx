import { useState } from "react";


function CreateKeyPage({user}){
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [key, setKey] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function onSubmit(event){
        event.preventDefault();
        setError('');
        setKey('');
        setSubmitting(true);
        try{
            const response = await fetch('/api/createkey', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                credentials: 'include',
                body: JSON.stringify({name})
            });
            const data = await response.json().catch(() => ({}));
            if(!response.ok){
                setError(data.error || 'Could not create key');
                return;
            }
            setKey(data.key);
            setName('');
        }
        catch{
            setError('Could not reach the server');
        }
        finally{
            setSubmitting(false);
        }
    }

    return (
        <main>
            <h1>Create Key</h1>
            <form onSubmit={onSubmit}>
                <label>Insert Key Name
                    <input
                        type="text"
                        name="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={100}
                        required
                    />
                </label>

                <button type="submit" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create Key'}
                </button>
            </form>

            {error && <p role="alert">{error}</p>}

            {key && (
                <div>
                    <p>Copy this key now. You won't be able to see it again.</p>
                    <code>{key}</code>
                </div>
            )}
        </main>
    );
}

export default CreateKeyPage;

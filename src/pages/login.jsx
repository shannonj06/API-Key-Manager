import {useState} from 'react';
import {Navigate} from 'react-router-dom'

function LoginPage({setUser}){
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const [loggedIn, setLoggedIn] = useState(false);

    async function submitPage(event){
        event.preventDefault();
        setError('');
        try{
            const result = await fetch('/api/login', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                credentials: 'include',
                body: JSON.stringify({email, password})
            })
            const data = await result.json().catch(() => ({}));
            if(!result.ok){
                setError(data.error || 'Login failed');
                return;
            }
            setUser(data);
            setLoggedIn(true);
        }
        catch{
            setError('Could not reach the server');
        }
    }

    if(loggedIn){
        return <Navigate to="/createkey" replace />;
    }

    return(
        <main>
            <h1>Log In</h1>
            <form onSubmit={submitPage}>
                <label>Email
                    <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </label>

                <label>Password
                    <input
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        maxLength={128}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </label>

                {error && <p role="alert">{error}</p>}

                <button type="submit">Log In</button>
            </form>
        </main>
    )
}

export default LoginPage;

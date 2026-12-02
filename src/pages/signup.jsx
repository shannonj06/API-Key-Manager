import {useState} from 'react';
import {Navigate} from 'react-router-dom'

function SignUpPage({setUser}){
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const [signedUp, setSignedUp] = useState(false);

    async function submitPage(event){
        event.preventDefault();
        setError('');
        try{
            const result = await fetch('/api/signup', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                credentials: 'include',
                body: JSON.stringify({email, password})
            })
            const data = await result.json().catch(() => ({}));
            if(!result.ok){
                setError(data.error || 'Sign up failed');
                return;
            }
            setUser(data);
            setSignedUp(true);
        }
        catch{
            setError('Could not reach the server');
        }
    }

    if(signedUp){
        return <Navigate to="/createkey" replace />;
    }

    return(
        <main>
            <h1>Sign Up</h1>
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
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </label>

                {error && <p role="alert">{error}</p>}

                <button type="submit">Sign Up</button>
            </form>
        </main>
    )
}

export default SignUpPage;
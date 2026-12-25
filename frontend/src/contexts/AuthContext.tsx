import { createContext, useContext, useState, useEffect } from 'react'
import keycloak from '../keycloak.ts'
import Keycloak from 'keycloak-js'

const AuthContext = createContext< { authStatus: string; keycloak: Keycloak } | null >(null)

function AuthProvider ({children}: {children: React.ReactNode}) {
    const [authStatus, setAuthStatus] = useState<"pending" | "authenticated" | "unauthenticated">('pending')

    useEffect( () => {
        keycloak.init({ onLoad: 'login-required', pkceMethod: 'S256'})
        .then((authenticated) => {
            setAuthStatus(authenticated ? 'authenticated' : 'unauthenticated')
        })
        .catch( (err) => {
            console.error('Keycloak initialization failed:', err)
            setAuthStatus('unauthenticated')
        })
    }, [])

    if (authStatus === 'pending') { return <div>Loading...</div> }
    if (authStatus === 'unauthenticated') { return <div>Not authenticated</div> }

    return (
    <AuthContext.Provider value={{ authStatus, keycloak }}>
        {children}
    </AuthContext.Provider>)
}

function useAuthContext() { 
    const context = useContext(AuthContext)

    if (context == null) {
        throw new Error('useAuthContext must be used within an AuthProvider')
    }
    return context
}

export { AuthProvider, useAuthContext }
    
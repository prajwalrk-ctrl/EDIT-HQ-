import { useEffect, useState } from 'react'
import { ArrowRight, Clapperboard, ShieldCheck, Timer, Users } from 'lucide-react'
import { supabase } from './lib/supabase'

export default function App() {
  const [session, setSession] = useState(null)
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState('client')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data} = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])
  async function authenticate(e) {
    e.preventDefault()
    if (!supabase) { setNotice('Supabase configuration is missing. Add the Vercel environment variables.'); return }
    setBusy(true); setNotice('')
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({email,password,options:{data:{account_type:accountType,requested_role:accountType}}})
        : await supabase.auth.signInWithPassword({email,password})
      if (result.error) throw result.error
      setNotice(mode === 'signup' && !result.data.session ? 'Account created. Check your email to confirm, then sign in.' : 'Signed in successfully.')
    } catch (err) { setNotice(err.message || 'Authentication failed.') }
    finally { setBusy(false) }
  }
  async function signOut() { await supabase?.auth.signOut(); setSession(null) }
  return <main className="shell">
    <nav className="nav"><a className="brand" href="#"><span className="brand-mark"><Clapperboard size={20}/></span> EDIT <b>HQ</b></a><span className="nav-tag">BY CREATLANCE</span></nav>
    <section className="hero"><div className="eyebrow"><span className="live-dot"/> VIDEO EDITING, REIMAGINED</div>
      <h1>Your vision.<br/><em>Edited to impact.</em></h1>
      <p className="intro">A focused space connecting creators with skilled video editors. Share your brief, collaborate, and get your next video ready.</p>
      <div className="features"><div><Timer/><strong>24-hour goal</strong><small>Fast turnaround workflow</small></div><div><Users/><strong>Creator + editor</strong><small>One focused workspace</small></div><div><ShieldCheck/><strong>Admin reviewed</strong><small>Delivery approval process</small></div></div>
    </section>
    <section className="auth-card">{session ? <>
      <div className="card-icon"><ShieldCheck/></div><h2>You're signed in</h2><p className="muted">{session.user.email}</p>
      <p className="notice">Authentication is connected. Role dashboards and project workflows still need to be completed and tested.</p>
      <button className="primary" onClick={signOut}>Sign out <ArrowRight size={17}/></button>
    </> : <>
      <div className="card-top"><div><div className="eyebrow">WELCOME TO EDIT HQ</div><h2>{mode === 'signin' ? 'Sign in' : 'Create account'}</h2></div><span className="secure">SECURE ACCESS</span></div>
      <form onSubmit={authenticate}>{mode === 'signup' && <label>Account type<select value={accountType} onChange={e=>setAccountType(e.target.value)}><option value="client">Client / Creator</option><option value="editor">Video Editor</option></select></label>}
      <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label>Password<input type="password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
      {notice && <p className="notice">{notice}</p>}<button className="primary" disabled={busy}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'} <ArrowRight size={17}/></button></form>
      <p className="switch">{mode==='signin'?'New to EDIT HQ?':'Already have an account?'} <button onClick={()=>{setMode(mode==='signin'?'signup':'signin');setNotice('')}}>{mode==='signin'?'Create account':'Sign in'}</button></p>
    </>}</section>
    <footer><span>CREATE. CONNECT. EARN.</span><span>© {new Date().getFullYear()} EDIT HQ</span></footer>
  </main>
}

import { useEffect, useState } from 'react'
import { ArrowRight, Clapperboard, ShieldCheck, Timer, Users, RefreshCw, Settings } from 'lucide-react'
import { supabase } from './lib/supabase'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState('client')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [stats, setStats] = useState({ projects: 0, users: 0, applications: 0 })
  const [settings, setSettings] = useState({ fee_enabled: false, fee_percent: 0, fee_payer: 'client', sla_start_event: 'project_created' })
  const [saving, setSaving] = useState(false)
  const [applications, setApplications] = useState([])
  const [projects, setProjects] = useState([])
  const [users, setUsers] = useState([])
  const [editors, setEditors] = useState([])
  const [assignments, setAssignments] = useState({})

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user?.id) { setProfile(null); return }
    let alive = true
    async function load() {
      const { data, error } = await supabase.from('profiles').select('id,display_name,email,role,is_active').eq('id', session.user.id).single()
      if (!alive) return
      if (error) { setNotice(error.message); return }
      setProfile(data)
      if (data.role === 'admin') loadAdmin()
    }
    async function loadAdmin() {
      const [p, u, a, s, apps, projectRows, userRows] = await Promise.all([
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('editor_applications').select('id', { count: 'exact', head: true }),
        supabase.from('platform_settings').select('fee_enabled,fee_percent,fee_payer,sla_start_event').eq('id', true).maybeSingle(),
        supabase.from('editor_applications').select('id,editor_id,bio,skills,sample_video_url,status,admin_note,created_at').order('created_at', { ascending: false }).limit(50),
        supabase.from('projects').select('id,title,budget,status,client_id,assigned_editor_id,created_at,due_at').order('created_at', { ascending: false }).limit(50),
        supabase.from('profiles').select('id,display_name,email,role,is_active,created_at').order('created_at', { ascending: false }).limit(100)
      ])
      if (!alive) return
      setStats({ projects: p.count || 0, users: u.count || 0, applications: a.count || 0 })
      if (s.data) setSettings(s.data)
      if (apps.data) setApplications(apps.data)
      if (projectRows.data) setProjects(projectRows.data)
      if (userRows.data) { setUsers(userRows.data); setEditors(userRows.data.filter(x => x.role === 'editor' && x.is_active)) }
      const firstError = p.error || u.error || a.error || s.error || apps.error || projectRows.error || userRows.error
      if (firstError) setNotice(firstError.message)
    }
    load()
    return () => { alive = false }
  }, [session])

  async function authenticate(e) {
    e.preventDefault()
    if (!supabase) { setNotice('Supabase configuration is missing.'); return }
    setBusy(true); setNotice('')
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email, password, options: { data: { account_type: accountType, requested_role: accountType } } })
        : await supabase.auth.signInWithPassword({ email, password })
      if (result.error) throw result.error
      setNotice(mode === 'signup' && !result.data.session ? 'Account created. Check your email to confirm, then sign in.' : 'Signed in successfully.')
    } catch (err) { setNotice(err.message || 'Authentication failed.') }
    finally { setBusy(false) }
  }

  async function reviewApplication(id, status) {
    setNotice('')
    const { error } = await supabase.rpc('review_editor_application_secure', { p_application_id: id, p_status: status, p_note: '' })
    if (error) { setNotice(error.message); return }
    setApplications(rows => rows.map(x => x.id === id ? { ...x, status } : x))
    setNotice('Application ' + status + '.')
  }

  async function toggleUser(user) {
    const { error } = await supabase.rpc('set_user_active_secure', { p_user_id: user.id, p_is_active: !user.is_active })
    if (error) { setNotice(error.message); return }
    setUsers(rows => rows.map(x => x.id === user.id ? { ...x, is_active: !user.is_active } : x))
    setNotice(user.is_active ? 'User deactivated.' : 'User activated.')
  }

  async function assignProject(id) {
    const editorId = assignments[id]
    if (!editorId) { setNotice('Choose an editor first.'); return }
    const { error } = await supabase.rpc('assign_project_secure', { p_project_id: id, p_editor_id: editorId })
    if (error) { setNotice(error.message); return }
    setProjects(rows => rows.map(x => x.id === id ? { ...x, assigned_editor_id: editorId, status: 'assigned' } : x))
    setNotice('Editor assigned to project.')
  }

  async function saveSettings() {
    setSaving(true); setNotice('')
    const { error } = await supabase.rpc('update_platform_settings_secure', {
      p_fee_enabled: settings.fee_enabled,
      p_fee_percent: Number(settings.fee_percent),
      p_fee_payer: settings.fee_payer,
      p_sla_start_event: settings.sla_start_event
    })
    setSaving(false)
    setNotice(error ? error.message : 'Platform settings saved.')
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setSession(null); setProfile(null); setNotice('')
  }

  const panel = { background: '#171628', border: '1px solid #39334f', borderRadius: 14, padding: 18 }
  const field = { display: 'block', width: '100%', marginTop: 7, padding: 12, background: '#0c0e19', color: '#fff', border: '1px solid #39334f', borderRadius: 8 }
  const action = { border: 0, borderRadius: 8, padding: '12px 16px', color: '#fff', background: 'linear-gradient(100deg,#9a7bea,#7059c8)', fontWeight: 700, cursor: 'pointer' }

  return <main className="shell">
    <nav className="nav"><a className="brand" href="#"><span className="brand-mark"><Clapperboard size={20}/></span> EDIT <b>HQ</b></a><span className="nav-tag">BY CREATLANCE</span></nav>
    {session && profile?.role === 'admin' ? <section style={{ margin: '48px 0', width: '100%' }}>
      <div className="eyebrow"><ShieldCheck size={15}/> ADMIN CONTROL PANEL</div>
      <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', letterSpacing: -2 }}>Welcome, <em>Admin.</em></h1>
      <p className="intro">Manage EDIT HQ platform settings and monitor activity.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, margin: '24px 0' }}>
        {[['Projects', stats.projects], ['Users', stats.users], ['Editor applications', stats.applications]].map(([name, value]) => <div key={name} style={panel}><div className="muted">{name}</div><div style={{ font: '800 30px Manrope', marginTop: 8 }}>{value}</div></div>)}
      </div>
      <div style={{ ...panel, marginBottom: 16 }}>
        <h2 style={{ font: '700 22px Manrope' }}>Editor applications</h2>
        {applications.length === 0 ? <p className="muted">No editor applications yet.</p> : applications.map(app => <div key={app.id} style={{ borderTop: '1px solid #39334f', padding: '14px 0' }}>
          <strong>{users.find(u => u.id === app.editor_id)?.email || app.editor_id}</strong><p className="muted">{app.bio || 'No bio'} · Skills: {(app.skills || []).join(', ') || 'Not listed'}</p>
          {app.sample_video_url && <a href={app.sample_video_url} target="_blank" rel="noreferrer" style={{ color: '#c4adff' }}>View sample video</a>}
          <p className="muted">Status: {app.status}</p>
          {app.status === 'pending' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button style={action} onClick={() => reviewApplication(app.id, 'approved')}>Approve</button><button style={{ ...action, background: '#633c50' }} onClick={() => reviewApplication(app.id, 'rejected')}>Reject</button></div>}
        </div>)}
      </div>
      <div style={{ ...panel, marginBottom: 16 }}>
        <h2 style={{ font: '700 22px Manrope' }}>Projects</h2>
        {projects.length === 0 ? <p className="muted">No projects yet.</p> : projects.map(project => <div key={project.id} style={{ borderTop: '1px solid #39334f', padding: '14px 0' }}>
          <strong>{project.title}</strong><p className="muted">₹{project.budget} · {project.status}</p><p className="muted">Client: {users.find(u => u.id === project.client_id)?.email || project.client_id}</p><p className="muted">Assigned editor: {users.find(u => u.id === project.assigned_editor_id)?.email || 'Not assigned'}</p>
          {project.status !== 'completed' && project.status !== 'cancelled' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><select style={{ ...field, maxWidth: 280 }} value={assignments[project.id] || project.assigned_editor_id || ''} onChange={e => setAssignments(v => ({ ...v, [project.id]: e.target.value }))}><option value="">Choose approved editor</option>{editors.map(editor => <option key={editor.id} value={editor.id}>{editor.display_name || editor.email}</option>)}</select><button style={action} onClick={() => assignProject(project.id)}>Assign</button></div>}
        </div>)}
      </div>
      <div style={{ ...panel, marginBottom: 16 }}>
        <h2 style={{ font: '700 22px Manrope' }}>Users</h2>
        {users.map(user => <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderTop: '1px solid #39334f', padding: '12px 0' }}><div><strong>{user.display_name || user.email || user.id}</strong><p className="muted">{user.role} · {user.is_active ? 'Active' : 'Inactive'}</p></div>{user.role !== 'admin' && <button style={{ ...action, background: user.is_active ? '#633c50' : '#496b59' }} onClick={() => toggleUser(user)}>{user.is_active ? 'Deactivate' : 'Activate'}</button>}</div>)}
      </div>
      <div style={{ ...panel, maxWidth: 620 }}>
        <h2 style={{ font: '700 22px Manrope', display: 'flex', gap: 9, alignItems: 'center' }}><Settings size={19}/> Platform settings</h2>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}><input style={{ width: 18, height: 18, margin: 0 }} type="checkbox" checked={!!settings.fee_enabled} onChange={e => setSettings(v => ({ ...v, fee_enabled: e.target.checked }))}/> Enable platform fee</label>
        <label>Fee percentage<input style={field} type="number" min="0" max="100" step="0.01" value={settings.fee_percent} onChange={e => setSettings(v => ({ ...v, fee_percent: e.target.value }))}/></label>
        <label>Who pays the fee<select style={field} value={settings.fee_payer} onChange={e => setSettings(v => ({ ...v, fee_payer: e.target.value }))}><option value="client">Client side</option><option value="editor">Editor side</option></select></label>
        <label>24-hour timer starts<select style={field} value={settings.sla_start_event} onChange={e => setSettings(v => ({ ...v, sla_start_event: e.target.value }))}><option value="project_created">When project is created</option><option value="editor_claimed">When editor claims project</option></select></label>
        <button style={{ ...action, marginTop: 12 }} disabled={saving} onClick={saveSettings}>{saving ? 'Saving…' : 'Save settings'}</button>
      </div>
      {notice && <p className="notice" style={{ maxWidth: 620, marginTop: 16 }}>{notice}</p>}
      <button className="primary" style={{ maxWidth: 220 }} onClick={signOut}>Sign out <ArrowRight size={17}/></button>
    </section> : session ? <section className="auth-card">
      <div className="card-icon"><ShieldCheck/></div><h2>{profile ? 'Signed in' : 'Loading your profile…'}</h2><p className="muted">{session.user.email}</p>
      {profile && <p className="notice">{profile.role === 'admin' ? 'Loading Admin dashboard…' : 'Your account role is ' + profile.role + '. Role workspace is not yet available.'}</p>}
      {notice && <p className="notice">{notice}</p>}
      <button className="primary" onClick={signOut}>Sign out <ArrowRight size={17}/></button>
    </section> : <><section className="hero"><div className="eyebrow"><span className="live-dot"/> VIDEO EDITING, REIMAGINED</div>
      <h1>Your vision.<br/><em>Edited to impact.</em></h1>
      <p className="intro">A focused space connecting creators with skilled video editors. Share your brief, collaborate, and get your next video ready.</p>
      <div className="features"><div><Timer/><strong>24-hour goal</strong><small>Fast turnaround workflow</small></div><div><Users/><strong>Creator + editor</strong><small>One focused workspace</small></div><div><ShieldCheck/><strong>Admin reviewed</strong><small>Delivery approval process</small></div></div>
    </section>
    <section className="auth-card"><div className="card-top"><div><div className="eyebrow">WELCOME TO EDIT HQ</div><h2>{mode === 'signin' ? 'Sign in' : 'Create account'}</h2></div><span className="secure">SECURE ACCESS</span></div>
      <form onSubmit={authenticate}>{mode === 'signup' && <label>Account type<select value={accountType} onChange={e => setAccountType(e.target.value)}><option value="client">Client / Creator</option><option value="editor">Video Editor</option></select></label>}
      <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label>Password<input type="password" minLength="6" required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
      {notice && <p className="notice">{notice}</p>}<button className="primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={17}/></button></form>
      <p className="switch">{mode === 'signin' ? 'New to EDIT HQ?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setNotice('') }}>{mode === 'signin' ? 'Create account' : 'Sign in'}</button></p>
    </section></>}
    <footer><span>CREATE. CONNECT. EARN.</span><span>© {new Date().getFullYear()} EDIT HQ</span></footer>
  </main>
}

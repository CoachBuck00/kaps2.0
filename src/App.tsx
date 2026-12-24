import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { L, C0, E0, E1, DF, PT, ART, NOTES } from './data'

type Lift = 's' | 'b' | 'd'
type Ex = { name: string; codes: string; type: string; lifts: string; links: string[] }
type Map_ = Record<string, string>
const EX: Ex[] = [
  ...(E0 as string).split('\n').flatMap(r => { const [codes, type, lifts, , n] = r.split('|'); return n.split(',').map(name => ({ name, codes, type, lifts, links: [] as string[] })) }),
  ...(E1 as string).split('\n').map(r => { const [name, codes, type, lifts, , k] = r.split('|'); return { name, codes, type, lifts, links: k.split(';') } }),
]
const DEF = Object.entries(DF as Map_).flatMap(([lift, v]) => v.split(';').map(r => { const [name, c] = r.split('='); return { name, lift, codes: c.split(',') } }))
const zones = PT as Record<Lift, Map_>
const cached = (k: string): Map_ => { try { return JSON.parse(localStorage.getItem(k) || '{}') } catch { return {} } }

function Login() {
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { error } = await supabase!.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setError(error?.message ?? '')
  }
  return <form onSubmit={submit} className="mx-auto flex max-w-sm flex-col gap-3 p-6">
    <img src="/logo.png" alt="Organ Mountain Knights" className="mx-auto w-32" />
    <h1 className="text-center text-3xl font-bold">KAPS admin sign in</h1>
    <input name="email" type="email" placeholder="Email" autoComplete="email" required />
    <input name="password" type="password" placeholder="Password" autoComplete="current-password" required />
    <button className="on">Sign in</button><p role="alert">{error}</p>
  </form>
}

export default function App() {
  const [user, setUser] = useState<string | null>()
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user.id ?? null))
    const { data } = supabase.auth.onAuthStateChange((_, s) => setUser(s?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  if (!supabase) return <p className="p-6">Setup needed: add VITE_SUPABASE_URL and VITE_SUPABASE_KEY, then deploy again.</p>
  if (user === undefined) return <p className="p-6">Loading</p>
  return <Open user={user} />
}

function Open({ user }: { user: string | null }) {
  const [signIn, setSignIn] = useState(false)
  if (signIn && !user) return <><Login /><p className="text-center"><button onClick={() => setSignIn(false)}>Back</button></p></>
  return <Reference key={user ?? 'public'} user={user} onSignIn={() => setSignIn(true)} />
}

function Reference({ user, onSignIn }: { user: string | null; onSignIn: () => void }) {
  const [lift, setLift] = useState<Lift | ''>('')
  const [notes, setNotes] = useState(false)
  const [zone, setZone] = useState('All')
  const [picked, setPicked] = useState<string[]>([])
  const [level, setLevel] = useState(2)
  const [skip, setSkip] = useState<string[]>([])
  const [words, setWords] = useState(() => cached('wording'))
  const [videos, setVideos] = useState(() => cached('videos'))
  const [admin, setAdmin] = useState(false)
  const [edit, setEdit] = useState(false)
  const [end, setEnd] = useState(0)
  const [now, setNow] = useState(Date.now())

  async function load() {
    const [w, v, p] = await Promise.all([
      supabase!.from('wording').select('*'),
      supabase!.from('videos').select('*'),
      user ? supabase!.from('profiles').select('role').eq('id', user).maybeSingle() : Promise.resolve({ data: null }),
    ])
    if (w.data) { const m = Object.fromEntries(w.data.map(r => [r.original, r.replacement])); setWords(m); localStorage.setItem('wording', JSON.stringify(m)) }
    if (v.data) { const m = Object.fromEntries(v.data.map(r => [r.name, r.url])); setVideos(m); localStorage.setItem('videos', JSON.stringify(m)) }
    setAdmin(p.data?.role === 'admin')
  }
  useEffect(() => { load() }, [])
  useEffect(() => { if (!end) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [end])

  async function save(table: 'wording' | 'videos', key: string, value: string | null) {
    if (value === null) return
    const col = table === 'wording' ? 'original' : 'name'
    const field = table === 'wording' ? 'replacement' : 'url'
    const q = supabase!.from(table)
    const { error } = value.trim() ? await q.upsert({ [col]: key, [field]: value.trim() } as never) : await q.delete().eq(col, key)
    if (error) alert('Not saved: ' + error.message); else load()
  }
  // Text the administrator can change: in edit mode, tap it.
  const T = (s: string) => <span className={edit ? 'outline-1 outline-dashed outline-teal-400' : ''}
    onClick={edit ? e => { e.preventDefault(); e.stopPropagation(); save('wording', s, prompt('New wording (leave empty to restore)', words[s] ?? s)) } : undefined}>{words[s] ?? s}</span>

  const open = (k: Lift | '') => { setLift(k); setNotes(false); setZone('All'); setPicked([]); setSkip([]); scrollTo(0, 0) }
  const toggle = (n: string) => setPicked(p => p.includes(n) ? p.filter(x => x !== n) : [...p, n])
  const art = (k: Lift, size: string) => <svg viewBox="0 0 100 100" aria-hidden="true" className={size} dangerouslySetInnerHTML={{ __html: (ART as Map_)[k] }} />
  const color = ['#0f8f8c', '#13b5b1', '#8fe3e0', '#fff'][level - 1]

  function results() {
    const defs = DEF.filter(d => d.lift === lift && picked.includes(d.name))
    const count: Record<string, number> = {}
    defs.forEach(d => d.codes.forEach(c => (count[c] = (count[c] ?? 0) + 1)))
    const used = new Set<string>()
    return Object.keys(count).sort((a, b) => count[b] - count[a]).map(code => {
      const c = (C0 as Record<string, string[]>)[code]
      const score = (e: Ex) => e.links.filter(n => picked.includes(n)).length * 10 + (e.codes[0] === code ? 3 : 0) - (e.name.includes('*') ? 5 : 0) + (level === 4 && e.type !== 's' ? 4 : 0) - (skip.includes(e.name) ? 100 : 0)
      const list = EX.filter(e => e.codes.includes(code) && e.lifts.includes(lift) && !used.has(e.name)).sort((a, b) => score(b) - score(a)).slice(0, 3)
      list.forEach(e => used.add(e.name))
      return <section key={code} className="my-3 rounded-lg border-l-4 bg-neutral-900 p-3" style={{ borderColor: color }}>
        <h3 className="text-xl font-bold">{T(c[0])}</h3>
        {list.map(e => {
          const name = e.name.replace('*', '')
          const reps = /plank|hold|carry|hang|pinch/i.test(name) ? '20–30 s' : /sled/i.test(name) ? '20 m' : e.type === 's' ? '6–10 reps' : e.type === 'm' ? '6–8 reps' : '3–6 reps'
          const dose = `${[2, 3, 3, 2][level - 1]} × ${reps}${e.type === 'm' ? '' : ', RPE ' + (level === 4 ? 6 : e.type === 's' ? 7 : 6)}`
          return <div key={e.name} className="border-b border-neutral-700 py-2">
            <b>{T(name)}</b>{e.name.includes('*') && <small> (advanced)</small>}<br />{T(dose)}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button onClick={() => setSkip(s => s.includes(e.name) ? s.filter(x => x !== e.name) : [...s, e.name])}>Swap</button>
              <button onClick={() => { setNow(Date.now()); setEnd(Date.now() + (e.type === 's' ? 120 : 75) * 1000) }}>Rest timer</button>
              {videos[name]?.startsWith('https://') && <a className="text-teal-400 underline" href={videos[name]} target="_blank" rel="noopener">Watch video</a>}
              {edit && <button onClick={() => save('videos', name, prompt('https video link (empty removes it)', videos[name] ?? ''))}>Set video link</button>}
            </div></div>
        })}
        <details className="pt-2"><summary>How to check and coach it</summary><p>{T(`Watch for: ${c[2]}.`)}</p><p>{T(`Test: ${c[3]}.`)}</p><p>{T(`Cue: ${c[4]}.`)}</p></details>
      </section>
    })
  }

  const left = Math.max(0, Math.ceil((end - now) / 1000))
  return <main className="mx-auto max-w-3xl p-3 pb-24" style={{ '--sv': color } as React.CSSProperties}>
    <header className="flex items-center gap-3 border-b-4 border-teal-500 pb-2">
      <img src="/logo.png" alt="Organ Mountain Knights" className="w-16" />
      <div className="flex-1"><h1 className="text-3xl font-bold">KAPS</h1><small>{T('Organ Mountain High School Powerlifting')}</small></div>
      {admin && <button onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Edit'}</button>}
    </header>
    <p className="py-2 text-sm">{T('Pain, numbness or dizziness: stop and send the lifter to the athletic trainer.')}</p>
    {(lift || notes) && <nav className="flex flex-wrap gap-2"><button onClick={() => open('')}>‹ Lifts</button></nav>}
    {notes ? (NOTES as string[][]).map(([h, b]) => <section key={h} className="my-3 rounded-lg bg-neutral-900 p-3"><h3 className="font-bold">{T(h)}</h3><p>{T(b)}</p></section>)
      : !lift ? <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center gap-4">
        {(['b', 's', 'd'] as Lift[]).map(k => <button key={k} onClick={() => open(k)} className="flex items-center gap-5 !rounded-2xl !border-2 !border-teal-500 !bg-linear-to-r !from-teal-800 !to-neutral-900 !p-5 text-left text-3xl font-bold transition active:scale-95">{art(k, 'h-28 w-28')}{T((L as Map_)[k])}</button>)}
        <button onClick={() => setNotes(true)}>Coaching notes</button></div>
      : <>
        <h2 className="mt-4 text-2xl font-bold">{T('What do you see?')}</h2>
        <div className="flex gap-3">{art(lift, 'w-1/2 max-w-60')}
          <div className="flex flex-1 flex-col gap-2">{['All', ...Object.keys(zones[lift])].map(z => <button key={z} className={z === zone ? 'on' : ''} onClick={() => setZone(z)}>{z}</button>)}</div></div>
        <div className="my-3 flex flex-wrap gap-2">{DEF.filter(d => d.lift === lift && (zone === 'All' || picked.includes(d.name) || new RegExp(zones[lift][zone], 'i').test(d.name))).map(d => <button key={d.name} className={picked.includes(d.name) ? 'on' : ''} onClick={() => toggle(d.name)}>{T(d.name)}</button>)}</div>
        <h2 className="text-2xl font-bold">{T('Severity')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{['Minor', 'Noticeable', 'Significant', 'Severe'].map((s, i) => <button key={s} className={level === i + 1 ? 'on' : ''} onClick={() => setLevel(i + 1)}>{i + 1} {T(s)}</button>)}</div>
        {level === 4 && <p className="mt-2 rounded-lg border p-3">{T('Severe: lighten the main lift and fix technique before adding load.')}</p>}
        {picked.length > 0 && <><p className="mt-3">{T('Choose 2–4 in total. Start with the top card.')}</p>{results()}</>}
      </>}
    <footer className="mt-6">{user ? <button onClick={() => supabase!.auth.signOut()}>Sign out</button> : <button onClick={onSignIn}>Admin sign in</button>}</footer>
    {end > 0 && <div className="fixed inset-x-0 bottom-0 flex items-center justify-center gap-3 border-t-4 border-teal-500 bg-black p-3">
      <b className="text-4xl">{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Go'}</b>
      <button onClick={() => setEnd(e => Math.max(e, Date.now()) + 30000)}>+30 s</button><button onClick={() => setEnd(0)}>Close</button></div>}
  </main>
}

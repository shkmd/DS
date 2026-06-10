'use client'

import { useEffect, useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { Sparkles, Zap, Crown, CheckCircle2, Layers, Code2, TrendingUp, Palette, Pause, Play, LogOut, Plus, MessageSquare, FileCheck2, RotateCcw, Inbox, Loader2, Send, ArrowRight, Star, Clock, Users } from 'lucide-react'

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 24999,
    activeTasks: 1,
    icon: Sparkles,
    color: 'from-blue-500 to-cyan-500',
    features: ['Unlimited requests', '1 active task at a time', 'Unlimited revisions', 'Pause anytime', 'Design + Dev + SEO'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 49999,
    activeTasks: 2,
    icon: Zap,
    color: 'from-violet-500 to-fuchsia-500',
    popular: true,
    features: ['Unlimited requests', '2 active tasks at a time', 'Unlimited revisions', 'Pause anytime', 'Priority queue', 'Design + Dev + SEO'],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 79999,
    activeTasks: 3,
    icon: Crown,
    color: 'from-amber-500 to-orange-500',
    features: ['Unlimited requests', '3 active tasks at a time', 'Unlimited revisions', 'Priority support', 'Dedicated PM', 'Design + Dev + SEO'],
  },
]

const CATEGORIES = [
  { id: 'design', label: 'Design', icon: Palette, items: ['Social Media Creatives', 'Landing Pages', 'Website UI', 'Presentations', 'Branding'] },
  { id: 'development', label: 'Development', icon: Code2, items: ['WordPress', 'Shopify', 'Landing Page Dev', 'Updates', 'Bug Fixes'] },
  { id: 'seo', label: 'SEO', icon: TrendingUp, items: ['SEO Audits', 'Analytics Setup', 'Conversion Tracking'] },
  { id: 'marketing', label: 'Marketing', icon: Layers, items: ['Ad Campaigns', 'Email Marketing', 'Marketing Automation'] },
]

const STATUS_META = {
  queue: { label: 'In Queue', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  completed: { label: 'Completed', color: 'bg-blue-100 text-blue-700 border-blue-200' },
}

function fmtINR(n) {
  return '₹' + n.toLocaleString('en-IN')
}

function api(path, opts = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('dg_token') : null
  return fetch('/api/' + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(opts.headers || {}),
    },
  }).then(async r => {
    const data = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(data.error || 'Request failed')
    return data
  })
}

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('landing') // landing | auth | dashboard | admin
  const [authMode, setAuthMode] = useState('login')

  useEffect(() => {
    const token = localStorage.getItem('dg_token')
    if (!token) { setLoading(false); return }
    api('me')
      .then(d => {
        setUser(d.user)
        setView(d.user.role === 'admin' ? 'admin' : 'dashboard')
      })
      .catch(() => localStorage.removeItem('dg_token'))
      .finally(() => setLoading(false))
  }, [])

  const logout = () => {
    localStorage.removeItem('dg_token')
    setUser(null)
    setView('landing')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-violet-600" /></div>
  }

  if (view === 'auth') return <AuthView mode={authMode} setMode={setAuthMode} onAuth={(u, token) => { localStorage.setItem('dg_token', token); setUser(u); setView(u.role === 'admin' ? 'admin' : 'dashboard') }} onBack={() => setView('landing')} />
  if (view === 'dashboard' && user) return <ClientDashboard user={user} setUser={setUser} onLogout={logout} />
  if (view === 'admin' && user) return <AdminDashboard user={user} onLogout={logout} />

  return <Landing onGetStarted={() => { setAuthMode('signup'); setView('auth') }} onLogin={() => { setAuthMode('login'); setView('auth') }} />
}

function Landing({ onGetStarted, onLogin }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-violet-50/30 to-white">
      {/* Nav */}
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-white/80 border-b border-slate-200/60">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">DesignGit</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onLogin}>Login</Button>
            <Button onClick={onGetStarted} className="bg-violet-600 hover:bg-violet-700">Get Started <ArrowRight className="w-4 h-4 ml-1"/></Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-6 pt-20 pb-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <Badge className="mb-6 bg-violet-100 text-violet-700 hover:bg-violet-100 border-0">✨ Now accepting new subscribers</Badge>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-[1.05] mb-6">
              Design, dev & growth on <span className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">subscription</span>.
            </h1>
            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
              One flat monthly fee. Unlimited requests. A queue that actually moves. Pause anytime, resume when you need us.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={onGetStarted} className="bg-violet-600 hover:bg-violet-700 h-12 px-6 text-base">Start subscription <ArrowRight className="w-4 h-4 ml-2"/></Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })} className="h-12 px-6 text-base">See pricing</Button>
            </div>
            <div className="flex items-center gap-6 mt-10 text-sm text-slate-500">
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600"/> Unlimited requests</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600"/> Pause anytime</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600"/> Cancel anytime</div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-br from-violet-200 to-fuchsia-200 rounded-3xl blur-2xl opacity-60"></div>
            <img src="https://images.unsplash.com/photo-1693159682618-074078ed271e" alt="workspace" className="relative rounded-3xl shadow-2xl w-full h-[480px] object-cover" />
            <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center"><FileCheck2 className="w-5 h-5 text-emerald-600"/></div>
                <div>
                  <div className="text-xs text-slate-500">Avg delivery</div>
                  <div className="font-bold text-slate-900">24-48 hours</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="container mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-4xl font-bold mb-4">Everything you need. One subscription.</h2>
          <p className="text-slate-600 text-lg">Design, development, SEO & marketing — all under one roof.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map(c => {
            const Icon = c.icon
            return (
              <Card key={c.id} className="border-slate-200 hover:border-violet-300 hover:shadow-lg transition-all">
                <CardHeader>
                  <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center mb-2">
                    <Icon className="w-6 h-6 text-violet-600"/>
                  </div>
                  <CardTitle>{c.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {c.items.map(i => <li key={i} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0"/>{i}</li>)}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="container mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <Badge className="mb-4 bg-violet-100 text-violet-700 hover:bg-violet-100 border-0">Simple pricing</Badge>
          <h2 className="text-4xl font-bold mb-4">Pick your pace</h2>
          <p className="text-slate-600 text-lg">Flat monthly fee. No surprises. Cancel or pause anytime.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {PLANS.map(p => {
            const Icon = p.icon
            return (
              <Card key={p.id} className={"relative " + (p.popular ? 'border-violet-500 border-2 shadow-xl shadow-violet-100' : 'border-slate-200')}>
                {p.popular && <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-violet-600 hover:bg-violet-600">Most Popular</Badge>}
                <CardHeader>
                  <div className={"w-12 h-12 rounded-xl bg-gradient-to-br " + p.color + " flex items-center justify-center mb-2"}>
                    <Icon className="w-6 h-6 text-white"/>
                  </div>
                  <CardTitle className="text-2xl">{p.name}</CardTitle>
                  <div className="mt-2">
                    <span className="text-4xl font-bold">{fmtINR(p.price)}</span>
                    <span className="text-slate-500">/month</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {p.features.map(f => <li key={f} className="flex items-start gap-2 text-sm"><CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5"/>{f}</li>)}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button onClick={onGetStarted} className={"w-full " + (p.popular ? 'bg-violet-600 hover:bg-violet-700' : '')} variant={p.popular ? 'default' : 'outline'}>Get started</Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-900 text-white py-24">
        <div className="container mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold mb-4">How it works</h2>
            <p className="text-slate-400 text-lg">A workflow that actually scales with you.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { n: '01', t: 'Subscribe', d: 'Pick a plan and get instant access to your dashboard.', icon: Star },
              { n: '02', t: 'Submit requests', d: 'Unlimited requests in your board. We pull from the queue.', icon: Inbox },
              { n: '03', t: 'Receive & iterate', d: 'Deliverables within 24-48h. Unlimited revisions.', icon: FileCheck2 },
            ].map(s => {
              const Icon = s.icon
              return (
                <div key={s.n} className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-8 h-8"/>
                  </div>
                  <div className="text-sm text-violet-400 font-mono mb-2">{s.n}</div>
                  <h3 className="text-xl font-bold mb-2">{s.t}</h3>
                  <p className="text-slate-400">{s.d}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <footer className="container mx-auto px-6 py-12 text-center text-slate-500 text-sm">
        <p>DesignGit — Unlimited design & dev on subscription. © 2025</p>
      </footer>
    </div>
  )
}

function AuthView({ mode, setMode, onAuth, onBack }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const endpoint = mode === 'signup' ? 'auth/signup' : 'auth/login'
      const payload = mode === 'signup' ? { email, password, name } : { email, password }
      const data = await api(endpoint, { method: 'POST', body: JSON.stringify(payload) })
      toast.success(mode === 'signup' ? 'Account created!' : 'Welcome back!')
      onAuth(data.user, data.token)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-6">
      <div className="w-full max-w-md">
        <div onClick={onBack} className="flex items-center gap-2 mb-8 cursor-pointer">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl">DesignGit</span>
        </div>
        <Card className="border-slate-200 shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</CardTitle>
            <CardDescription>{mode === 'signup' ? 'Start your subscription in seconds.' : 'Login to your dashboard.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-2">
                  <Label>Full name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Jane Doe" required />
                </div>
              )}
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-violet-600 hover:bg-violet-700">
                {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : (mode === 'signup' ? 'Create account' : 'Login')}
              </Button>
            </form>
            <div className="text-center text-sm text-slate-600 mt-4">
              {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
              <button onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')} className="text-violet-600 font-medium hover:underline">
                {mode === 'signup' ? 'Login' : 'Sign up'}
              </button>
            </div>
            <div className="mt-6 p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-200">
              <div className="font-semibold mb-1">Try the admin panel:</div>
              <div>Email: <span className="font-mono">admin@designgit.com</span></div>
              <div>Password: <span className="font-mono">admin123</span></div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ClientDashboard({ user, setUser, onLogout }) {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [newOpen, setNewOpen] = useState(false)
  const [detailReq, setDetailReq] = useState(null)

  const refresh = async () => {
    try {
      const meData = await api('me')
      setUser(meData.user)
      const data = await api('requests')
      setRequests(data.requests)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const subscribe = async (planId) => {
    try {
      const data = await api('subscribe', { method: 'POST', body: JSON.stringify({ plan: planId }) })
      setUser(data.user)
      toast.success('Subscribed to ' + planId + ' plan!')
      refresh()
    } catch (e) { toast.error(e.message) }
  }

  const pauseSub = async () => {
    try {
      const data = await api('subscription/pause', { method: 'POST' })
      setUser(data.user)
      toast.success('Subscription paused. ' + data.user.pauseRemainingDays + ' days saved.')
    } catch (e) { toast.error(e.message) }
  }

  const resumeSub = async () => {
    try {
      const data = await api('subscription/resume', { method: 'POST' })
      setUser(data.user)
      toast.success('Subscription resumed!')
      refresh()
    } catch (e) { toast.error(e.message) }
  }

  const planInfo = user.plan ? PLANS.find(p => p.id === user.plan) : null
  const grouped = useMemo(() => {
    const g = { queue: [], in_progress: [], delivered: [], completed: [] }
    requests.forEach(r => {
      const k = r.status === 'under_review' ? 'queue' : r.status
      if (g[k]) g[k].push(r)
    })
    return g
  }, [requests])

  if (!user.plan || user.status === 'cancelled') {
    return (
      <div className="min-h-screen bg-slate-50">
        <DashHeader user={user} onLogout={onLogout} />
        <div className="container mx-auto px-6 py-12">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <h1 className="text-3xl font-bold mb-2">Choose your plan</h1>
            <p className="text-slate-600">Pick a plan to start submitting requests. You can change or pause anytime.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PLANS.map(p => {
              const Icon = p.icon
              return (
                <Card key={p.id} className={p.popular ? 'border-violet-500 border-2' : ''}>
                  <CardHeader>
                    <div className={"w-12 h-12 rounded-xl bg-gradient-to-br " + p.color + " flex items-center justify-center mb-2"}>
                      <Icon className="w-6 h-6 text-white"/>
                    </div>
                    <CardTitle>{p.name}</CardTitle>
                    <div><span className="text-3xl font-bold">{fmtINR(p.price)}</span><span className="text-slate-500">/mo</span></div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      {p.features.map(f => <li key={f} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"/>{f}</li>)}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button onClick={() => subscribe(p.id)} className={'w-full ' + (p.popular ? 'bg-violet-600 hover:bg-violet-700' : '')} variant={p.popular ? 'default' : 'outline'}>Subscribe</Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  const activeCount = requests.filter(r => r.status === 'in_progress').length
  const queueCount = requests.filter(r => r.status === 'queue' || r.status === 'under_review').length
  const completedCount = requests.filter(r => r.status === 'completed').length

  return (
    <div className="min-h-screen bg-slate-50">
      <DashHeader user={user} onLogout={onLogout} />
      <div className="container mx-auto px-6 py-8">
        {/* Overview cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-slate-500">Current plan</div>
              <div className="text-2xl font-bold capitalize mt-1">{user.plan}</div>
              <Badge className={"mt-2 " + (user.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>{user.status}</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-slate-500">Active tasks</div>
              <div className="text-2xl font-bold mt-1">{activeCount} <span className="text-base text-slate-400 font-normal">/ {planInfo?.activeTasks}</span></div>
              <div className="text-xs text-slate-500 mt-2">Queue auto-fills</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-slate-500">In queue</div>
              <div className="text-2xl font-bold mt-1">{queueCount}</div>
              <div className="text-xs text-slate-500 mt-2">Waiting to start</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-slate-500">Completed</div>
              <div className="text-2xl font-bold mt-1">{completedCount}</div>
              <div className="text-xs text-slate-500 mt-2">All time</div>
            </CardContent>
          </Card>
        </div>

        {/* Actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold">Your request board</h1>
            <p className="text-slate-600 text-sm">Submit unlimited requests — we work on {planInfo?.activeTasks} at a time.</p>
          </div>
          <div className="flex gap-2">
            {user.status === 'active' ? (
              <Button variant="outline" onClick={pauseSub}><Pause className="w-4 h-4 mr-2"/>Pause</Button>
            ) : user.status === 'paused' ? (
              <Button variant="outline" onClick={resumeSub}><Play className="w-4 h-4 mr-2"/>Resume ({user.pauseRemainingDays}d left)</Button>
            ) : null}
            <Button onClick={() => setNewOpen(true)} disabled={user.status !== 'active'} className="bg-violet-600 hover:bg-violet-700"><Plus className="w-4 h-4 mr-2"/>New request</Button>
          </div>
        </div>

        {user.status === 'paused' && (
          <Card className="bg-amber-50 border-amber-200 mb-6">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-amber-800">
                <Pause className="w-4 h-4"/>
                <span className="font-medium">Your subscription is paused.</span>
                <span>You have <strong>{user.pauseRemainingDays} days</strong> remaining when you resume.</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Kanban */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-violet-600"/></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { key: 'queue', title: 'Queue', icon: Inbox },
              { key: 'in_progress', title: 'In Progress', icon: Loader2 },
              { key: 'delivered', title: 'Delivered', icon: FileCheck2 },
              { key: 'completed', title: 'Completed', icon: CheckCircle2 },
            ].map(col => {
              const Icon = col.icon
              const items = grouped[col.key] || []
              return (
                <div key={col.key} className="bg-slate-100/70 rounded-xl p-3 min-h-[400px]">
                  <div className="flex items-center justify-between mb-3 px-2">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-600"/>
                      <span className="font-semibold text-sm">{col.title}</span>
                    </div>
                    <Badge variant="secondary" className="bg-white">{items.length}</Badge>
                  </div>
                  <div className="space-y-3">
                    {items.map(r => <RequestCard key={r._id} req={r} onClick={() => setDetailReq(r)} />)}
                    {items.length === 0 && <div className="text-center text-xs text-slate-400 py-8">No tasks</div>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <NewRequestDialog open={newOpen} onClose={() => setNewOpen(false)} onCreated={() => { setNewOpen(false); refresh() }} />
      {detailReq && <RequestDetailDialog req={detailReq} user={user} onClose={() => setDetailReq(null)} onChange={refresh} />}
    </div>
  )
}

function DashHeader({ user, onLogout }) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="container mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold tracking-tight">DesignGit</span>
          {user.role === 'admin' && <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 ml-2">Admin</Badge>}
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium">{user.name}</div>
            <div className="text-xs text-slate-500">{user.email}</div>
          </div>
          <Button variant="ghost" size="sm" onClick={onLogout}><LogOut className="w-4 h-4"/></Button>
        </div>
      </div>
    </header>
  )
}

function RequestCard({ req, onClick }) {
  const cat = CATEGORIES.find(c => c.id === req.category)
  const CatIcon = cat?.icon || Layers
  return (
    <div onClick={onClick} className="bg-white rounded-lg p-3 border border-slate-200 hover:border-violet-300 hover:shadow-md transition-all cursor-pointer">
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="font-medium text-sm leading-tight line-clamp-2">{req.title}</div>
        {req.priority === 'high' && <Badge variant="destructive" className="text-[10px] h-5 shrink-0">High</Badge>}
      </div>
      <p className="text-xs text-slate-500 line-clamp-2 mb-3">{req.description}</p>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 text-slate-500">
          <CatIcon className="w-3 h-3"/>
          <span className="capitalize">{req.category}</span>
        </div>
        {req.comments?.length > 0 && (
          <div className="flex items-center gap-1 text-slate-500">
            <MessageSquare className="w-3 h-3"/>
            <span>{req.comments.length}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function NewRequestDialog({ open, onClose, onCreated }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('design')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('normal')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!title || !description) { toast.error('Fill all fields'); return }
    setLoading(true)
    try {
      await api('requests', { method: 'POST', body: JSON.stringify({ title, category, description, priority }) })
      toast.success('Request submitted! Added to queue.')
      setTitle(''); setDescription(''); setCategory('design'); setPriority('normal')
      onCreated()
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New request</DialogTitle>
          <DialogDescription>Submit a request — we'll add it to your queue.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Design Shopify product page" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe what you need. Add reference links, brand guidelines, deadlines…" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={loading} className="bg-violet-600 hover:bg-violet-700">{loading ? <Loader2 className="w-4 h-4 animate-spin"/> : 'Submit request'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RequestDetailDialog({ req, user, onClose, onChange }) {
  const [comment, setComment] = useState('')
  const [reqData, setReqData] = useState(req)
  const cat = CATEGORIES.find(c => c.id === reqData.category)
  const meta = STATUS_META[reqData.status] || STATUS_META.queue

  const refreshReq = async () => {
    // Re-fetch the request from list
    if (user.role === 'admin') {
      const data = await api('admin/requests')
      const found = data.requests.find(r => r._id === reqData._id)
      if (found) setReqData(found)
    } else {
      const data = await api('requests')
      const found = data.requests.find(r => r._id === reqData._id)
      if (found) setReqData(found)
    }
  }

  const sendComment = async () => {
    if (!comment.trim()) return
    try {
      await api('requests/' + reqData._id + '/comment', { method: 'POST', body: JSON.stringify({ message: comment }) })
      setComment('')
      await refreshReq()
    } catch (e) { toast.error(e.message) }
  }

  const requestRevision = async () => {
    try {
      await api('requests/' + reqData._id + '/revision', { method: 'POST' })
      toast.success('Revision requested')
      await refreshReq()
      onChange()
    } catch (e) { toast.error(e.message) }
  }

  const approve = async () => {
    try {
      await api('requests/' + reqData._id + '/approve', { method: 'POST' })
      toast.success('Approved! Next task promoted from queue.')
      onChange()
      onClose()
    } catch (e) { toast.error(e.message) }
  }

  const adminSetStatus = async (status) => {
    try {
      await api('admin/requests/' + reqData._id + '/status', { method: 'POST', body: JSON.stringify({ status }) })
      toast.success('Status updated')
      await refreshReq()
      onChange()
    } catch (e) { toast.error(e.message) }
  }

  const adminDeliver = async () => {
    try {
      await api('admin/requests/' + reqData._id + '/deliver', { method: 'POST', body: JSON.stringify({ files: [], note: 'Deliverable ready for review.' }) })
      toast.success('Marked as delivered')
      await refreshReq()
      onChange()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-xl">{reqData.title}</DialogTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className={meta.color}>{meta.label}</Badge>
                <Badge variant="outline" className="capitalize">{reqData.category}</Badge>
                {reqData.priority === 'high' && <Badge variant="destructive">High priority</Badge>}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-xs text-slate-500">Description</Label>
            <p className="text-sm mt-1 whitespace-pre-wrap">{reqData.description}</p>
          </div>

          {reqData.deliverables?.length > 0 && (
            <div>
              <Label className="text-xs text-slate-500">Deliverables</Label>
              <div className="mt-2 space-y-2">
                {reqData.deliverables.map(d => (
                  <div key={d.id} className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
                      <FileCheck2 className="w-4 h-4"/> Deliverable ready
                    </div>
                    <p className="text-xs text-emerald-700 mt-1">{d.note}</p>
                    <p className="text-xs text-emerald-600/70 mt-1">{new Date(d.deliveredAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {user.role === 'client' && reqData.status === 'delivered' && (
            <div className="flex gap-2 p-3 bg-slate-50 rounded-lg">
              <Button variant="outline" onClick={requestRevision}><RotateCcw className="w-4 h-4 mr-2"/>Request revision</Button>
              <Button onClick={approve} className="bg-emerald-600 hover:bg-emerald-700"><CheckCircle2 className="w-4 h-4 mr-2"/>Approve & complete</Button>
            </div>
          )}

          {user.role === 'admin' && (
            <div className="flex flex-wrap gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <span className="text-xs font-semibold text-amber-800 w-full">Admin actions:</span>
              {reqData.status === 'queue' && <Button size="sm" variant="outline" onClick={() => adminSetStatus('in_progress')}>Start working</Button>}
              {reqData.status === 'in_progress' && <Button size="sm" variant="outline" onClick={adminDeliver}>Mark delivered</Button>}
              {reqData.status !== 'completed' && <Button size="sm" variant="outline" onClick={() => adminSetStatus('completed')}>Force complete</Button>}
            </div>
          )}

          {/* Comments */}
          <div>
            <Label className="text-xs text-slate-500">Activity & comments</Label>
            <div className="mt-2 space-y-3 max-h-64 overflow-y-auto">
              {(reqData.comments || []).map(c => (
                <div key={c.id} className="flex gap-3">
                  <div className={"w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 " + (c.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-violet-100 text-violet-700')}>
                    {c.author?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-lg p-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold">{c.author}</span>
                      <span className="text-slate-400">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm mt-1">{c.message}</p>
                  </div>
                </div>
              ))}
              {(!reqData.comments || reqData.comments.length === 0) && <p className="text-xs text-slate-400 text-center py-4">No comments yet</p>}
            </div>
            <div className="flex gap-2 mt-3">
              <Input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment…" onKeyDown={e => { if (e.key === 'Enter') sendComment() }} />
              <Button onClick={sendComment} className="bg-violet-600 hover:bg-violet-700"><Send className="w-4 h-4"/></Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null)
  const [allReqs, setAllReqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [detailReq, setDetailReq] = useState(null)

  const refresh = async () => {
    try {
      const [s, r] = await Promise.all([api('admin/stats'), api('admin/requests')])
      setStats(s)
      setAllReqs(r.requests)
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { refresh() }, [])

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-violet-600"/></div>

  return (
    <div className="min-h-screen bg-slate-50">
      <DashHeader user={user} onLogout={onLogout} />
      <div className="container mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold mb-6">Admin dashboard</h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card><CardContent className="pt-6"><div className="text-sm text-slate-500">MRR</div><div className="text-2xl font-bold mt-1">{fmtINR(stats.mrr)}</div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="text-sm text-slate-500">ARR</div><div className="text-2xl font-bold mt-1">{fmtINR(stats.arr)}</div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="text-sm text-slate-500">Active subs</div><div className="text-2xl font-bold mt-1">{stats.activeSubscribers}</div><div className="text-xs text-slate-500 mt-1">of {stats.totalClients} clients</div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="text-sm text-slate-500">Total requests</div><div className="text-2xl font-bold mt-1">{stats.totalRequests}</div></CardContent></Card>
        </div>

        <Tabs defaultValue="requests">
          <TabsList>
            <TabsTrigger value="requests">All requests</TabsTrigger>
            <TabsTrigger value="breakdown">Status breakdown</TabsTrigger>
          </TabsList>
          <TabsContent value="requests" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-200">
                  {allReqs.length === 0 && <div className="p-8 text-center text-slate-500">No requests yet</div>}
                  {allReqs.map(r => {
                    const meta = STATUS_META[r.status] || STATUS_META.queue
                    return (
                      <div key={r._id} onClick={() => setDetailReq(r)} className="p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium">{r.title}</div>
                          <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                            <Users className="w-3 h-3"/> {r.client?.name || 'Unknown'} ·
                            <span className="capitalize">{r.category}</span> ·
                            <Clock className="w-3 h-3"/> {new Date(r.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <Badge variant="outline" className={meta.color}>{meta.label}</Badge>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="breakdown" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {Object.entries(STATUS_META).map(([k, m]) => (
                    <div key={k} className="text-center p-4 rounded-lg border border-slate-200">
                      <div className="text-3xl font-bold">{stats.requestsByStatus[k] || 0}</div>
                      <div className="text-xs text-slate-500 mt-1">{m.label}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      {detailReq && <RequestDetailDialog req={detailReq} user={user} onClose={() => setDetailReq(null)} onChange={refresh} />}
    </div>
  )
}

export default App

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
import { Sparkles, Zap, Crown, CheckCircle2, Layers, Code2, TrendingUp, Palette, Pause, Play, LogOut, Plus, MessageSquare, FileCheck2, RotateCcw, Inbox, Loader2, Send, ArrowRight, Star, Clock, Users, Smile, Lock, Maximize2, Fingerprint, ChevronDown, Phone, Bell, Paperclip, X, FileText, Image as ImageIcon, Download } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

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
    // Handle OAuth redirect with ?token=...
    const url = new URL(window.location.href)
    const oauthToken = url.searchParams.get('token')
    const oauthError = url.searchParams.get('oauth_error')
    if (oauthError) {
      toast.error('Google sign-in failed: ' + oauthError)
      url.searchParams.delete('oauth_error')
      window.history.replaceState({}, '', url.toString())
    }
    if (oauthToken) {
      localStorage.setItem('dg_token', oauthToken)
      url.searchParams.delete('token')
      window.history.replaceState({}, '', url.toString())
    }

    const token = localStorage.getItem('dg_token')
    if (!token) { setLoading(false); return }
    api('me')
      .then(d => {
        setUser(d.user)
        setView(d.user.role === 'admin' ? 'admin' : 'dashboard')
        if (oauthToken) toast.success('Welcome, ' + d.user.name + '!')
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
    return <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FBE9DB' }}><Loader2 className="w-8 h-8 animate-spin text-black" /></div>
  }

  if (view === 'auth') return <AuthView mode={authMode} setMode={setAuthMode} onAuth={(u, token) => { localStorage.setItem('dg_token', token); setUser(u); setView(u.role === 'admin' ? 'admin' : 'dashboard') }} onBack={() => setView('landing')} />
  if (view === 'dashboard' && user) return <ClientDashboard user={user} setUser={setUser} onLogout={logout} />
  if (view === 'admin' && user) return <AdminDashboard user={user} onLogout={logout} />

  return <Landing onGetStarted={() => { setAuthMode('signup'); setView('auth') }} onLogin={() => { setAuthMode('login'); setView('auth') }} />
}

function Landing({ onGetStarted, onLogin }) {
  const middlePlan = PLANS[1] // Growth - featured

  const requestTags = [
    'Social Media','Landing pages','WordPress','Shopify','Branding','SEO audits',
    'UI/UX design','Email','Display ads','Logos','Presentations','Marketing automation',
  ]

  const benefits = [
    { icon: Inbox, t: 'Design board', d: 'Manage your request queue with a clean Kanban board.' },
    { icon: Lock, t: 'Fixed monthly rate', d: 'No surprises. Pay the same flat price every month.' },
    { icon: Zap, t: 'Fast delivery', d: 'Get your deliverables one at a time, in just 48 hours on average.' },
    { icon: Star, t: 'Top-notch quality', d: 'Senior-level design, dev and growth talent on tap.' },
    { icon: Maximize2, t: 'Flexible & scalable', d: 'Scale up or down as needed. Pause or cancel anytime.' },
    { icon: Fingerprint, t: 'Unique & all yours', d: 'Every deliverable is made just for you and is 100% yours.' },
  ]

  const faqs = [
    { q: 'How fast will I receive my work?', a: 'On average, most requests are completed in 48 hours. Larger requests are broken down and delivered iteratively every 24–48 hours.' },
    { q: 'How does onboarding work?', a: 'Subscribe to a plan and we instantly create your design board. You can start submitting requests immediately — no calls, no contracts.' },
    { q: 'Is there a limit to how many requests I can make?', a: 'Nope. Add as many requests as you’d like to your queue — we’ll deliver them based on your plan’s active-task slots.' },
    { q: 'How does the pause feature work?', a: "Billing cycles are 30 days. Pause anytime — say you've used 12 days, we'll save the remaining 18 for whenever you need them next." },
    { q: 'What if I don’t like the work?', a: "No worries — we'll keep revising until you're 100% happy. Unlimited revisions on every plan." },
    { q: 'Can I cancel anytime?', a: 'Absolutely. Cancel anytime from your dashboard. No contracts, no commitment.' },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FBE9DB' }}>
      {/* Nav */}
      <nav className="sticky top-0 z-40 backdrop-blur-md" style={{ backgroundColor: 'rgba(251, 233, 219, 0.85)' }}>
        <div className="container mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-black">DesignGit</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onLogin} className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full hover:bg-black/5 text-black font-medium text-sm transition">Login</button>
            <button onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })} className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full hover:bg-black/5 text-black font-medium text-sm transition">See pricing</button>
            <button onClick={onGetStarted} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black hover:bg-neutral-800 text-white font-medium text-sm transition">
              <Phone className="w-3.5 h-3.5"/> Get started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto px-6 pt-16 md:pt-24 pb-20">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-[56px] md:text-[96px] leading-[0.95] font-extrabold tracking-[-0.04em] text-black">
            Design subscriptions for everyone
          </h1>
          <p className="text-xl md:text-2xl text-black/70 mt-7 font-medium">Pause or cancel anytime.</p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button onClick={onGetStarted} className="group inline-flex items-center gap-3 bg-black hover:bg-neutral-800 text-white pl-6 pr-2 py-2 rounded-full text-base font-medium transition">
              Start today
              <span className="inline-flex items-center gap-2 bg-white text-black rounded-full pl-3 pr-4 py-2 font-semibold">
                Join <Smile className="w-4 h-4"/>
              </span>
            </button>
            <button onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-neutral-100 text-black font-medium text-base transition border border-black/10">
              See pricing <ArrowRight className="w-4 h-4"/>
            </button>
          </div>

          <p className="mt-10 text-black/60 text-base">DesignGit</p>
          <p className="text-3xl md:text-4xl font-extrabold tracking-tight text-black mt-1">One subscription to rule them all.</p>
        </div>
      </section>

      {/* Floating mini-cards strip */}
      <section className="container mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          <div className="bg-black text-white rounded-3xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center"><Phone className="w-5 h-5"/></div>
            <div>
              <div className="font-semibold">Book a 15-min intro</div>
              <div className="text-white/60 text-sm">Schedule now →</div>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-6 flex items-center gap-4 border border-black/5">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center"><FileCheck2 className="w-5 h-5 text-emerald-700"/></div>
            <div>
              <div className="font-semibold text-black">Avg. 48h delivery</div>
              <div className="text-black/60 text-sm">Across every request</div>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-6 flex items-center gap-4 border border-black/5">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center"><Pause className="w-5 h-5 text-amber-700"/></div>
            <div>
              <div className="font-semibold text-black">Pause or cancel</div>
              <div className="text-black/60 text-sm">Anytime, no questions</div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-black max-w-4xl">
          The way design should've been done in the first place.
        </h2>

        <div className="grid md:grid-cols-3 gap-6 mt-16">
          {/* Subscribe */}
          <div className="bg-white rounded-3xl p-8 border border-black/5">
            <div className="aspect-[4/3] rounded-2xl mb-6 flex items-center justify-center" style={{ backgroundColor: '#F4D7C2' }}>
              <div className="bg-white rounded-2xl shadow-lg p-4 w-3/4">
                <div className="text-xs text-black/50 mb-1">Plan</div>
                <div className="font-bold text-black">Growth</div>
                <div className="text-2xl font-extrabold text-black mt-2">{fmtINR(49999)}<span className="text-sm font-medium text-black/50">/mo</span></div>
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium bg-black text-white rounded-full px-3 py-1.5">Active <Smile className="w-3 h-3"/></div>
              </div>
            </div>
            <h3 className="text-2xl font-extrabold tracking-tight text-black">Subscribe</h3>
            <p className="text-black/60 mt-2">Subscribe to a plan and request as many designs, dev tasks or growth wins as you'd like.</p>
          </div>

          {/* Request */}
          <div className="bg-white rounded-3xl p-8 border border-black/5">
            <div className="aspect-[4/3] rounded-2xl mb-6 p-5 overflow-hidden flex flex-wrap content-center justify-center gap-2" style={{ backgroundColor: '#E8D5F2' }}>
              {requestTags.map((t, i) => (
                <span key={t} className={`text-xs font-medium px-3 py-1.5 rounded-full ${i % 2 ? 'bg-black text-white' : 'bg-white text-black border border-black/10'}`}>{t}</span>
              ))}
            </div>
            <h3 className="text-2xl font-extrabold tracking-tight text-black">Request</h3>
            <p className="text-black/60 mt-2">Request whatever you'd like, from landing pages to logos to SEO audits to marketing automation.</p>
          </div>

          {/* Receive */}
          <div className="bg-white rounded-3xl p-8 border border-black/5">
            <div className="aspect-[4/3] rounded-2xl mb-6 flex items-center justify-center relative overflow-hidden" style={{ backgroundColor: '#FFE8A3' }}>
              <div className="w-32 h-32 rounded-full bg-black flex items-center justify-center">
                <Smile className="w-20 h-20 text-yellow-300" strokeWidth={1.5} />
              </div>
              <div className="absolute top-4 right-4 bg-white rounded-full px-3 py-1.5 text-xs font-bold shadow-md">48h ⚡</div>
            </div>
            <h3 className="text-2xl font-extrabold tracking-tight text-black">Receive</h3>
            <p className="text-black/60 mt-2">Receive your deliverable within two business days on average. Approve, iterate, repeat.</p>
          </div>
        </div>
      </section>

      {/* Membership benefits */}
      <section className="container mx-auto px-6 py-20">
        <div className="mb-12">
          <div className="text-sm tracking-widest font-bold text-black/50 mb-3">MEMBERSHIP BENEFITS</div>
          <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-black max-w-4xl">
            It's "you'll never go back" <span className="italic">better</span>.
          </h2>
          <p className="text-black/60 text-lg max-w-2xl mt-5">
            DesignGit replaces unreliable freelancers and expensive agencies with one flat monthly fee — and a queue that actually moves.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {benefits.map((b, i) => {
            const Icon = b.icon
            return (
              <div key={i} className="bg-white rounded-3xl p-7 border border-black/5">
                <div className="w-12 h-12 rounded-2xl bg-black flex items-center justify-center mb-5">
                  <Icon className="w-6 h-6 text-white"/>
                </div>
                <h3 className="font-extrabold text-xl text-black mb-2">{b.t}</h3>
                <p className="text-black/60">{b.d}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Services covered */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-black max-w-4xl">
          Apps, websites, logos & more.
        </h2>
        <p className="text-black/60 text-lg mt-4">All the things you need under one roof.</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mt-12">
          {CATEGORIES.map(c => {
            const Icon = c.icon
            return (
              <div key={c.id} className="bg-white rounded-3xl p-7 border border-black/5">
                <div className="w-12 h-12 rounded-2xl bg-black flex items-center justify-center mb-5">
                  <Icon className="w-6 h-6 text-white"/>
                </div>
                <h3 className="font-extrabold text-xl text-black mb-3">{c.label}</h3>
                <ul className="space-y-2 text-sm text-black/60">
                  {c.items.map(i => <li key={i} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-black shrink-0 mt-0.5"/>{i}</li>)}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {/* Pricing - DesignJoy-style centered cards */}
      <section id="pricing" className="container mx-auto px-6 py-24">
        <div className="text-center mb-14">
          <div className="text-sm tracking-widest font-bold text-black/50 mb-3">PRICING</div>
          <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-black max-w-3xl mx-auto">
            One subscription, endless possibilities.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {PLANS.map(p => {
            const Icon = p.icon
            const isPopular = p.popular
            return (
              <div key={p.id} className={"relative rounded-3xl p-8 " + (isPopular ? 'bg-black text-white scale-[1.02] shadow-2xl' : 'bg-white text-black border border-black/5')}>
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-300 text-black text-xs font-bold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </div>
                )}
                <div className={"w-12 h-12 rounded-2xl flex items-center justify-center mb-6 " + (isPopular ? 'bg-white/10' : 'bg-black')}>
                  <Icon className={"w-6 h-6 " + (isPopular ? 'text-white' : 'text-white')}/>
                </div>
                <div className={"text-xs font-bold tracking-widest mb-2 " + (isPopular ? 'text-white/60' : 'text-black/50')}>
                  PAUSE OR CANCEL ANYTIME
                </div>
                <div className="text-2xl font-extrabold tracking-tight mb-1">{p.name}</div>
                <div className="flex items-baseline gap-1 mb-1 mt-4">
                  <span className="text-5xl font-extrabold tracking-tight">{fmtINR(p.price)}</span>
                </div>
                <div className={"text-sm mb-6 " + (isPopular ? 'text-white/60' : 'text-black/50')}>/month, billed monthly</div>
                <ul className="space-y-3 mb-8">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className={"w-5 h-5 shrink-0 mt-0.5 " + (isPopular ? 'text-yellow-300' : 'text-black')}/>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={onGetStarted}
                  className={"group w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition " + (isPopular ? 'bg-yellow-300 hover:bg-yellow-200 text-black' : 'bg-black hover:bg-neutral-800 text-white')}
                >
                  <Smile className="w-4 h-4"/> Join today
                </button>
              </div>
            )
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-5 max-w-3xl mx-auto mt-10">
          <div className="bg-white rounded-3xl p-6 border border-black/5 flex items-start gap-4">
            <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center shrink-0"><Pause className="w-5 h-5 text-white"/></div>
            <div>
              <div className="font-bold text-black">Pause anytime</div>
              <div className="text-sm text-black/60 mt-1">Temporarily pause your subscription, no sweat. Your remaining days are saved.</div>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-6 border border-black/5 flex items-start gap-4">
            <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center shrink-0"><CheckCircle2 className="w-5 h-5 text-white"/></div>
            <div>
              <div className="font-bold text-black">Try it for a week</div>
              <div className="text-sm text-black/60 mt-1">Not loving it after the first week? Get a refund, no questions asked.</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-black mb-10">
          Frequently asked questions
        </h2>
        <div className="bg-white rounded-3xl border border-black/5 max-w-3xl">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={'item-' + i} className="border-b border-black/5 last:border-0 px-6">
                <AccordionTrigger className="text-left font-bold text-black text-base hover:no-underline py-5">{f.q}</AccordionTrigger>
                <AccordionContent className="text-black/70 pb-5">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-6 pb-24">
        <div className="bg-black rounded-3xl p-10 md:p-16 text-center">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white max-w-2xl mx-auto">
            Ready for design & dev that actually ships?
          </h2>
          <p className="text-white/60 mt-4 text-lg">Start your subscription in under a minute. Pause anytime.</p>
          <button onClick={onGetStarted} className="mt-8 inline-flex items-center gap-3 bg-yellow-300 hover:bg-yellow-200 text-black pl-6 pr-2 py-2 rounded-full text-base font-semibold transition">
            Start today
            <span className="inline-flex items-center gap-2 bg-black text-white rounded-full pl-3 pr-4 py-2 font-semibold">
              Join <Smile className="w-4 h-4"/>
            </span>
          </button>
        </div>
      </section>

      <footer className="container mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-black/60">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-black flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-black">DesignGit</span>
        </div>
        <p>© 2025 DesignGit. Unlimited design & dev on subscription.</p>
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
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: '#FBE9DB' }}>
      <div className="w-full max-w-md">
        <div onClick={onBack} className="flex items-center gap-2 mb-8 cursor-pointer">
          <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-black">DesignGit</span>
        </div>
        <div className="bg-white rounded-3xl p-8 border border-black/5 shadow-sm">
          <h1 className="text-3xl font-extrabold tracking-tight text-black">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-black/60 mt-2 mb-6">{mode === 'signup' ? 'Start your subscription in seconds.' : 'Login to your dashboard.'}</p>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <Label className="text-black font-medium">Full name</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Jane Doe" required className="rounded-xl h-11 border-black/10 focus-visible:ring-yellow-300" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-black font-medium">Email</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required className="rounded-xl h-11 border-black/10 focus-visible:ring-yellow-300" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-black font-medium">Password</Label>
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required className="rounded-xl h-11 border-black/10 focus-visible:ring-yellow-300" />
            </div>
            <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-2 bg-black hover:bg-neutral-800 text-white rounded-full h-12 font-semibold transition disabled:opacity-60">
              {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : (<>
                {mode === 'signup' ? 'Create account' : 'Login'} <Smile className="w-4 h-4"/>
              </>)}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-black/10"/>
            <span className="text-xs font-medium text-black/40 uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-black/10"/>
          </div>

          <button
            type="button"
            onClick={() => { window.location.href = '/api/auth/google/login' }}
            className="w-full inline-flex items-center justify-center gap-3 bg-white hover:bg-neutral-50 text-black border border-black/15 rounded-full h-12 font-semibold transition"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>
          <div className="text-center text-sm text-black/70 mt-5">
            {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
            <button onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')} className="text-black font-bold underline underline-offset-4 decoration-yellow-400 decoration-4">
              {mode === 'signup' ? 'Login' : 'Sign up'}
            </button>
          </div>
          <div className="mt-6 p-4 bg-yellow-50 rounded-2xl text-xs text-black/70 border border-yellow-200">
            <div className="font-bold text-black mb-1 flex items-center gap-1.5"><Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400"/> Try the admin panel:</div>
            <div>Email: <span className="font-mono font-semibold">admin@designgit.com</span></div>
            <div>Password: <span className="font-mono font-semibold">admin123</span></div>
          </div>
        </div>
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
      <div className="min-h-screen" style={{ backgroundColor: '#FBE9DB' }}>
        <DashHeader user={user} onLogout={onLogout} onOpenRequest={() => {}} />
        <div className="container mx-auto px-6 py-12">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="text-sm tracking-widest font-bold text-black/50 mb-3">CHOOSE A PLAN</div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-black mb-4">
              Pick your plan to get started
            </h1>
            <p className="text-black/60 text-lg">Submit unlimited requests. Pause or cancel anytime.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PLANS.map(p => {
              const Icon = p.icon
              const isPopular = p.popular
              return (
                <div key={p.id} className={"relative rounded-3xl p-8 " + (isPopular ? 'bg-black text-white scale-[1.02] shadow-2xl' : 'bg-white text-black border border-black/5')}>
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-300 text-black text-xs font-bold px-3 py-1 rounded-full">
                      MOST POPULAR
                    </div>
                  )}
                  <div className={"w-12 h-12 rounded-2xl flex items-center justify-center mb-6 " + (isPopular ? 'bg-white/10' : 'bg-black')}>
                    <Icon className="w-6 h-6 text-white"/>
                  </div>
                  <div className={"text-xs font-bold tracking-widest mb-2 " + (isPopular ? 'text-white/60' : 'text-black/50')}>
                    PAUSE OR CANCEL ANYTIME
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight mb-1">{p.name}</div>
                  <div className="flex items-baseline gap-1 mb-1 mt-4">
                    <span className="text-5xl font-extrabold tracking-tight">{fmtINR(p.price)}</span>
                  </div>
                  <div className={"text-sm mb-6 " + (isPopular ? 'text-white/60' : 'text-black/50')}>/month</div>
                  <ul className="space-y-3 mb-8">
                    {p.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className={"w-5 h-5 shrink-0 mt-0.5 " + (isPopular ? 'text-yellow-300' : 'text-black')}/>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => subscribe(p.id)}
                    className={"group w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition " + (isPopular ? 'bg-yellow-300 hover:bg-yellow-200 text-black' : 'bg-black hover:bg-neutral-800 text-white')}
                  >
                    <Smile className="w-4 h-4"/> Subscribe
                  </button>
                </div>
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
    <div className="min-h-screen" style={{ backgroundColor: '#FBE9DB' }}>
      <DashHeader user={user} onLogout={onLogout} onOpenRequest={(rid) => {
        const r = requests.find(x => x._id === rid)
        if (r) setDetailReq(r)
      }} />
      <div className="container mx-auto px-6 py-8">
        {/* Overview cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-3xl p-5 border border-black/5">
            <div className="text-xs font-bold tracking-widest text-black/50 uppercase">Current plan</div>
            <div className="text-2xl font-extrabold capitalize mt-2 text-black">{user.plan}</div>
            <div className="mt-2">
              <span className={"inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full " + (user.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>
                <span className={"w-1.5 h-1.5 rounded-full " + (user.status === 'active' ? 'bg-emerald-600' : 'bg-amber-600')}/>
                {user.status}
              </span>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-black/5">
            <div className="text-xs font-bold tracking-widest text-black/50 uppercase">Active tasks</div>
            <div className="text-2xl font-extrabold mt-2 text-black">{activeCount}<span className="text-base text-black/30 font-bold"> / {planInfo?.activeTasks}</span></div>
            <div className="text-xs text-black/50 mt-2">Queue auto-fills</div>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-black/5">
            <div className="text-xs font-bold tracking-widest text-black/50 uppercase">In queue</div>
            <div className="text-2xl font-extrabold mt-2 text-black">{queueCount}</div>
            <div className="text-xs text-black/50 mt-2">Waiting to start</div>
          </div>
          <div className="bg-black text-white rounded-3xl p-5 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-yellow-300/20"/>
            <div className="text-xs font-bold tracking-widest text-white/60 uppercase relative">Completed</div>
            <div className="text-2xl font-extrabold mt-2 relative">{completedCount}</div>
            <div className="text-xs text-white/60 mt-2 relative">All time 🎉</div>
          </div>
        </div>

        {/* Actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-black">Your request board</h1>
            <p className="text-black/60 text-base mt-1">Submit unlimited requests — we work on <strong>{planInfo?.activeTasks}</strong> at a time.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {user.status === 'active' ? (
              <button onClick={pauseSub} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-neutral-100 text-black font-semibold text-sm border border-black/10 transition">
                <Pause className="w-4 h-4"/> Pause
              </button>
            ) : user.status === 'paused' ? (
              <button onClick={resumeSub} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-yellow-300 hover:bg-yellow-200 text-black font-semibold text-sm transition">
                <Play className="w-4 h-4"/> Resume ({user.pauseRemainingDays}d left)
              </button>
            ) : null}
            <button
              onClick={() => setNewOpen(true)}
              disabled={user.status !== 'active'}
              className="group inline-flex items-center gap-2 bg-black hover:bg-neutral-800 text-white pl-5 pr-2 py-2 rounded-full text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              New request
              <span className="inline-flex items-center gap-1 bg-white text-black rounded-full pl-2.5 pr-3 py-1.5 font-bold">
                <Plus className="w-3.5 h-3.5"/>
              </span>
            </button>
          </div>
        </div>

        {user.status === 'paused' && (
          <div className="bg-yellow-100 border border-yellow-300 rounded-3xl p-5 mb-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center shrink-0"><Pause className="w-5 h-5 text-yellow-300"/></div>
            <div className="text-black">
              <span className="font-bold">Your subscription is paused.</span>{' '}
              <span>You have <strong>{user.pauseRemainingDays} days</strong> remaining when you resume.</span>
            </div>
          </div>
        )}

        {/* Kanban */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-black"/></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { key: 'queue', title: 'Queue', icon: Inbox, bg: 'bg-white' },
              { key: 'in_progress', title: 'In Progress', icon: Zap, bg: 'bg-yellow-100' },
              { key: 'delivered', title: 'Delivered', icon: FileCheck2, bg: 'bg-white' },
              { key: 'completed', title: 'Completed', icon: CheckCircle2, bg: 'bg-white' },
            ].map(col => {
              const Icon = col.icon
              const items = grouped[col.key] || []
              return (
                <div key={col.key} className={"rounded-3xl p-4 min-h-[440px] border border-black/5 " + col.bg}>
                  <div className="flex items-center justify-between mb-4 px-1">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-black flex items-center justify-center">
                        <Icon className="w-3.5 h-3.5 text-white"/>
                      </div>
                      <span className="font-extrabold text-sm text-black">{col.title}</span>
                    </div>
                    <span className="text-xs font-bold bg-black text-white rounded-full px-2 py-0.5">{items.length}</span>
                  </div>
                  <div className="space-y-3">
                    {items.map(r => <RequestCard key={r._id} req={r} onClick={() => setDetailReq(r)} />)}
                    {items.length === 0 && <div className="text-center text-xs text-black/30 py-10 font-medium">No tasks</div>}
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

function NotificationBell({ user, onOpenRequest }) {
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)

  const load = async () => {
    try {
      const data = await api('notifications')
      setItems(data.notifications || [])
      setUnread(data.unread || 0)
    } catch (e) { /* ignore polling errors */ }
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 12000)
    return () => clearInterval(id)
  }, [])

  const markRead = async (n) => {
    if (!n.read) {
      await api(`notifications/${n._id}/read`, { method: 'POST' }).catch(() => {})
      setItems(prev => prev.map(x => x._id === n._id ? { ...x, read: true } : x))
      setUnread(u => Math.max(0, u - 1))
    }
    if (n.requestId && onOpenRequest) {
      onOpenRequest(n.requestId)
      setOpen(false)
    }
  }

  const markAllRead = async () => {
    await api('notifications/read-all', { method: 'POST' }).catch(() => {})
    setItems(prev => prev.map(x => ({ ...x, read: true })))
    setUnread(0)
  }

  const fmtTime = (iso) => {
    const d = new Date(iso)
    const diff = (Date.now() - d.getTime()) / 1000
    if (diff < 60) return 'just now'
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago'
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago'
    return Math.floor(diff / 86400) + 'd ago'
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-white hover:bg-neutral-100 border border-black/10 transition">
          <Bell className="w-4 h-4 text-black"/>
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-yellow-300 text-black text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0 rounded-2xl border-black/5 shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/5">
          <div className="font-extrabold text-black">Notifications</div>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs font-bold text-black/60 hover:text-black">Mark all read</button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-black/5">
          {items.length === 0 && (
            <div className="p-8 text-center text-black/40 text-sm">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-30"/>
              No notifications yet
            </div>
          )}
          {items.map(n => (
            <button
              key={n._id}
              onClick={() => markRead(n)}
              className={"w-full text-left p-4 hover:bg-neutral-50 transition flex gap-3 " + (n.read ? '' : 'bg-yellow-50/60')}
            >
              {!n.read && <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0 mt-1.5"/>}
              {n.read && <span className="w-2 h-2 shrink-0 mt-1.5"/>}
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-black">{n.title}</div>
                <div className="text-xs text-black/60 mt-0.5 line-clamp-2">{n.message}</div>
                <div className="text-[10px] text-black/40 mt-1 font-medium uppercase tracking-wider">{fmtTime(n.createdAt)}</div>
              </div>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function DashHeader({ user, onLogout, onOpenRequest }) {
  return (
    <header className="border-b border-black/5" style={{ backgroundColor: 'rgba(251, 233, 219, 0.85)' }}>
      <div className="container mx-auto px-6 py-4 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold tracking-tight text-black text-lg">DesignGit</span>
          {user.role === 'admin' && <span className="ml-2 inline-flex items-center text-xs font-bold bg-yellow-300 text-black px-2.5 py-1 rounded-full">ADMIN</span>}
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell user={user} onOpenRequest={onOpenRequest} />
          <div className="text-right hidden sm:block">
            <div className="text-sm font-bold text-black">{user.name}</div>
            <div className="text-xs text-black/50">{user.email}</div>
          </div>
          <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
            {user.name?.[0]?.toUpperCase()}
          </div>
          <button onClick={onLogout} className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white hover:bg-neutral-100 border border-black/10 transition">
            <LogOut className="w-4 h-4 text-black"/>
          </button>
        </div>
      </div>
    </header>
  )
}

function RequestCard({ req, onClick }) {
  const cat = CATEGORIES.find(c => c.id === req.category)
  const CatIcon = cat?.icon || Layers
  return (
    <div onClick={onClick} className="bg-white rounded-2xl p-4 border border-black/5 hover:border-black/20 hover:shadow-md transition-all cursor-pointer">
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="font-bold text-sm leading-tight line-clamp-2 text-black">{req.title}</div>
        {req.priority === 'high' && <span className="text-[10px] font-bold bg-black text-yellow-300 px-2 py-0.5 rounded-full shrink-0">HIGH</span>}
      </div>
      <p className="text-xs text-black/60 line-clamp-2 mb-3">{req.description}</p>
      <div className="flex items-center justify-between text-xs">
        <div className="inline-flex items-center gap-1 bg-neutral-100 text-black/70 rounded-full px-2 py-1 font-medium">
          <CatIcon className="w-3 h-3"/>
          <span className="capitalize">{req.category}</span>
        </div>
        <div className="flex items-center gap-2">
          {req.attachments?.length > 0 && (
            <div className="flex items-center gap-1 text-black/50 font-medium">
              <Paperclip className="w-3 h-3"/>
              <span>{req.attachments.length}</span>
            </div>
          )}
          {req.comments?.length > 0 && (
            <div className="flex items-center gap-1 text-black/50 font-medium">
              <MessageSquare className="w-3 h-3"/>
              <span>{req.comments.length}</span>
            </div>
          )}
        </div>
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
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState(null)
  const [attachments, setAttachments] = useState([])

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    if (attachments.length + files.length > 5) {
      toast.error('Max 5 files per request')
      return
    }
    const out = []
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} is too large (max 5MB)`)
        continue
      }
      const data = await new Promise((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(r.result)
        r.onerror = reject
        r.readAsDataURL(f)
      })
      out.push({ id: Math.random().toString(36).slice(2), name: f.name, type: f.type, size: f.size, data })
    }
    setAttachments(prev => [...prev, ...out])
  }
  const removeFile = (id) => setAttachments(prev => prev.filter(a => a.id !== id))

  const expandWithAI = async () => {
    if (!title || !description) { toast.error('Add a title and a short brief first'); return }
    setAiLoading(true)
    setAiResult(null)
    try {
      const data = await api('ai/expand-request', { method: 'POST', body: JSON.stringify({ title, description, category }) })
      setAiResult(data)
      toast.success('AI expanded your brief ✨')
    } catch (e) { toast.error(e.message) } finally { setAiLoading(false) }
  }

  const applyAI = () => {
    if (!aiResult) return
    if (aiResult.suggestedTitle) setTitle(aiResult.suggestedTitle)
    const enhanced = [
      aiResult.summary,
      '',
      'SCOPE:',
      ...aiResult.scope.map(s => '• ' + s),
      '',
      'DELIVERABLES:',
      ...aiResult.deliverables.map(s => '• ' + s),
      '',
      'REQUIRED ASSETS:',
      ...aiResult.requiredAssets.map(s => '• ' + s),
      '',
      `Estimated effort: ${aiResult.estimatedDays} day${aiResult.estimatedDays > 1 ? 's' : ''}`,
    ].join('\n')
    setDescription(enhanced)
    toast.success('Applied to your request')
  }

  const reset = () => {
    setTitle(''); setDescription(''); setCategory('design'); setPriority('normal'); setAiResult(null); setAttachments([])
  }

  const submit = async () => {
    if (!title || !description) { toast.error('Fill all fields'); return }
    setLoading(true)
    try {
      await api('requests', { method: 'POST', body: JSON.stringify({ title, category, description, priority, attachments }) })
      toast.success('Request submitted! Added to queue.')
      reset()
      onCreated()
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onClose() }}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold tracking-tight">New request</DialogTitle>
          <DialogDescription>Add a short brief — let AI expand it into proper scope.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="font-medium">Title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Design Shopify product page" className="rounded-xl h-11 border-black/10 focus-visible:ring-yellow-300" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="font-medium">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="rounded-xl h-11 border-black/10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="font-medium">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="rounded-xl h-11 border-black/10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="font-medium">Description / brief</Label>
              <button
                type="button"
                onClick={expandWithAI}
                disabled={aiLoading || !title || !description}
                className="group inline-flex items-center gap-2 bg-yellow-300 hover:bg-yellow-200 text-black rounded-full pl-3 pr-4 py-1.5 text-xs font-bold transition disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Sparkles className="w-3.5 h-3.5"/>}
                {aiLoading ? 'Thinking…' : 'Expand with AI'}
              </button>
            </div>
            <Textarea rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Type a short brief, e.g. 'Need a landing page for my organic honey brand. Should feel warm, premium, and convert visitors into buyers.'" className="rounded-xl border-black/10 focus-visible:ring-yellow-300" />
            <p className="text-xs text-black/50">Tip: write 1-2 sentences, then click <strong>Expand with AI</strong> to auto-generate full scope ✨</p>
          </div>

          {/* Attachments */}
          <div className="space-y-2">
            <Label className="font-medium">Attachments <span className="text-xs font-normal text-black/50">(optional · max 5 files, 5MB each)</span></Label>
            <label className="cursor-pointer flex items-center gap-3 rounded-xl border-2 border-dashed border-black/15 hover:border-black/40 hover:bg-yellow-50 p-4 transition">
              <div className="w-10 h-10 rounded-full bg-yellow-300 flex items-center justify-center shrink-0">
                <Paperclip className="w-4 h-4 text-black"/>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-black">Click to upload reference files</div>
                <div className="text-xs text-black/50">PNG, JPG, PDF, DOCX, ZIP, AI, PSD — anything goes</div>
              </div>
              <input type="file" multiple onChange={onFiles} className="hidden" accept="image/*,.pdf,.doc,.docx,.ai,.psd,.zip,.fig"/>
            </label>
            {attachments.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                {attachments.map(a => (
                  <div key={a.id} className="relative group rounded-xl border border-black/10 bg-white p-2 flex items-center gap-2">
                    {a.type?.startsWith('image/') ? (
                      <img src={a.data} alt={a.name} className="w-10 h-10 rounded-lg object-cover shrink-0"/>
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-black/60"/>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-black truncate">{a.name}</div>
                      <div className="text-[10px] text-black/50">{(a.size / 1024).toFixed(0)} KB</div>
                    </div>
                    <button type="button" onClick={() => removeFile(a.id)} className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center opacity-70 hover:opacity-100">
                      <X className="w-3 h-3"/>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {aiResult && (
            <div className="rounded-2xl border border-yellow-300 bg-yellow-50 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center"><Sparkles className="w-4 h-4 text-yellow-300"/></div>
                  <div>
                    <div className="font-bold text-black text-sm">AI-expanded brief</div>
                    <div className="text-xs text-black/60">Claude Sonnet 4.5 · ~{aiResult.estimatedDays} day{aiResult.estimatedDays > 1 ? 's' : ''}</div>
                  </div>
                </div>
                <button type="button" onClick={applyAI} className="inline-flex items-center gap-1.5 bg-black hover:bg-neutral-800 text-white rounded-full px-4 py-2 text-xs font-bold transition">
                  Use this <ArrowRight className="w-3.5 h-3.5"/>
                </button>
              </div>

              <div>
                <div className="text-xs font-bold tracking-wider text-black/50 uppercase mb-1">Suggested title</div>
                <div className="text-sm font-semibold text-black">{aiResult.suggestedTitle}</div>
              </div>
              <div>
                <div className="text-xs font-bold tracking-wider text-black/50 uppercase mb-1">Summary</div>
                <p className="text-sm text-black/80">{aiResult.summary}</p>
              </div>
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <div className="text-xs font-bold tracking-wider text-black/50 uppercase mb-1">Scope</div>
                  <ul className="text-xs space-y-1">
                    {aiResult.scope.map((s, i) => <li key={i} className="flex gap-1"><CheckCircle2 className="w-3 h-3 text-black mt-0.5 shrink-0"/><span>{s}</span></li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-bold tracking-wider text-black/50 uppercase mb-1">Deliverables</div>
                  <ul className="text-xs space-y-1">
                    {aiResult.deliverables.map((s, i) => <li key={i} className="flex gap-1"><FileCheck2 className="w-3 h-3 text-black mt-0.5 shrink-0"/><span>{s}</span></li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-bold tracking-wider text-black/50 uppercase mb-1">Required assets</div>
                  <ul className="text-xs space-y-1">
                    {aiResult.requiredAssets.map((s, i) => <li key={i} className="flex gap-1"><Layers className="w-3 h-3 text-black mt-0.5 shrink-0"/><span>{s}</span></li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="rounded-full">Cancel</Button>
          <button onClick={submit} disabled={loading} className="inline-flex items-center justify-center gap-2 bg-black hover:bg-neutral-800 text-white rounded-full px-6 h-10 font-semibold transition disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : (<>Submit request <Smile className="w-4 h-4"/></>)}
          </button>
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

          {reqData.attachments?.length > 0 && (
            <div>
              <Label className="text-xs text-slate-500">Attachments ({reqData.attachments.length})</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                {reqData.attachments.map(a => (
                  <a key={a.id} href={a.data} download={a.name} target="_blank" rel="noreferrer" className="group rounded-xl border border-black/10 bg-white hover:border-black/30 hover:shadow-md p-2 flex items-center gap-2 transition">
                    {a.type?.startsWith('image/') ? (
                      <img src={a.data} alt={a.name} className="w-12 h-12 rounded-lg object-cover shrink-0"/>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-black/70"/>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-black truncate">{a.name}</div>
                      <div className="text-[10px] text-black/50">{(a.size / 1024).toFixed(0)} KB</div>
                    </div>
                    <Download className="w-4 h-4 text-black/40 group-hover:text-black shrink-0"/>
                  </a>
                ))}
              </div>
            </div>
          )}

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
              <Button onClick={sendComment} className="bg-black hover:bg-neutral-800 rounded-full"><Send className="w-4 h-4"/></Button>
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

  if (loading) return <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FBE9DB' }}><Loader2 className="w-8 h-8 animate-spin text-black"/></div>

  const statCards = [
    { label: 'MRR', value: fmtINR(stats.mrr), accent: true, sub: 'Monthly recurring revenue' },
    { label: 'ARR', value: fmtINR(stats.arr), sub: 'Annualized run-rate' },
    { label: 'Active subs', value: stats.activeSubscribers, sub: 'of ' + stats.totalClients + ' clients' },
    { label: 'Total requests', value: stats.totalRequests, sub: 'All-time submissions' },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FBE9DB' }}>
      <DashHeader user={user} onLogout={onLogout} onOpenRequest={(rid) => {
        const r = allReqs.find(x => x._id === rid)
        if (r) setDetailReq(r)
      }} />
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="text-sm tracking-widest font-bold text-black/50 mb-2">CONTROL CENTER</div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-black">Admin dashboard</h1>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((s, i) => (
            <div key={i} className={"rounded-3xl p-5 border " + (s.accent ? 'bg-black text-white border-black relative overflow-hidden' : 'bg-white text-black border-black/5')}>
              {s.accent && <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-yellow-300/20"/>}
              <div className={"text-xs font-bold tracking-widest uppercase relative " + (s.accent ? 'text-white/60' : 'text-black/50')}>{s.label}</div>
              <div className="text-2xl md:text-3xl font-extrabold mt-2 relative">{s.value}</div>
              <div className={"text-xs mt-2 relative " + (s.accent ? 'text-white/60' : 'text-black/50')}>{s.sub}</div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="requests">
          <TabsList className="bg-white rounded-full p-1 border border-black/5 h-auto">
            <TabsTrigger value="requests" className="rounded-full px-5 py-2 data-[state=active]:bg-black data-[state=active]:text-white font-semibold">All requests</TabsTrigger>
            <TabsTrigger value="breakdown" className="rounded-full px-5 py-2 data-[state=active]:bg-black data-[state=active]:text-white font-semibold">Status breakdown</TabsTrigger>
          </TabsList>
          <TabsContent value="requests" className="mt-5">
            <div className="bg-white rounded-3xl border border-black/5 overflow-hidden">
              <div className="divide-y divide-black/5">
                {allReqs.length === 0 && <div className="p-12 text-center text-black/40 font-medium">No requests yet</div>}
                {allReqs.map(r => {
                  const meta = STATUS_META[r.status] || STATUS_META.queue
                  return (
                    <div key={r._id} onClick={() => setDetailReq(r)} className="p-5 hover:bg-neutral-50 cursor-pointer flex items-center justify-between gap-4 transition">
                      <div className="flex-1 min-w-0 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">
                          {r.client?.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-black truncate">{r.title}</div>
                          <div className="text-xs text-black/50 mt-1 flex items-center gap-2 flex-wrap font-medium">
                            <span>{r.client?.name || 'Unknown'}</span>
                            <span>·</span>
                            <span className="capitalize">{r.category}</span>
                            <span>·</span>
                            <Clock className="w-3 h-3"/> {new Date(r.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <span className={"inline-flex items-center text-xs font-bold px-3 py-1.5 rounded-full border " + meta.color}>{meta.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="breakdown" className="mt-5">
            <div className="bg-white rounded-3xl border border-black/5 p-6">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {Object.entries(STATUS_META).map(([k, m]) => (
                  <div key={k} className="text-center p-5 rounded-2xl border border-black/5 bg-neutral-50">
                    <div className="text-4xl font-extrabold text-black">{stats.requestsByStatus[k] || 0}</div>
                    <div className="text-xs font-bold tracking-wider text-black/50 uppercase mt-2">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      {detailReq && <RequestDetailDialog req={detailReq} user={user} onClose={() => setDetailReq(null)} onChange={refresh} />}
    </div>
  )
}

export default App

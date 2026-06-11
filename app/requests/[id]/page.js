'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Sparkles, CheckCircle2, FileCheck2, RotateCcw, Loader2, Send, ArrowLeft, Paperclip, FileText, Download, MessageSquare, Palette, Code2, TrendingUp, Layers, Bell, LogOut } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const CATEGORIES = [
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'development', label: 'Development', icon: Code2 },
  { id: 'seo', label: 'SEO', icon: TrendingUp },
  { id: 'marketing', label: 'Marketing', icon: Layers },
]

const STATUS_META = {
  queue: { label: 'In Queue', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  completed: { label: 'Completed', color: 'bg-blue-100 text-blue-700 border-blue-200' },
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

function NotificationBell({ onOpenRequest }) {
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const load = async () => {
    try {
      const data = await api('notifications')
      setItems(data.notifications || [])
      setUnread(data.unread || 0)
    } catch (e) { /* ignore */ }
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
    if (n.requestId && onOpenRequest) { onOpenRequest(n.requestId); setOpen(false) }
  }
  const markAllRead = async () => {
    await api('notifications/read-all', { method: 'POST' }).catch(() => {})
    setItems(prev => prev.map(x => ({ ...x, read: true })))
    setUnread(0)
  }
  const fmtTime = (iso) => {
    const d = new Date(iso); const diff = (Date.now() - d.getTime()) / 1000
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
          {unread > 0 && (<button onClick={markAllRead} className="text-xs font-bold text-black/60 hover:text-black">Mark all read</button>)}
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-black/5">
          {items.length === 0 && (
            <div className="p-8 text-center text-black/40 text-sm">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-30"/>No notifications yet
            </div>
          )}
          {items.map(n => (
            <button key={n._id} onClick={() => markRead(n)} className={"w-full text-left p-4 hover:bg-neutral-50 transition flex gap-3 " + (n.read ? '' : 'bg-yellow-50/60')}>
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

export default function RequestPage() {
  const { id } = useParams()
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [reqData, setReqData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const lastCommentCount = useRef(0)

  const loadAll = async (isPoll = false) => {
    try {
      if (!user) {
        const me = await api('me')
        setUser(me.user)
      }
      const data = await api(`requests/${id}`)
      const prev = lastCommentCount.current
      const now = data.request.comments?.length || 0
      if (isPoll && now > prev && prev > 0) {
        toast.success('New comment received')
      }
      lastCommentCount.current = now
      setReqData(data.request)
    } catch (e) {
      if (!isPoll) {
        toast.error(e.message)
        router.push('/')
      }
    } finally { setLoading(false) }
  }

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('dg_token') : null
    if (!token) { router.push('/'); return }
    loadAll()
    const interval = setInterval(() => loadAll(true), 5000)
    return () => clearInterval(interval)
  }, [id])

  const sendComment = async () => {
    if (!comment.trim()) return
    setSending(true)
    try {
      await api(`requests/${reqData._id}/comment`, { method: 'POST', body: JSON.stringify({ message: comment }) })
      setComment('')
      await loadAll()
    } catch (e) { toast.error(e.message) } finally { setSending(false) }
  }

  const requestRevision = async () => {
    try {
      await api(`requests/${reqData._id}/revision`, { method: 'POST' })
      toast.success('Revision requested')
      await loadAll()
    } catch (e) { toast.error(e.message) }
  }
  const approve = async () => {
    try {
      await api(`requests/${reqData._id}/approve`, { method: 'POST' })
      toast.success('Approved! Next task auto-promoted.')
      router.push('/')
    } catch (e) { toast.error(e.message) }
  }
  const adminSetStatus = async (status) => {
    try {
      await api(`admin/requests/${reqData._id}/status`, { method: 'POST', body: JSON.stringify({ status }) })
      toast.success('Status updated')
      await loadAll()
    } catch (e) { toast.error(e.message) }
  }
  const adminDeliver = async () => {
    try {
      await api(`admin/requests/${reqData._id}/deliver`, { method: 'POST', body: JSON.stringify({ files: [], note: 'Deliverable ready for review.' }) })
      toast.success('Marked as delivered')
      await loadAll()
    } catch (e) { toast.error(e.message) }
  }

  const logout = () => {
    localStorage.removeItem('dg_token')
    router.push('/')
  }

  if (loading || !reqData || !user) {
    return <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FBE9DB' }}><Loader2 className="w-8 h-8 animate-spin text-black"/></div>
  }

  const meta = STATUS_META[reqData.status] || STATUS_META.queue
  const cat = CATEGORIES.find(c => c.id === reqData.category)
  const CatIcon = cat?.icon || Layers

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FBE9DB' }}>
      {/* Header */}
      <header className="border-b border-black/5" style={{ backgroundColor: 'rgba(251, 233, 219, 0.85)' }}>
        <div className="container mx-auto px-6 py-4 flex items-center justify-between backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-neutral-50 border border-black/10 transition text-black font-semibold text-sm">
              <ArrowLeft className="w-4 h-4"/> Back
            </button>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold tracking-tight text-black text-lg">DesignGit</span>
              {user.role === 'admin' && <span className="ml-2 inline-flex items-center text-xs font-bold bg-yellow-300 text-black px-2.5 py-1 rounded-full">ADMIN</span>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell onOpenRequest={(rid) => router.push('/requests/' + rid)} />
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-black">{user.name}</div>
              <div className="text-xs text-black/50">{user.email}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <button onClick={logout} className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white hover:bg-neutral-100 border border-black/10 transition">
              <LogOut className="w-4 h-4 text-black"/>
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8 max-w-4xl">
        {/* Title block */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={"inline-flex items-center text-xs font-bold px-3 py-1.5 rounded-full border " + meta.color}>{meta.label}</span>
            <span className="inline-flex items-center gap-1 bg-white text-black/70 rounded-full px-3 py-1.5 text-xs font-semibold border border-black/5"><CatIcon className="w-3 h-3"/> {reqData.category}</span>
            {reqData.priority === 'high' && <span className="text-xs font-bold bg-black text-yellow-300 px-3 py-1.5 rounded-full">HIGH PRIORITY</span>}
            {reqData.client && <span className="inline-flex items-center gap-1 bg-white text-black/70 rounded-full px-3 py-1.5 text-xs font-semibold border border-black/5">Client: {reqData.client.name}</span>}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-black leading-tight">{reqData.title}</h1>
          <div className="text-xs text-black/40 mt-2 font-medium uppercase tracking-wider">
            Created {new Date(reqData.createdAt).toLocaleString()}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-5">
            {/* Description */}
            <div className="bg-white rounded-3xl p-6 border border-black/5">
              <div className="text-xs font-bold tracking-widest text-black/50 uppercase mb-3">Project brief</div>
              <p className="text-sm whitespace-pre-wrap text-black/80 leading-relaxed">{reqData.description}</p>
            </div>

            {/* Attachments */}
            {reqData.attachments?.length > 0 && (
              <div className="bg-white rounded-3xl p-6 border border-black/5">
                <div className="text-xs font-bold tracking-widest text-black/50 uppercase mb-3">Attachments ({reqData.attachments.length})</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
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

            {/* Deliverables */}
            {reqData.deliverables?.length > 0 && (
              <div className="bg-white rounded-3xl p-6 border border-black/5">
                <div className="text-xs font-bold tracking-widest text-black/50 uppercase mb-3">Deliverables</div>
                <div className="space-y-3">
                  {reqData.deliverables.map(d => (
                    <div key={d.id} className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                        <FileCheck2 className="w-4 h-4"/> Deliverable ready
                      </div>
                      <p className="text-sm text-emerald-700 mt-1">{d.note}</p>
                      <p className="text-xs text-emerald-600/70 mt-1.5 font-medium">{new Date(d.deliveredAt).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments — Live */}
            <div className="bg-white rounded-3xl p-6 border border-black/5">
              <div className="flex items-center justify-between mb-4">
                <div className="text-xs font-bold tracking-widest text-black/50 uppercase">Activity & comments ({reqData.comments?.length || 0})</div>
                <div className="text-[10px] text-black/40 font-medium uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/> Live
                </div>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {(reqData.comments || []).map(c => (
                  <div key={c.id} className="flex gap-3">
                    <div className={"w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 " + (c.role === 'admin' ? 'bg-yellow-300 text-black' : 'bg-black text-white')}>
                      {c.author?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 bg-neutral-50 rounded-2xl p-3">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-black">{c.author}</span>
                        {c.role === 'admin' && <span className="text-[9px] font-bold bg-black text-yellow-300 px-1.5 py-0.5 rounded-full">TEAM</span>}
                        <span className="text-black/40">{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-sm mt-1 text-black/80 whitespace-pre-wrap">{c.message}</p>
                    </div>
                  </div>
                ))}
                {(!reqData.comments || reqData.comments.length === 0) && <p className="text-xs text-black/30 text-center py-6 font-medium">No comments yet — start the conversation</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <Input
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Type a message…"
                  className="rounded-full border-black/10 focus-visible:ring-yellow-300 h-11"
                  onKeyDown={e => { if (e.key === 'Enter' && !sending) sendComment() }}
                />
                <button onClick={sendComment} disabled={sending || !comment.trim()} className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-black hover:bg-neutral-800 text-white transition disabled:opacity-50 shrink-0">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin"/> : <Send className="w-4 h-4"/>}
                </button>
              </div>
            </div>
          </div>

          {/* Side column */}
          <div className="space-y-5">
            {/* Client actions */}
            {user.role === 'client' && reqData.status === 'delivered' && (
              <div className="bg-yellow-100 border border-yellow-300 rounded-3xl p-5">
                <div className="text-xs font-bold tracking-widest text-black/60 uppercase mb-3">Your turn</div>
                <p className="text-sm text-black/80 mb-4">Review the deliverable, then approve to complete or request a revision.</p>
                <div className="space-y-2">
                  <button onClick={approve} className="w-full inline-flex items-center justify-center gap-2 bg-black hover:bg-neutral-800 text-white rounded-full py-3 font-bold text-sm transition">
                    <CheckCircle2 className="w-4 h-4"/> Approve & complete
                  </button>
                  <button onClick={requestRevision} className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-neutral-50 text-black border border-black/10 rounded-full py-3 font-bold text-sm transition">
                    <RotateCcw className="w-4 h-4"/> Request revision
                  </button>
                </div>
              </div>
            )}

            {/* Admin actions */}
            {user.role === 'admin' && (
              <div className="bg-black text-white rounded-3xl p-5">
                <div className="text-xs font-bold tracking-widest text-white/60 uppercase mb-3">Admin actions</div>
                <p className="text-sm text-white/70 mb-4">Move this task through its workflow.</p>
                <div className="space-y-2">
                  {reqData.status === 'queue' && (
                    <button onClick={() => adminSetStatus('in_progress')} className="w-full inline-flex items-center justify-center gap-2 bg-yellow-300 hover:bg-yellow-200 text-black rounded-full py-3 font-bold text-sm transition">
                      Start working
                    </button>
                  )}
                  {reqData.status === 'in_progress' && (
                    <button onClick={adminDeliver} className="w-full inline-flex items-center justify-center gap-2 bg-yellow-300 hover:bg-yellow-200 text-black rounded-full py-3 font-bold text-sm transition">
                      <FileCheck2 className="w-4 h-4"/> Mark delivered
                    </button>
                  )}
                  {reqData.status !== 'completed' && (
                    <button onClick={() => adminSetStatus('completed')} className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-neutral-100 text-black rounded-full py-3 font-bold text-sm transition">
                      Force complete
                    </button>
                  )}
                  {reqData.status !== 'queue' && reqData.status !== 'completed' && (
                    <button onClick={() => adminSetStatus('queue')} className="w-full inline-flex items-center justify-center gap-2 text-white/70 hover:text-white text-xs py-2 transition">
                      Move back to queue
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Meta */}
            <div className="bg-white rounded-3xl p-5 border border-black/5 space-y-3">
              <div>
                <div className="text-[10px] font-bold tracking-widest text-black/40 uppercase">Category</div>
                <div className="text-sm font-semibold text-black capitalize mt-1">{reqData.category}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-widest text-black/40 uppercase">Priority</div>
                <div className="text-sm font-semibold text-black capitalize mt-1">{reqData.priority}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-widest text-black/40 uppercase">Created</div>
                <div className="text-sm font-semibold text-black mt-1">{new Date(reqData.createdAt).toLocaleDateString()}</div>
              </div>
              {reqData.activatedAt && (
                <div>
                  <div className="text-[10px] font-bold tracking-widest text-black/40 uppercase">Started</div>
                  <div className="text-sm font-semibold text-black mt-1">{new Date(reqData.activatedAt).toLocaleDateString()}</div>
                </div>
              )}
              {reqData.deliveredAt && (
                <div>
                  <div className="text-[10px] font-bold tracking-widest text-black/40 uppercase">Delivered</div>
                  <div className="text-sm font-semibold text-black mt-1">{new Date(reqData.deliveredAt).toLocaleDateString()}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

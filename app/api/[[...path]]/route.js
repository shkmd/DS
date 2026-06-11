import { NextResponse } from 'next/server'
import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'

const MONGO_URL = process.env.MONGO_URL
const DB_NAME = process.env.DB_NAME || 'designgit'

let cached = global._mongo
if (!cached) cached = global._mongo = { client: null, db: null }

async function getDb() {
  if (cached.db) return cached.db
  const client = new MongoClient(MONGO_URL)
  await client.connect()
  cached.client = client
  cached.db = client.db(DB_NAME)
  // Ensure indexes
  await cached.db.collection('users').createIndex({ email: 1 }, { unique: true })
  await cached.db.collection('requests').createIndex({ userId: 1, createdAt: 1 })
  // Seed admin if not exists
  const admin = await cached.db.collection('users').findOne({ email: 'admin@designgit.com' })
  if (!admin) {
    await cached.db.collection('users').insertOne({
      _id: uuidv4(),
      email: 'admin@designgit.com',
      password: 'admin123',
      name: 'Admin',
      role: 'admin',
      plan: null,
      status: 'active',
      createdAt: new Date().toISOString(),
    })
  }
  return cached.db
}

const PLAN_LIMITS = { starter: 1, growth: 2, premium: 3 }
const PLAN_PRICES = { starter: 24999, growth: 49999, premium: 79999 }

function json(data, status = 200) {
  return NextResponse.json(data, { status })
}

async function getUserFromAuth(req, db) {
  const auth = req.headers.get('authorization') || ''
  const token = auth.replace('Bearer ', '').trim()
  if (!token) return null
  return await db.collection('users').findOne({ _id: token })
}

// Auto-promote queued tasks to in_progress based on plan limits
async function autoPromote(db, userId) {
  const user = await db.collection('users').findOne({ _id: userId })
  if (!user || !user.plan || user.status !== 'active') return
  const limit = PLAN_LIMITS[user.plan] || 0
  const active = await db.collection('requests').countDocuments({
    userId,
    status: 'in_progress',
  })
  const slots = limit - active
  if (slots <= 0) return
  const queued = await db.collection('requests')
    .find({ userId, status: 'queue' })
    .sort({ priority: -1, createdAt: 1 })
    .limit(slots)
    .toArray()
  for (const r of queued) {
    await db.collection('requests').updateOne(
      { _id: r._id },
      { $set: { status: 'in_progress', activatedAt: new Date().toISOString() } }
    )
  }
}

function sanitizeUser(u) {
  if (!u) return null
  const { password, ...rest } = u
  return rest
}

async function createNotification(db, { userId, type, title, message, requestId }) {
  if (!userId) return
  const notif = {
    _id: uuidv4(),
    userId,
    type: type || 'info',
    title: title || '',
    message: message || '',
    requestId: requestId || null,
    read: false,
    createdAt: new Date().toISOString(),
  }
  await db.collection('notifications').insertOne(notif)
  // Fire-and-forget email (only if Resend configured)
  try {
    if (process.env.RESEND_API_KEY) {
      const user = await db.collection('users').findOne({ _id: userId })
      if (user?.email) {
        sendEmail({ to: user.email, subject: title, html: `<div style="font-family:sans-serif"><h2>${title}</h2><p>${message}</p><p style="color:#666">— DesignGit</p></div>` }).catch(e => console.error('email error', e))
      }
    }
  } catch (e) { console.error('notif email failed', e) }
  return notif
}

async function notifyAllAdmins(db, payload) {
  const admins = await db.collection('users').find({ role: 'admin' }).toArray()
  for (const a of admins) {
    await createNotification(db, { ...payload, userId: a._id })
  }
}

async function sendEmail({ to, subject, html }) {
  if (!process.env.RESEND_API_KEY) return
  const from = process.env.RESEND_FROM || 'DesignGit <onboarding@resend.dev>'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, html }),
    })
    const txt = await res.text()
    if (!res.ok) {
      console.error('[email] send FAILED to=', to, 'status=', res.status, 'body=', txt)
    } else {
      console.log('[email] sent to=', to, 'subject=', subject, 'res=', txt.slice(0, 120))
    }
  } catch (e) {
    console.error('[email] exception to=', to, e.message)
  }
}

export async function GET(req, { params }) {
  try {
    const db = await getDb()
    const path = (params.path || []).join('/')

    if (path === 'health') return json({ ok: true })

    if (path === 'auth/google/login') {
      const state = uuidv4().replace(/-/g, '')
      const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/google/callback`
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
      authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID)
      authUrl.searchParams.set('redirect_uri', redirectUri)
      authUrl.searchParams.set('response_type', 'code')
      authUrl.searchParams.set('scope', 'openid email profile')
      authUrl.searchParams.set('state', state)
      authUrl.searchParams.set('access_type', 'online')
      authUrl.searchParams.set('include_granted_scopes', 'true')
      authUrl.searchParams.set('prompt', 'select_account')
      const headers = new Headers()
      headers.set('Location', authUrl.toString())
      headers.append('Set-Cookie', `dg_oauth_state=${state}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax; Secure`)
      return new Response(null, { status: 302, headers })
    }

    if (path === 'auth/google/callback') {
      const url = new URL(req.url)
      const code = url.searchParams.get('code')
      const returnedState = url.searchParams.get('state')
      const cookieHeader = req.headers.get('cookie') || ''
      const cookieMatch = cookieHeader.match(/dg_oauth_state=([^;]+)/)
      const storedState = cookieMatch ? cookieMatch[1] : null

      const errRedirect = (msg) => {
        const r = new URL(process.env.NEXT_PUBLIC_BASE_URL)
        r.searchParams.set('oauth_error', msg)
        return Response.redirect(r.toString(), 302)
      }

      if (!code) return errRedirect('missing_code')
      if (!returnedState || !storedState || returnedState !== storedState) return errRedirect('invalid_state')

      try {
        const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/google/callback`
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }),
        })
        if (!tokenRes.ok) {
          const t = await tokenRes.text()
          console.error('Google token exchange failed', tokenRes.status, t)
          return errRedirect('token_exchange_failed')
        }
        const tokens = await tokenRes.json()
        const accessToken = tokens.access_token
        if (!accessToken) return errRedirect('no_access_token')

        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!userInfoRes.ok) {
          console.error('Userinfo failed', userInfoRes.status, await userInfoRes.text())
          return errRedirect('userinfo_failed')
        }
        const gu = await userInfoRes.json()
        const googleId = gu.sub
        const email = (gu.email || '').toLowerCase()
        const name = gu.name || gu.given_name || email.split('@')[0]
        const avatar = gu.picture || null
        if (!googleId || !email) return errRedirect('incomplete_profile')

        // Find by googleId first, else by email
        let user = await db.collection('users').findOne({ googleId })
        if (!user) {
          user = await db.collection('users').findOne({ email })
          if (user) {
            await db.collection('users').updateOne(
              { _id: user._id },
              { $set: { googleId, avatar, name: user.name || name } }
            )
            user = await db.collection('users').findOne({ _id: user._id })
          } else {
            const newUser = {
              _id: uuidv4(),
              email,
              password: null,
              name,
              role: 'client',
              plan: null,
              status: 'active',
              googleId,
              avatar,
              createdAt: new Date().toISOString(),
            }
            await db.collection('users').insertOne(newUser)
            user = newUser
          }
        } else {
          // refresh avatar/name on each login
          await db.collection('users').updateOne(
            { _id: user._id },
            { $set: { avatar, name: user.name || name } }
          )
        }

        const redirectBack = new URL(process.env.NEXT_PUBLIC_BASE_URL)
        redirectBack.searchParams.set('token', user._id)
        const headers = new Headers()
        headers.set('Location', redirectBack.toString())
        headers.append('Set-Cookie', 'dg_oauth_state=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax; Secure')
        return new Response(null, { status: 302, headers })
      } catch (e) {
        console.error('OAuth callback error', e)
        return errRedirect('callback_error')
      }
    }

    if (path === 'me') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      return json({ user: sanitizeUser(user) })
    }

    if (path === 'notifications') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const items = await db.collection('notifications')
        .find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray()
      const unread = await db.collection('notifications').countDocuments({ userId: user._id, read: false })
      return json({ notifications: items, unread })
    }

    if (path === 'requests') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      await autoPromote(db, user._id)
      const requests = await db.collection('requests')
        .find({ userId: user._id })
        .sort({ createdAt: -1 })
        .toArray()
      return json({ requests })
    }

    if (path?.startsWith('requests/') && path.split('/').length === 2) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      if (!reqDoc) return json({ error: 'Not found' }, 404)
      if (user.role !== 'admin' && reqDoc.userId !== user._id) return json({ error: 'Forbidden' }, 403)
      let enriched = { ...reqDoc }
      if (user.role === 'admin') {
        const client = await db.collection('users').findOne({ _id: reqDoc.userId })
        enriched.client = client ? sanitizeUser(client) : null
      }
      return json({ request: enriched })
    }

    if (path === 'admin/requests') {
      const user = await getUserFromAuth(req, db)
      if (!user || user.role !== 'admin') return json({ error: 'Unauthorized' }, 401)
      const requests = await db.collection('requests')
        .find({})
        .sort({ createdAt: -1 })
        .toArray()
      const users = await db.collection('users').find({ role: 'client' }).toArray()
      const userMap = {}
      users.forEach(u => { userMap[u._id] = sanitizeUser(u) })
      const enriched = requests.map(r => ({ ...r, client: userMap[r.userId] || null }))
      return json({ requests: enriched })
    }

    if (path === 'admin/stats') {
      const user = await getUserFromAuth(req, db)
      if (!user || user.role !== 'admin') return json({ error: 'Unauthorized' }, 401)
      const users = await db.collection('users').find({ role: 'client' }).toArray()
      const activeSubs = users.filter(u => u.plan && u.status === 'active')
      const mrr = activeSubs.reduce((sum, u) => sum + (PLAN_PRICES[u.plan] || 0), 0)
      const allReqs = await db.collection('requests').find({}).toArray()
      const byStatus = {}
      allReqs.forEach(r => { byStatus[r.status] = (byStatus[r.status] || 0) + 1 })
      return json({
        mrr,
        arr: mrr * 12,
        activeSubscribers: activeSubs.length,
        totalClients: users.length,
        requestsByStatus: byStatus,
        totalRequests: allReqs.length,
      })
    }

    return json({ error: 'Not found' }, 404)
  } catch (e) {
    console.error('GET error', e)
    return json({ error: e.message }, 500)
  }
}

export async function POST(req, { params }) {
  try {
    const db = await getDb()
    const path = (params.path || []).join('/')
    const body = await req.json().catch(() => ({}))

    if (path === 'auth/signup') {
      const { email, password, name } = body
      if (!email || !password || !name) return json({ error: 'Missing fields' }, 400)
      const existing = await db.collection('users').findOne({ email: email.toLowerCase() })
      if (existing) return json({ error: 'Email already registered' }, 400)
      const userId = uuidv4()
      const user = {
        _id: userId,
        email: email.toLowerCase(),
        password,
        name,
        role: 'client',
        plan: null,
        status: 'active',
        createdAt: new Date().toISOString(),
      }
      await db.collection('users').insertOne(user)
      return json({ token: userId, user: sanitizeUser(user) })
    }

    if (path === 'auth/login') {
      const { email, password } = body
      const user = await db.collection('users').findOne({ email: (email || '').toLowerCase() })
      if (!user || user.password !== password) return json({ error: 'Invalid credentials' }, 401)
      return json({ token: user._id, user: sanitizeUser(user) })
    }

    if (path === 'subscribe') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const { plan } = body
      if (!PLAN_LIMITS[plan]) return json({ error: 'Invalid plan' }, 400)
      const now = new Date()
      const renewalDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: {
          plan,
          status: 'active',
          subscriptionStart: now.toISOString(),
          renewalDate: renewalDate.toISOString(),
          daysRemaining: 30,
          pausedAt: null,
        }, $push: { billingHistory: { plan, amount: PLAN_PRICES[plan], paidAt: now.toISOString(), invoiceId: uuidv4().slice(0,8).toUpperCase() } } }
      )
      await autoPromote(db, user._id)
      const updated = await db.collection('users').findOne({ _id: user._id })
      return json({ user: sanitizeUser(updated) })
    }

    if (path === 'subscription/pause') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      if (!user.plan || user.status !== 'active') return json({ error: 'No active subscription' }, 400)
      // Calculate remaining days
      const start = new Date(user.subscriptionStart)
      const now = new Date()
      const daysUsed = Math.floor((now - start) / (1000 * 60 * 60 * 24))
      const remaining = Math.max(0, 30 - daysUsed)
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { status: 'paused', pausedAt: now.toISOString(), pauseRemainingDays: remaining } }
      )
      const updated = await db.collection('users').findOne({ _id: user._id })
      return json({ user: sanitizeUser(updated) })
    }

    if (path === 'subscription/resume') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      if (user.status !== 'paused') return json({ error: 'Not paused' }, 400)
      const now = new Date()
      const remaining = user.pauseRemainingDays || 0
      const renewalDate = new Date(now.getTime() + remaining * 24 * 60 * 60 * 1000)
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { status: 'active', subscriptionStart: now.toISOString(), renewalDate: renewalDate.toISOString(), daysRemaining: remaining, pausedAt: null } }
      )
      await autoPromote(db, user._id)
      const updated = await db.collection('users').findOne({ _id: user._id })
      return json({ user: sanitizeUser(updated) })
    }

    if (path === 'subscription/cancel') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      await db.collection('users').updateOne(
        { _id: user._id },
        { $set: { status: 'cancelled', plan: null } }
      )
      const updated = await db.collection('users').findOne({ _id: user._id })
      return json({ user: sanitizeUser(updated) })
    }

    if (path === 'ai/expand-request') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const { title, description, category } = body
      if (!title || !description) return json({ error: 'Provide a title and a short brief' }, 400)

      const systemPrompt = `You are an expert project scoping assistant for a design + development + marketing subscription agency called DesignGit.
You expand short client briefs into clear, actionable scope. Be concise, realistic, and useful.
Always reply with ONLY a JSON object matching this exact TypeScript type, no other text, no markdown fences:
{
  "summary": string,
  "scope": string[],
  "deliverables": string[],
  "requiredAssets": string[],
  "estimatedDays": number,
  "suggestedTitle": string
}
Rules:
- 4 to 8 items in scope, deliverables and requiredAssets.
- Each bullet should be 5 to 14 words, concrete, action-oriented, no fluff.
- estimatedDays is an integer between 1 and 14.
- suggestedTitle is a punchy 4-8 word task title.
- summary is 1-2 sentences describing what we'll do.
`

      const userPrompt = `Category: ${category || 'general'}
Title: ${title}
Brief:
${description}

Expand this brief into a structured scope.`

      try {
        const llmRes = await fetch(`${process.env.EMERGENT_LLM_BASE_URL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.EMERGENT_LLM_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-5',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 1200,
            temperature: 0.4,
          }),
        })
        if (!llmRes.ok) {
          const txt = await llmRes.text()
          console.error('LLM error', llmRes.status, txt)
          return json({ error: 'AI service error: ' + llmRes.status }, 500)
        }
        const llmData = await llmRes.json()
        let content = llmData.choices?.[0]?.message?.content || ''
        content = content.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
        let parsed
        try {
          parsed = JSON.parse(content)
        } catch (e) {
          const match = content.match(/\{[\s\S]*\}/)
          if (match) parsed = JSON.parse(match[0])
          else return json({ error: 'AI returned invalid JSON', raw: content }, 500)
        }
        return json({
          summary: parsed.summary || '',
          scope: Array.isArray(parsed.scope) ? parsed.scope : [],
          deliverables: Array.isArray(parsed.deliverables) ? parsed.deliverables : [],
          requiredAssets: Array.isArray(parsed.requiredAssets) ? parsed.requiredAssets : [],
          estimatedDays: Number(parsed.estimatedDays) || 3,
          suggestedTitle: parsed.suggestedTitle || title,
        })
      } catch (e) {
        console.error('AI expand failed', e)
        return json({ error: 'AI service unreachable: ' + e.message }, 500)
      }
    }

    if (path === 'notifications/read-all') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      await db.collection('notifications').updateMany({ userId: user._id, read: false }, { $set: { read: true } })
      return json({ ok: true })
    }

    if (path?.startsWith('notifications/') && path.endsWith('/read')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const notifId = path.split('/')[1]
      await db.collection('notifications').updateOne({ _id: notifId, userId: user._id }, { $set: { read: true } })
      return json({ ok: true })
    }

    if (path === 'requests') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      if (!user.plan) return json({ error: 'Please subscribe to a plan first' }, 400)
      if (user.status !== 'active') return json({ error: 'Subscription is not active' }, 400)
      const { title, category, description, priority, attachments } = body
      if (!title || !category || !description) return json({ error: 'Missing fields' }, 400)
      // Validate attachments size: limit 5 files, 5MB each
      const safeAttachments = Array.isArray(attachments) ? attachments.slice(0, 5).filter(a => a && a.data && (a.size || 0) <= 5 * 1024 * 1024) : []
      const reqDoc = {
        _id: uuidv4(),
        userId: user._id,
        title,
        category,
        description,
        priority: priority || 'normal',
        status: 'queue',
        attachments: safeAttachments,
        comments: [],
        deliverables: [],
        createdAt: new Date().toISOString(),
      }
      await db.collection('requests').insertOne(reqDoc)
      await autoPromote(db, user._id)
      await notifyAllAdmins(db, {
        type: 'new_request',
        title: `New request from ${user.name}`,
        message: `"${title}" · ${category}`,
        requestId: reqDoc._id,
      })
      return json({ request: reqDoc })
    }

    if (path?.startsWith('requests/') && path.endsWith('/comment')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      if (!reqDoc) return json({ error: 'Not found' }, 404)
      const { message } = body
      const comment = {
        id: uuidv4(),
        userId: user._id,
        author: user.name,
        role: user.role,
        message,
        createdAt: new Date().toISOString(),
      }
      await db.collection('requests').updateOne(
        { _id: reqId },
        { $push: { comments: comment } }
      )
      // Notify the other party
      if (user.role === 'admin') {
        await createNotification(db, {
          userId: reqDoc.userId,
          type: 'comment',
          title: 'New comment from the team',
          message: `On "${reqDoc.title}": ${message.slice(0, 120)}`,
          requestId: reqId,
        })
      } else {
        await notifyAllAdmins(db, {
          type: 'comment',
          title: `Comment from ${user.name}`,
          message: `On "${reqDoc.title}": ${message.slice(0, 120)}`,
          requestId: reqId,
        })
      }
      return json({ comment })
    }

    if (path?.startsWith('requests/') && path.endsWith('/revision')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      await db.collection('requests').updateOne(
        { _id: reqId, userId: user._id },
        { $set: { status: 'in_progress', revisionRequestedAt: new Date().toISOString() } }
      )
      if (reqDoc) {
        await notifyAllAdmins(db, {
          type: 'revision',
          title: `Revision requested by ${user.name}`,
          message: `On "${reqDoc.title}"`,
          requestId: reqId,
        })
      }
      return json({ ok: true })
    }

    if (path?.startsWith('requests/') && path.endsWith('/approve')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      await db.collection('requests').updateOne(
        { _id: reqId, userId: user._id },
        { $set: { status: 'completed', completedAt: new Date().toISOString() } }
      )
      await autoPromote(db, user._id)
      if (reqDoc) {
        await notifyAllAdmins(db, {
          type: 'approved',
          title: `${user.name} approved a deliverable 🎉`,
          message: `Marked "${reqDoc.title}" as complete`,
          requestId: reqId,
        })
      }
      return json({ ok: true })
    }

    if (path?.startsWith('admin/requests/') && path.endsWith('/status')) {
      const user = await getUserFromAuth(req, db)
      if (!user || user.role !== 'admin') return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[2]
      const { status } = body
      const allowed = ['queue', 'under_review', 'in_progress', 'delivered', 'completed']
      if (!allowed.includes(status)) return json({ error: 'Invalid status' }, 400)
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      if (!reqDoc) return json({ error: 'Not found' }, 404)
      const updateFields = { status }
      if (status === 'completed') updateFields.completedAt = new Date().toISOString()
      if (status === 'in_progress' && !reqDoc.activatedAt) updateFields.activatedAt = new Date().toISOString()
      await db.collection('requests').updateOne({ _id: reqId }, { $set: updateFields })
      await autoPromote(db, reqDoc.userId)
      const labels = { queue: 'moved back to queue', in_progress: 'started — work in progress', delivered: 'marked as delivered', completed: 'marked complete', under_review: 'under review' }
      await createNotification(db, {
        userId: reqDoc.userId,
        type: 'status',
        title: `Task ${labels[status] || status}`,
        message: `"${reqDoc.title}"`,
        requestId: reqId,
      })
      return json({ ok: true })
    }

    if (path?.startsWith('admin/requests/') && path.endsWith('/deliver')) {
      const user = await getUserFromAuth(req, db)
      if (!user || user.role !== 'admin') return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[2]
      const { files, note } = body
      const reqDoc = await db.collection('requests').findOne({ _id: reqId })
      const deliverable = {
        id: uuidv4(),
        files: files || [],
        note: note || '',
        deliveredAt: new Date().toISOString(),
      }
      await db.collection('requests').updateOne(
        { _id: reqId },
        { $set: { status: 'delivered', deliveredAt: new Date().toISOString() }, $push: { deliverables: deliverable } }
      )
      if (reqDoc) {
        await createNotification(db, {
          userId: reqDoc.userId,
          type: 'delivered',
          title: `Your deliverable is ready! 🎨`,
          message: `"${reqDoc.title}" has been delivered. Review and approve or request revisions.`,
          requestId: reqId,
        })
      }
      return json({ ok: true })
    }

    return json({ error: 'Not found' }, 404)
  } catch (e) {
    console.error('POST error', e)
    return json({ error: e.message }, 500)
  }
}

export async function PUT(req, { params }) { return POST(req, { params }) }
export async function DELETE(req, { params }) { return json({ error: 'Not supported' }, 405) }

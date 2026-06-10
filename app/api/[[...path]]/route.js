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

export async function GET(req, { params }) {
  try {
    const db = await getDb()
    const path = (params.path || []).join('/')

    if (path === 'health') return json({ ok: true })

    if (path === 'me') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      return json({ user: sanitizeUser(user) })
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

    if (path === 'requests') {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      if (!user.plan) return json({ error: 'Please subscribe to a plan first' }, 400)
      if (user.status !== 'active') return json({ error: 'Subscription is not active' }, 400)
      const { title, category, description, priority, attachments } = body
      if (!title || !category || !description) return json({ error: 'Missing fields' }, 400)
      const reqDoc = {
        _id: uuidv4(),
        userId: user._id,
        title,
        category,
        description,
        priority: priority || 'normal',
        status: 'queue',
        attachments: attachments || [],
        comments: [],
        deliverables: [],
        createdAt: new Date().toISOString(),
      }
      await db.collection('requests').insertOne(reqDoc)
      await autoPromote(db, user._id)
      return json({ request: reqDoc })
    }

    if (path?.startsWith('requests/') && path.endsWith('/comment')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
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
      return json({ comment })
    }

    if (path?.startsWith('requests/') && path.endsWith('/revision')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      await db.collection('requests').updateOne(
        { _id: reqId, userId: user._id },
        { $set: { status: 'in_progress', revisionRequestedAt: new Date().toISOString() } }
      )
      return json({ ok: true })
    }

    if (path?.startsWith('requests/') && path.endsWith('/approve')) {
      const user = await getUserFromAuth(req, db)
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[1]
      await db.collection('requests').updateOne(
        { _id: reqId, userId: user._id },
        { $set: { status: 'completed', completedAt: new Date().toISOString() } }
      )
      await autoPromote(db, user._id)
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
      return json({ ok: true })
    }

    if (path?.startsWith('admin/requests/') && path.endsWith('/deliver')) {
      const user = await getUserFromAuth(req, db)
      if (!user || user.role !== 'admin') return json({ error: 'Unauthorized' }, 401)
      const reqId = path.split('/')[2]
      const { files, note } = body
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

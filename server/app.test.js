import test from 'node:test'
import assert from 'node:assert/strict'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Duplex } from 'node:stream'
import { once } from 'node:events'
import { generateKeyPairSync } from 'node:crypto'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import app from './app.js'
import User from './models/user.model.js'
import Website from './models/website.model.js'
import { generatetoken } from './config/token.js'
import { websiteResult } from './utils/website-result.js'

process.env.JWT_SECRET = 'local-test-only'
const user = { _id: new mongoose.Types.ObjectId(), credits: 100 }
const id = new mongoose.Types.ObjectId().toString()
const html = '<!DOCTYPE html><html><body>Hello</body></html>'

// Exercise Express routing, cookies and body parsing without opening a port.
async function request(url, method = 'GET', body, loggedIn = true) {
    let output = ''
    const socket = new Duplex({
        read() {},
        write(chunk, encoding, done) { output += chunk.toString(); done() }
    })
    const req = new IncomingMessage(socket)
    Object.assign(req, { url, method, httpVersionMajor: 1, httpVersionMinor: 0 })
    if (loggedIn) req.headers.cookie = 'token=' + generatetoken(user._id)
    if (body) {
        const json = JSON.stringify(body)
        req.headers['content-type'] = 'application/json'
        req.headers['content-length'] = String(Buffer.byteLength(json))
        req.push(Buffer.from(json))
    }
    req.complete = true
    req.push(null)
    const res = new ServerResponse(req)
    res.assignSocket(socket)
    const finished = once(res, 'finish')
    app(req, res)
    await finished
    socket.destroy()
    return { status: res.statusCode, headers: res.getHeaders(), text: output.split('\r\n\r\n').slice(1).join('\r\n\r\n') }
}

test.beforeEach(t => {
    t.mock.method(User, 'findById', async () => user)
})

test('rejects unverified email, anonymous reads and malformed ids', async () => {
    assert.equal((await request('/api/auth/google', 'POST', {email:'test@example.org'}, false)).status, 401)
    assert.equal((await request('/api/website/getAll', 'GET', null, false)).status, 401)
    assert.equal((await request('/api/website/get-by-id/invalid')).status, 404)
})

test('only accepts a signed Google identity from the configured Firebase project', async t => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    t.mock.method(globalThis, 'fetch', async () => Response.json({ test: publicKey.export({ type:'spki', format:'pem' }) }))
    t.mock.method(User, 'findOneAndUpdate', async query => {
        assert.equal(query.email, 'test@example.org')
        return user
    })
    const login = aud => request('/api/auth/google', 'POST', {
        idToken: jwt.sign({ aud, iss:'https://securetoken.google.com/aiwebsitebuilder-8990b', sub:'abc',
            email:'test@example.org', email_verified:true, firebase:{sign_in_provider:'google.com'} },
            privateKey, { algorithm:'RS256', keyid:'test', expiresIn:300 })
    }, false)
    assert.equal((await login('other')).status,401)
    assert.match((await login('aiwebsitebuilder-8990b')).headers['set-cookie'], /HttpOnly/)
})

test('dashboard and editor filter by owner', async t => {
    t.mock.method(Website, 'find', filter => {
        assert.deepEqual(filter, {user:user._id})
        return { sort: () => [{title:'Portfolio'}] }
    })
    t.mock.method(Website, 'findOne', async filter => {
        assert.deepEqual(filter, {user:user._id, _id:id})
        return null
    })
    assert.equal(JSON.parse((await request('/api/website/getAll')).text)[0].title,'Portfolio')
    assert.equal((await request('/api/website/get-by-id/' + id)).status,404)
})

const prompt = 'Design a bookstore homepage'
test('bad prompts and incomplete HTML cannot consume credits', async t => {
    t.mock.method(globalThis,'fetch', async () => Response.json({ choices: [{message:{content:'incomplete'}}] }))
    const charge = t.mock.method(User,'findOneAndUpdate', async () => null)
    assert.equal((await request('/api/website/generate','POST',{prompt:'x'})).status,400)
    assert.equal((await request('/api/website/generate','POST',{prompt})).status,502)
    assert.equal(charge.mock.callCount(),0)
})

test('rate limits, authorization errors and provider cooldowns do not retry or charge', async t => {
    const charge = t.mock.method(User, 'findOneAndUpdate', async () => null)
    let response
    const call = t.mock.method(globalThis, 'fetch', async () => response)
    for (const [status, code, headers] of [
        [429, 'rate_limit', {}],
        [401, 'authorization', {}],
        [503, 'provider_unavailable', { 'Retry-After': '60' }],
        [200, 'rate_limit', {}]
    ]) {
        response = Response.json({ error: { code: status === 200 ? 429 : status } }, { status, headers })
        const previous = call.mock.callCount()
        const result = await request('/api/website/generate', 'POST', { prompt })
        assert.equal(result.status, 502)
        const body = JSON.parse(result.text)
        assert.equal(body.code, code)
        assert.match(body.message, /No credits were used/)
        assert.equal(call.mock.callCount(), previous + 1)
    }
    assert.equal(charge.mock.callCount(), 0)
})

test('a temporary free model failure falls back to a free model and charges once', async t => {
    const previousModel = process.env.OPENROUTER_MODEL
    process.env.OPENROUTER_MODEL = 'test/model:free'
    t.after(() => {
        if (previousModel === undefined) delete process.env.OPENROUTER_MODEL
        else process.env.OPENROUTER_MODEL = previousModel
    })
    const updated = html.replace('Hello', 'Updated')
    const models = []
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        const body = JSON.parse(options.body)
        models.push(body.model)
        assert.equal(body.response_format.type, 'json_object')
        assert.equal(body.reasoning.effort, 'low')
        if (models.length === 1) return Response.json({ error: { code: 503 } }, { status: 503 })
        return Response.json({ choices: [{ message: { content: JSON.stringify({ code: updated }) } }] })
    })
    t.mock.method(Website, 'findOne', async () => ({ latestCode: html, __v: 2 }))
    t.mock.method(mongoose.connection, 'transaction', fn => fn({}))
    const charge = t.mock.method(User, 'findOneAndUpdate', async () => ({ ...user, credits: 75 }))
    t.mock.method(Website, 'findOneAndUpdate', async (filter, update) => ({ _id: id, latestCode: update.$set.latestCode }))
    const result = await request('/api/website/makechanges/' + id, 'POST', { prompt: 'Update the heading' })
    assert.equal(result.status, 200)
    assert.equal(JSON.parse(result.text).site.latestCode, updated)
    assert.deepEqual(models, ['test/model:free', 'openrouter/free'])
    assert.equal(charge.mock.callCount(), 1)
})

test('repeated free-model timeouts preserve credits and report the timeout', async t => {
    const previousModel = process.env.OPENROUTER_MODEL
    process.env.OPENROUTER_MODEL = 'openrouter/free'
    t.after(() => {
        if (previousModel === undefined) delete process.env.OPENROUTER_MODEL
        else process.env.OPENROUTER_MODEL = previousModel
    })
    const call = t.mock.method(globalThis, 'fetch', async () => {
        throw new DOMException('Test timeout', 'TimeoutError')
    })
    const charge = t.mock.method(User, 'findOneAndUpdate', async () => null)
    const result = await request('/api/website/generate', 'POST', { prompt })
    assert.equal(result.status, 502)
    assert.equal(JSON.parse(result.text).code, 'timeout')
    assert.equal(call.mock.callCount(), 2)
    assert.equal(charge.mock.callCount(), 0)
})

test('a free-model timeout gets an independent retry and saves only the changed code', async t => {
    const previousModel = process.env.OPENROUTER_MODEL
    process.env.OPENROUTER_MODEL = 'test/model:free'
    t.after(() => {
        if (previousModel === undefined) delete process.env.OPENROUTER_MODEL
        else process.env.OPENROUTER_MODEL = previousModel
    })
    const original = '<!DOCTYPE html><html><head><style>:root { --accent: green; } .hero {background: var(--accent)}</style></head><body><button>Go</button><script>document.querySelector("button").onclick=()=>alert("Hello")</script></body></html>'
    const updated = original.replace('--accent: green', '--accent: red')
    const requests = []
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        const body = JSON.parse(options.body)
        requests.push({ model: body.model, signal: options.signal })
        assert.match(body.messages[1].content, /exact snippet/)
        if (requests.length === 1) throw new DOMException('Test timeout', 'TimeoutError')
        return Response.json({ choices: [{ message: { content: JSON.stringify({
            message: 'Changed the accent to red.',
            edits: [{ find: '--accent: green', replace: '--accent: red' }]
        }) } }] })
    })
    t.mock.method(Website, 'findOne', async () => ({ latestCode: original, __v: 2 }))
    t.mock.method(mongoose.connection, 'transaction', fn => fn({}))
    const charge = t.mock.method(User, 'findOneAndUpdate', async () => ({ ...user, credits: 75 }))
    const save = t.mock.method(Website, 'findOneAndUpdate', async (filter, update) => {
        assert.equal(filter.__v, 2)
        return { _id: id, latestCode: update.$set.latestCode }
    })
    const result = await request('/api/website/makechanges/' + id, 'POST', { prompt: 'Change the interface to red' })
    assert.equal(result.status, 200)
    assert.equal(JSON.parse(result.text).site.latestCode, updated)
    assert.deepEqual(requests.map(r => r.model), ['test/model:free', 'openrouter/free'])
    assert.notEqual(requests[0].signal, requests[1].signal)
    assert.equal(charge.mock.callCount(), 1)
    assert.equal(save.mock.callCount(), 1)
})

test('ambiguous and unchanged patches are rejected without saving or charging', async t => {
    const original = '<!DOCTYPE html><html><body><p>green</p><p>green</p></body></html>'
    t.mock.method(Website, 'findOne', async () => ({ latestCode: original, __v: 2 }))
    const charge = t.mock.method(User, 'findOneAndUpdate', async () => null)
    const save = t.mock.method(Website, 'findOneAndUpdate', async () => null)
    let modelResult = { edits: [{ find: 'green', replace: 'red' }] }
    t.mock.method(globalThis, 'fetch', async () => Response.json({ choices: [{ message: { content: JSON.stringify(modelResult) } }] }))
    const revise = () => request('/api/website/makechanges/' + id, 'POST', { prompt: 'Change to red' })
    let result = await revise()
    assert.equal(result.status, 502)
    assert.equal(JSON.parse(result.text).code, 'invalid_patch')
    modelResult = { code: original }
    result = await revise()
    assert.equal(result.status, 502)
    assert.equal(JSON.parse(result.text).code, 'unchanged_website')
    assert.equal(charge.mock.callCount(), 0)
    assert.equal(save.mock.callCount(), 0)
})

test('patch validation rejects missing snippets, partial documents and net no-op edits', () => {
    assert.throws(() => websiteResult(JSON.stringify({ edits: [{ find: 'missing', replace: 'new' }] }), html), { code: 'invalid_patch' })
    assert.throws(() => websiteResult(JSON.stringify({ edits: [{ find: '</html>', replace: '' }] }), html), { code: 'invalid_patch' })
    assert.throws(() => websiteResult(JSON.stringify({ edits: [
        { find: 'Hello', replace: 'Hi' }, { find: 'Hi', replace: 'Hello' }
    ] }), html), { code: 'unchanged_website' })
    const result = websiteResult(JSON.stringify({ edits: [
        { find: 'Hello', replace: 'Hi' }, { find: 'Hi', replace: 'Welcome' }
    ] }), html)
    assert.equal(result.code, html.replace('Hello', 'Welcome'))
    assert.equal(result.strategy, 'patch')
})

test('generation and edits charge inside the save transaction', async t => {
    const session = {}
    t.mock.method(mongoose.connection,'transaction', fn => fn(session))
    t.mock.method(globalThis,'fetch', async (url, options) => {
        const body = JSON.parse(options.body)
        const code = body.messages[1].content.includes('CURRENT HTML:') ? html.replace('Hello', 'Bookstore') : html
        return Response.json({choices:[{message:{content:JSON.stringify({code})}}]})
    })
    t.mock.method(User,'findOneAndUpdate', async (filter, update, options) => {
        assert.equal(options.session, session)
        assert.equal(filter.credits.$gte,-update.$inc.credits)
        return { ...user, credits:100 + update.$inc.credits }
    })
    t.mock.method(Website.prototype,'save', async function(options) {
        assert.equal(options.session, session)
        await this.validate()
        return this
    })
    t.mock.method(Website,'findOne', async () => ({latestCode:html,__v:2}))
    t.mock.method(Website,'findOneAndUpdate', async (filter, update, options) => {
        assert.equal(options.session, session)
        assert.equal(filter.__v,2)
        return {_id:id,latestCode:update.$set.latestCode}
    })
    const created = JSON.parse((await request('/api/website/generate','POST',{prompt})).text)
    assert.equal(created.credits,50)
    assert.equal(created.site.latestCode,html)
    const edited = JSON.parse((await request('/api/website/makechanges/'+id,'POST',{prompt})).text)
    assert.equal(edited.credits,75)
    assert.equal(edited.site.latestCode,html.replace('Hello', 'Bookstore'))
})

test('publication serves the snapshot in a sandbox and can be revoked', async t => {
    let snapshot
    t.mock.method(Website,'findOneAndUpdate', async (filter, pipeline) => {
        assert.deepEqual(filter, {user:user._id, _id:id})
        snapshot = pipeline[0].$set.publishedCode === '$latestCode' ? html : null
        return {slug:'book'}
    })
    t.mock.method(Website,'findOne', async filter => {
        assert.deepEqual(filter,{slug:'book',deployed:true})
        return {publishedCode:snapshot}
    })
    await request('/api/website/publish/'+id,'POST')
    const page = await request('/s/book')
    assert.equal(page.text,html)
    assert.match(page.headers['content-security-policy'],/sandbox allow-scripts;/)
    await request('/api/website/publish/'+id,'DELETE')
    assert.equal((await request('/s/book')).status,404)
})

test('deletion is authenticated and owner-scoped', async t => {
    const remove = t.mock.method(Website, 'deleteOne', async filter => {
        assert.deepEqual(filter, { _id: id, user: user._id })
        return { deletedCount: 0 }
    })
    assert.equal((await request('/api/website/' + id, 'DELETE', null, false)).status, 401)
    assert.equal((await request('/api/website/invalid', 'DELETE')).status, 404)
    assert.equal(remove.mock.callCount(), 0)
    // A missing or other user's website gives the same response.
    assert.equal((await request('/api/website/' + id, 'DELETE')).status, 404)
    assert.equal(remove.mock.callCount(), 1)
})

test('deleting a published website also removes its public page', async t => {
    let exists = true
    t.mock.method(Website, 'deleteOne', async filter => {
        assert.deepEqual(filter, { _id: id, user: user._id })
        if (!exists) return { deletedCount: 0 }
        exists = false
        return { deletedCount: 1 }
    })
    t.mock.method(Website, 'findOne', async () => exists ? { publishedCode: html } : null)
    t.mock.method(Website, 'find', () => ({ sort: () => exists ? [{ _id: id, deployed: true }] : [] }))
    assert.equal((await request('/s/book')).status, 200)
    assert.equal((await request('/api/website/' + id, 'DELETE')).status, 204)
    assert.equal((await request('/s/book')).status, 404)
    assert.deepEqual(JSON.parse((await request('/api/website/getAll')).text), [])
    assert.equal((await request('/api/website/' + id, 'DELETE')).status, 404)
})

test('health check reflects database readiness', async t => {
    const initialState = mongoose.connection.readyState
    t.after(() => { mongoose.connection.readyState = initialState })
    mongoose.connection.readyState = 0
    assert.equal((await request('/healthz', 'GET', null, false)).status, 503)
    mongoose.connection.readyState = 1
    const healthy = await request('/healthz', 'GET', null, false)
    assert.equal(healthy.status, 200)
    assert.equal(JSON.parse(healthy.text).status, 'ok')
})

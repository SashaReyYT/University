import type { IncomingMessage, ServerResponse } from 'node:http'
import { listProgrammes } from '../server/programmes.js'

export default async function api(request: IncomingMessage, response: ServerResponse) {
  const { pathname, searchParams } = new URL('http://localhost' + request.url)
  response.setHeader('Content-Type', 'application/json')
  if (pathname !== '/api/health' && pathname !== '/api/programmes') {
    response.statusCode = 404
    return response.end(JSON.stringify({ error: 'Not found' }))
  }
  if (request.method !== 'GET') {
    response.statusCode = 405
    response.setHeader('Allow', 'GET')
    return response.end(JSON.stringify({ error: 'Method not allowed' }))
  }
  if (pathname === '/api/health') return response.end(JSON.stringify({ ok: true }))

  const page = Number(searchParams.get('page') ?? 1)
  const query = (searchParams.get('q') ?? '').trim().replace(/\s+/g, ' ')
  if (query.length > 200) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Query too long' }))
  }
  if (!Number.isInteger(page) || page < 1 || page > 1_000_000) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Invalid page' }))
  }
  try {
    response.end(JSON.stringify(await listProgrammes(page, query)))
  } catch {
    response.statusCode = 503
    response.end(JSON.stringify({ error: 'Catalogue unavailable' }))
  }
}

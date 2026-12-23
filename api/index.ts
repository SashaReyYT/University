import type { IncomingMessage, ServerResponse } from 'node:http'

export default function api(request: IncomingMessage, response: ServerResponse) {
  const path = request.url?.split('?')[0]
  response.setHeader('Content-Type', 'application/json')
  if (path !== '/api/health') {
    response.statusCode = 404
    return response.end(JSON.stringify({ error: 'Not found' }))
  }
  if (request.method !== 'GET') {
    response.statusCode = 405
    response.setHeader('Allow', 'GET')
    return response.end(JSON.stringify({ error: 'Method not allowed' }))
  }
  response.end(JSON.stringify({ ok: true }))
}

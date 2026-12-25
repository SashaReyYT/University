import type { IncomingMessage, ServerResponse } from 'node:http'
import { verifiedOwner } from '../server/auth.js'
import { changeFavourite, favouriteIds } from '../server/favourites.js'
import { readPreferences } from '../server/preferences.js'
import { clearProfile, loadProfile, saveProfile } from '../server/profile.js'
import { filterOptions, getProgramme, isSort, listProgrammes } from '../server/programmes.js'

export default async function api(request: IncomingMessage, response: ServerResponse) {
  const { pathname, searchParams } = new URL('http://localhost' + request.url)
  response.setHeader('Content-Type', 'application/json')
  const id = /^\/api\/programmes\/([\w.-]{1,100})$/.exec(pathname)?.[1]
  const personal = pathname === '/api/recommendations'
  if (personal) response.setHeader('Cache-Control', 'private, no-store')
  const favourites = pathname === '/api/me/favourites'
  const privateData = favourites || pathname === '/api/me/profile'
  if (!privateData && !personal && !id && !['/api/health', '/api/programmes', '/api/catalog-options', '/api/me'].includes(pathname)) {
    response.statusCode = 404
    return response.end(JSON.stringify({ error: 'Not found' }))
  }
  const methods = privateData ? ['GET', 'PUT', 'DELETE'] : [personal ? 'POST' : 'GET']
  if (!methods.includes(request.method ?? '')) {
    response.statusCode = 405
    response.setHeader('Allow', methods.join(', '))
    return response.end(JSON.stringify({ error: 'Method not allowed' }))
  }
  if (pathname === '/api/health') return response.end(JSON.stringify({ ok: true }))
  if (pathname === '/api/me' || privateData) {
    response.setHeader('Cache-Control', 'private, no-store')
    try {
      const ownerId = await verifiedOwner(request.headers.authorization)
      if (!ownerId) {
        response.statusCode = 401
        return response.end(JSON.stringify({ error: 'Unauthorized' }))
      }
      if (!privateData) return response.end(JSON.stringify({ ownerId }))
      if (favourites) {
        if (request.method === 'GET' && searchParams.get('view') === 'cards') {
          const saved = await listProgrammes(1, '', {
            countries: [], field: '', language: '', maxFee: null, savedBy: ownerId,
          }, 'name', null)
          return response.end(JSON.stringify(saved.items))
        }
        if (request.method === 'GET') return response.end(JSON.stringify(await favouriteIds(ownerId)))
        const programmeId = searchParams.get('programmeId') ?? ''
        if (!/^[\w.-]{1,100}$/.test(programmeId)) {
          response.statusCode = 400
          return response.end(JSON.stringify({ error: 'Invalid programme' }))
        }
        const ok = await changeFavourite(ownerId, programmeId, request.method === 'PUT')
        if (!ok) response.statusCode = 404
        return response.end(JSON.stringify({ ok }))
      }
      if (request.method === 'GET') return response.end(JSON.stringify(await loadProfile(ownerId)))
      if (request.method === 'DELETE') {
        await clearProfile(ownerId)
        return response.end(JSON.stringify({ ok: true }))
      }
      const answers = await readPreferences(request)
      if (!answers) {
        response.statusCode = 400
        return response.end(JSON.stringify({ error: 'Invalid preferences' }))
      }
      await saveProfile(ownerId, answers)
      return response.end(JSON.stringify({ ok: true }))
    } catch {
      response.statusCode = 503
      return response.end(JSON.stringify({ error: 'Auth unavailable' }))
    }
  }

  const page = Number(searchParams.get('page') ?? 1)
  const query = (searchParams.get('q') ?? '').trim().replace(/\s+/g, ' ')
  const countries = searchParams.getAll('country')
  const field = searchParams.get('field') ?? ''
  const language = searchParams.get('language') ?? ''
  const fee = searchParams.get('maxFee') ?? ''
  const sort = searchParams.get('sort') ?? (personal ? 'match' : 'name')
  if (!isSort(sort) && !(personal && sort === 'match')) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Invalid sort' }))
  }
  if (countries.length > 250 || [...countries, field, language].some(code => code.length > 100)
      || (fee && !/^\d{1,10}(\.\d{1,2})?$/.test(fee))) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Invalid filters' }))
  }
  if (query.length > 200) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Query too long' }))
  }
  if (!Number.isInteger(page) || page < 1 || page > 1_000_000) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Invalid page' }))
  }
  const student = personal ? await readPreferences(request) : null
  if (personal && !student) {
    response.statusCode = 400
    return response.end(JSON.stringify({ error: 'Invalid preferences' }))
  }
  try {
    const data = id ? await getProgramme(id)
      : pathname === '/api/catalog-options' ? await filterOptions(searchParams.has('questionnaire'), searchParams.has('bachelor'))
      : await listProgrammes(page, query, { countries, field, language, maxFee: fee ? Number(fee) : null }, sort, student)
    if (!data) {
      response.statusCode = 404
      return response.end(JSON.stringify({ error: 'Not found' }))
    }
    response.end(JSON.stringify(data))
  } catch {
    response.statusCode = 503
    response.end(JSON.stringify({ error: 'Catalogue unavailable' }))
  }
}

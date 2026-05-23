import { defineEventHandler, getRouterParam } from 'h3'
import { requireFamily } from '../../utils/db'

export default defineEventHandler((event) => {
  const family = requireFamily(getRouterParam(event, 'code'))

  return {
    code: family.code,
    name: family.name
  }
})

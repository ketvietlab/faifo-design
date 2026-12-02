import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchItems } from '../site/search.ts'

const items = [
  {
    title: 'Button',
    description: 'Commands and navigation actions.',
    route: '/components/button/',
    section: 'General',
    keywords: 'Button IconButton LinkButton',
  },
  {
    title: 'ContextButton',
    description: 'Selects the workspace context.',
    route: '/components/context-button/',
    section: 'General',
    keywords: 'ContextButton',
  },
  {
    title: 'Colour',
    description: 'Semantic colour roles for a button and more.',
    route: '/design/colour/',
    section: 'Design',
    keywords: 'Surfaces Text Accent',
  },
]

test('an exact title leads, then a name a page documents, then prose', () => {
  assert.deepEqual(
    searchItems(items, 'button').map((item) => item.title),
    ['Button', 'ContextButton', 'Colour'],
  )
  assert.deepEqual(
    searchItems(items, 'iconbutton').map((item) => item.title),
    ['Button'],
  )
})

test('every term must match, and an empty query finds nothing', () => {
  assert.deepEqual(
    searchItems(items, 'button workspace').map((item) => item.title),
    ['ContextButton'],
  )
  assert.deepEqual(searchItems(items, '   '), [])
  assert.deepEqual(searchItems(items, 'zzz'), [])
  assert.equal(searchItems(items, 'b', 1).length, 1)
})

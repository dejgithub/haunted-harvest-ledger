import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'src')
const localeFiles = new Set([
  path.join(srcDir, 'locales', 'en.ts'),
  path.join(srcDir, 'locales', 'am.ts'),
])

const KEY_PATTERN = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/
const TRANSLATION_CALLS = new Set(['translate', 't', 'notify'])
const VISIBLE_JSX_ATTRIBUTES = new Set([
  'alt',
  'aria-label',
  'label',
  'placeholder',
  'title',
])

const failures = []

function fail(message) {
  failures.push(message)
}

function walk(dir) {
  const found = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      found.push(...walk(full))
      continue
    }
    if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) found.push(full)
  }
  return found
}

function parse(file) {
  const text = readFileSync(file, 'utf8')
  return ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
}

function visit(node, callback) {
  callback(node)
  node.forEachChild((child) => visit(child, callback))
}

function literalText(node) {
  if (!node || !ts.isStringLiteralLike(node)) return undefined
  return node.text
}

function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

function relative(file) {
  return path.relative(root, file).replace(/\\/g, '/')
}

function readDictionary(file, name) {
  const sourceFile = parse(file)
  const entries = new Map()
  let found = false

  visit(sourceFile, (node) => {
    if (found || !ts.isVariableDeclaration(node)) return
    if (node.name.getText(sourceFile) !== name) return
    if (!node.initializer) return
    const initializer = ts.isAsExpression(node.initializer)
      ? node.initializer.expression
      : node.initializer
    if (!ts.isObjectLiteralExpression(initializer)) return

    for (const property of initializer.properties) {
      if (!ts.isPropertyAssignment(property)) continue
      const key = literalText(property.name)
      if (key === undefined) continue
      if (entries.has(key)) fail(`${relative(file)} defines the key "${key}" more than once.`)
      entries.set(key, literalText(property.initializer) ?? '')
    }
    found = true
  })

  if (!found) fail(`Could not find the ${name} dictionary in ${relative(file)}.`)
  return entries
}

function placeholders(value) {
  return [...(value.match(/\{(\w+)\}/g) ?? [])].sort().join(',')
}

const english = readDictionary(path.join(srcDir, 'locales', 'en.ts'), 'en')
const amharic = readDictionary(path.join(srcDir, 'locales', 'am.ts'), 'am')
const usedKeys = new Map()
const inlineText = []

for (const file of walk(srcDir)) {
  if (localeFiles.has(file)) continue
  const sourceFile = parse(file)

  visit(sourceFile, (node) => {
    const literal = literalText(node)
    if (literal !== undefined && KEY_PATTERN.test(literal)) {
      const files = usedKeys.get(literal) ?? new Set()
      files.add(relative(file))
      usedKeys.set(literal, files)
    }

    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = node.expression.text
      if (TRANSLATION_CALLS.has(name)) {
        const key = literalText(node.arguments[name === 'notify' ? 0 : 1])
        if (key !== undefined) {
          const files = usedKeys.get(key) ?? new Set()
          files.add(relative(file))
          usedKeys.set(key, files)
        }
      }
    }

    const jsxText = ts.isJsxText(node) ? node.text.trim() : ''
    if (jsxText && /[\p{L}\p{N}]/u.test(jsxText)) {
      inlineText.push({
        file: relative(file),
        line: lineOf(sourceFile, node),
        snippet: jsxText.slice(0, 60),
      })
    }

    if (ts.isJsxAttribute(node) && VISIBLE_JSX_ATTRIBUTES.has(node.name.getText(sourceFile))) {
      const value = literalText(node.initializer)
      if (value !== undefined && value.trim()) {
        inlineText.push({
          file: relative(file),
          line: lineOf(sourceFile, node),
          snippet: `${node.name.getText(sourceFile)}="${value.slice(0, 60)}"`,
        })
      }
    }
  })
}

for (const key of english.keys()) {
  if (!amharic.has(key)) fail(`Missing Amharic key: "${key}" (src/locales/am.ts).`)
}

for (const key of amharic.keys()) {
  if (!english.has(key)) fail(`Amharic key "${key}" has no English source (src/locales/en.ts).`)
}

for (const [dictionaryName, dictionary] of [
  ['en', english],
  ['am', amharic],
]) {
  for (const [key, value] of dictionary) {
    if (!value.trim()) fail(`src/locales/${dictionaryName}.ts has an empty value for "${key}".`)
  }
}

for (const [key, value] of english) {
  if (!amharic.has(key)) continue
  const englishVars = placeholders(value)
  const amharicVars = placeholders(amharic.get(key) ?? '')
  if (englishVars !== amharicVars) {
    fail(`Placeholder mismatch for "${key}": en {${englishVars}} vs am {${amharicVars}}.`)
  }
}

for (const [key, files] of usedKeys) {
  if (!english.has(key)) {
    fail(`Translation key "${key}" used in ${[...files].join(', ')} is missing from src/locales/en.ts.`)
  }
  if (!amharic.has(key)) {
    fail(`Translation key "${key}" used in ${[...files].join(', ')} is missing from src/locales/am.ts.`)
  }
}

for (const item of inlineText) {
  fail(`Inline UI text in ${item.file}:${item.line} ("${item.snippet}"). Add a key to en.ts and am.ts and use translate(language, key).`)
}

if (failures.length) {
  console.error(`i18n check failed (${failures.length} problem${failures.length === 1 ? '' : 's'}):`)
  for (const message of failures) console.error(`- ${message}`)
  process.exit(1)
}

console.log(`i18n check passed (${english.size} keys in en.ts and am.ts).`)

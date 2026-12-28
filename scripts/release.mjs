// Publica una versión de OneTab en un solo comando:
//
//   node scripts/release.mjs 4.4 --key ruta/a/OneTab-key.pem
//
// Hace, en orden: tipos y pruebas, subida de la versión en todos los sitios
// donde vive (wxt.config.ts, updates.xml, package.json, package-lock.json y
// el título del README), compilación, firma CRX3 de dist/OneTab.crx con la
// clave de siempre y verificación de la firma y del ID contra updates.xml.
// La clave se lee de la ruta indicada y nunca se copia ni se imprime.
// Requiere que CHANGELOG.md ya tenga la sección de la versión nueva.

import { spawnSync } from 'node:child_process'
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { deflateRawSync } from 'node:zlib'

const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '')
const args = process.argv.slice(2)
const version = args.find((a) => /^\d+\.\d+$/.test(a))
const keyFlag = args.indexOf('--key')
const keyPath = keyFlag >= 0 ? args[keyFlag + 1] : process.env.ONETAB_KEY

if (!version || !keyPath) {
    console.error('Uso: node scripts/release.mjs <versión X.Y> --key <ruta al .pem>')
    process.exit(1)
}

function run(cmd, cmdArgs) {
    const bin = process.platform === 'win32' && cmd === 'npm' ? 'npm.cmd' : cmd
    const r = spawnSync(bin, cmdArgs, { cwd: root, stdio: 'inherit' })
    if (r.status !== 0) {
        console.error(`Fallo en: ${cmd} ${cmdArgs.join(' ')}`)
        process.exit(r.status ?? 1)
    }
}

function edit(file, pattern, replacement) {
    const path = join(root, file)
    const before = readFileSync(path, 'utf8')
    if (!pattern.test(before)) {
        console.error(`No se ha encontrado la versión en ${file}; no se toca nada más.`)
        process.exit(1)
    }
    writeFileSync(path, before.replace(pattern, replacement))
}

// El registro de cambios manda: sin sección para esta versión, no se publica.
const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8')
if (!new RegExp(`^## ${version.replace('.', '\\.')}\\s*$`, 'm').test(changelog)) {
    console.error(`CHANGELOG.md no tiene sección "## ${version}". Escríbela primero.`)
    process.exit(1)
}

console.log('== Tipos y pruebas ==')
run('npm', ['run', 'check'])
run('npm', ['test'])

console.log(`== Versión ${version} en todos los sitios ==`)
edit('wxt.config.ts', /manifest\.version = '[\d.]+'/, `manifest.version = '${version}'`)
edit('updates.xml', /(updatecheck[^>]*version=')[\d.]+(')/, `$1${version}$2`)
edit('README.md', /^# OneTab [\d.]+/m, `# OneTab ${version}`)
const pkgPath = join(root, 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
pkg.version = `${version}.0`
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 4)}\n`)
const lockPath = join(root, 'package-lock.json')
let lock = readFileSync(lockPath, 'utf8')
lock = lock.replace(/"version": "[\d.]+"/, `"version": "${version}.0"`)
lock = lock.replace(/("": \{\s*"name": "onetab",\s*"version": )"[\d.]+"/, `$1"${version}.0"`)
writeFileSync(lockPath, lock)

console.log('== Compilación ==')
run('npm', ['run', 'build'])
const buildDir = join(root, 'output', 'chrome-mv3')
const manifest = JSON.parse(readFileSync(join(buildDir, 'manifest.json'), 'utf8'))
if (manifest.version !== version) {
    console.error(`El manifiesto compilado dice ${manifest.version}, no ${version}.`)
    process.exit(1)
}

// --- ZIP (sin dependencias: deflate de zlib y CRC32 propio) ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
})
function crc32(buf) {
    let c = 0xffffffff
    for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
}
function zipDir(dir) {
    const files = []
    const walk = (d) => {
        for (const name of readdirSync(d).sort()) {
            const path = join(d, name)
            if (statSync(path).isDirectory()) walk(path)
            else files.push(path)
        }
    }
    walk(dir)
    const chunks = []
    const central = []
    let offset = 0
    for (const path of files) {
        const name = relative(dir, path).split('\\').join('/')
        const data = readFileSync(path)
        const compressed = deflateRawSync(data, { level: 9 })
        const crc = crc32(data)
        const nameBuf = Buffer.from(name)
        const local = Buffer.alloc(30)
        local.writeUInt32LE(0x04034b50, 0)
        local.writeUInt16LE(20, 4)
        local.writeUInt16LE(0x0800, 6) // nombres en UTF-8
        local.writeUInt16LE(8, 8) // deflate
        local.writeUInt32LE(crc, 14)
        local.writeUInt32LE(compressed.length, 18)
        local.writeUInt32LE(data.length, 22)
        local.writeUInt16LE(nameBuf.length, 26)
        chunks.push(local, nameBuf, compressed)
        const entry = Buffer.alloc(46)
        entry.writeUInt32LE(0x02014b50, 0)
        entry.writeUInt16LE(20, 4)
        entry.writeUInt16LE(20, 6)
        entry.writeUInt16LE(0x0800, 8)
        entry.writeUInt16LE(8, 10)
        entry.writeUInt32LE(crc, 16)
        entry.writeUInt32LE(compressed.length, 20)
        entry.writeUInt32LE(data.length, 24)
        entry.writeUInt16LE(nameBuf.length, 28)
        entry.writeUInt32LE(offset, 42)
        central.push(entry, nameBuf)
        offset += local.length + nameBuf.length + compressed.length
    }
    const centralBuf = Buffer.concat(central)
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0)
    end.writeUInt16LE(files.length, 8)
    end.writeUInt16LE(files.length, 10)
    end.writeUInt32LE(centralBuf.length, 12)
    end.writeUInt32LE(offset, 16)
    return Buffer.concat([...chunks, centralBuf, end])
}

// --- Firma CRX3 ---
function varint(n) {
    const bytes = []
    do {
        let b = n % 128
        n = Math.floor(n / 128)
        if (n > 0) b += 128
        bytes.push(b)
    } while (n > 0)
    return Buffer.from(bytes)
}
const field = (num, data) => Buffer.concat([varint(num * 8 + 2), varint(data.length), data])

const privateKey = createPrivateKey(readFileSync(keyPath))
const publicDer = createPublicKey(privateKey).export({ type: 'spki', format: 'der' })
const crxId = createHash('sha256').update(publicDer).digest().subarray(0, 16)
const extId = [...crxId].map((b) => String.fromCharCode(97 + (b >> 4)) + String.fromCharCode(97 + (b & 15))).join('')

const updates = readFileSync(join(root, 'updates.xml'), 'utf8')
const updatesVersion = updates.match(/updatecheck[^>]*version='([\d.]+)'/)?.[1]
if (updatesVersion !== version) {
    console.error(`updates.xml anuncia ${updatesVersion}, no ${version}. No se firma.`)
    process.exit(1)
}
const appId = updates.match(/appid='([a-p]{32})'/)?.[1]
if (appId !== extId) {
    console.error(`La clave da el ID ${extId} y updates.xml espera ${appId}. No es la clave de siempre; no se firma.`)
    process.exit(1)
}

const zip = zipDir(buildDir)
const signedData = field(1, crxId)
const toSign = Buffer.concat([
    Buffer.from('CRX3 SignedData\0'),
    (() => { const b = Buffer.alloc(4); b.writeUInt32LE(signedData.length); return b })(),
    signedData,
    zip,
])
const signature = sign('sha256', toSign, privateKey)
if (!verify('sha256', toSign, createPublicKey(privateKey), signature)) {
    console.error('La firma no verifica. No se escribe el .crx.')
    process.exit(1)
}
const proof = Buffer.concat([field(1, publicDer), field(2, signature)])
const header = Buffer.concat([field(2, proof), field(10000, signedData)])
const head = Buffer.alloc(12)
head.write('Cr24', 0)
head.writeUInt32LE(3, 4)
head.writeUInt32LE(header.length, 8)
const crx = Buffer.concat([head, header, zip])
writeFileSync(join(root, 'dist', 'OneTab.crx'), crx)

console.log(`== OneTab ${version} firmado ==`)
console.log(`ID: ${extId} (coincide con updates.xml)`)
console.log(`dist/OneTab.crx: ${crx.length} bytes, SHA-256 ${createHash('sha256').update(crx).digest('hex')}`)
console.log('Firma verificada. Falta subir código, dist/OneTab.crx y updates.xml, en ese orden.')

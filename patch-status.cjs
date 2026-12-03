const fs = require('fs')
const f = 'src/Socket/messages-send.ts'
let c = fs.readFileSync(f, 'utf8')

if (c.includes('const likeStatus')) {
  console.log('Already patched, nothing to do.')
  process.exit(0)
}

const a1 = '\tconst waUploadToServer = getWAUploadToServer(config, refreshMediaConn)'
const a2 = '\t\trefreshMediaConn,'
const count = (s, t) => s.split(t).length - 1
if (count(c, a1) !== 1 || count(c, a2) !== 1) {
  console.log('Could not find the anchor lines exactly once. Nothing changed.')
  process.exit(1)
}

let block = `  /** Mark a status as viewed */
  const viewStatus = async (key: WAMessageKey) => {
    if (key.remoteJid !== 'status@broadcast' || key.fromMe) {
      throw new Boom('viewStatus expects a status key from someone else')
    }

    await readMessages([key])
  }

  /** View a status and react to it (like) */
  const likeStatus = async (key: WAMessageKey, emoji = '\u2764\uFE0F') => {
    if (key.remoteJid !== 'status@broadcast' || key.fromMe || !key.participant) {
      throw new Boom('likeStatus expects a status key from someone else')
    }

    const me = jidNormalizedUser(authState.creds.me!.id)

    await readMessages([key])

    return relayMessage(
      'status@broadcast',
      {
        reactionMessage: {
          key,
          text: emoji,
          senderTimestampMs: Date.now()
        }
      },
      { statusJidList: [key.participant, me] }
    )
  }

`
block = block.replace(/^( {2})+/gm, m => '\t'.repeat(m.length / 2))

c = c.replace(a1, () => block + a1)
c = c.replace(a2, () => '\t\tviewStatus,\n\t\tlikeStatus,\n' + a2)

fs.writeFileSync(f, c, 'utf8')
console.log('Patched OK: viewStatus and likeStatus added.')

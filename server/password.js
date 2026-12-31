// Asks for a new password in the terminal. It is never taken from the command, where it would stay in the terminal's history
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

const LEAST = 12

export async function newPassword(name) {
  // What is typed is not shown
  const silent = new Writable({ write: (_, __, done) => done() })
  const input = createInterface({ input: process.stdin, output: silent, terminal: Boolean(process.stdin.isTTY) })
  const lines = input[Symbol.asyncIterator]()
  const ask = async (question) => {
    process.stdout.write(question)
    const { value } = await lines.next()
    process.stdout.write('\n')
    return value ?? ''
  }
  try {
    const password = await ask(`New password for ${name} (at least ${LEAST} letters, not shown): `)
    if (password.length < LEAST || password.length > 200) throw new Error(`Not saved: the password must have at least ${LEAST} letters`)
    if ((await ask('The same password again: ')) !== password) throw new Error('Not saved: the two were not the same')
    return password
  } finally {
    input.close()
  }
}

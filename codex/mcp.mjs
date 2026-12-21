import { createInterface } from 'node:readline'
import { backend, runDecide } from './router.mjs'
import { MAX_STATES } from '../hooks/systemone.ts'

const tool = {
  name: 'decide',
  description: 'Classify, score or answer yes/no about supplied text using ' + backend + '. Sends state and questions to that backend.',
  inputSchema: {
    type: 'object', required: ['questions'],
    properties: {
      state: { description: 'Text or JSON to judge.' },
      states: { type: 'array', minItems: 1, maxItems: MAX_STATES, items: {}, description: 'Batch instead of state.' },
      questions: {
        type: 'object', additionalProperties: {
          type: 'object', required: ['type', 'instructions'],
          properties: {
            type: { enum: ['choice', 'score', 'noul'] },
            instructions: { type: 'string' },
            criteria: { description: 'choice: option to description map. score: ordered list of levels. noul: optional true/false descriptions.' },
          },
        },
      },
    },
  },
}

async function respond({ method, params }) {
  switch (method) {
    case 'initialize':
      return { protocolVersion: params.protocolVersion, capabilities: { tools: {} },
        serverInfo: { name: 'shiotomo-mod', version: '0.5.0' } }
    case 'ping': return {}
    case 'tools/list': return { tools: ['laya', 'jev'].includes(backend) ? [tool] : [] }
    case 'tools/call':
      if (params?.name !== 'decide') return
      try {
        const result = await runDecide(JSON.stringify(params.arguments || {}))
        return { content: [{ type: 'text', text: JSON.stringify(result) }] }
      } catch (error) {
        return { isError: true, content: [{ type: 'text', text: error.message }] }
      }
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  const reply = { jsonrpc: '2.0', id: null }
  try {
    const request = JSON.parse(line.trim())
    if (request.id === undefined) continue
    reply.id = request.id
    reply.result = await respond(request)
    if (!reply.result) reply.error = { code: -32601, message: 'Unknown method or tool' }
  } catch (error) {
    reply.error = { code: -32600, message: error.message }
  }
  console.log(JSON.stringify(reply))
}


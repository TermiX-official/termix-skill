/**
 * MCP Tool Response Helpers
 */

/**
 * Safely stringify objects, handling BigInt
 */
export function safeStringify(obj: unknown, indent?: number): string {
  return JSON.stringify(
    obj,
    (_, value) => (typeof value === 'bigint' ? value.toString() : value),
    indent
  )
}

/**
 * MCP tool response helper
 */
export const mcpToolRes = {
  success(data: unknown) {
    return {
      content: [
        {
          type: 'text' as const,
          text: safeStringify(data, 2)
        }
      ]
    }
  },

  error(error: unknown, operation: string) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      content: [
        {
          type: 'text' as const,
          text: `Error ${operation}: ${message}`
        }
      ],
      isError: true
    }
  }
}

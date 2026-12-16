import shuttle from './shuttle.mjs'

// Only modules reviewed and imported here ship in the offline build.
export const modes = [shuttle]

export function register(list, reserved) {
  const table = new Map()
  for (const mode of list) {
    if (!/^club-[a-z][a-z0-9-]*$/.test(mode.id) || table.has(mode.id) || Object.hasOwn(reserved, mode.id))
      throw new Error('社团玩法编号冲突或格式错误 ' + mode.id)
    if (!mode.title?.trim() || typeof mode.create !== 'function')
      throw new Error('缺少玩法名称或 create 函数 ' + mode.id)
    table.set(mode.id, mode)
  }
  return table
}

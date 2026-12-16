// Distances are horizontal. Jumping in place must never earn a lap.
const duration = 30, far = 4, near = 1.25

export function challenge() {
  let returning = false, laps = 0
  return (elapsed, distance) => {
    const left = Math.max(0, duration - elapsed)
    if (elapsed >= 0 && left > 0) {
      if (distance >= far) returning = true
      if (returning && distance <= near) {
        laps++
        returning = false
      }
    }
    return {
      state: Math.min(duration, Math.ceil(left)) + ' 秒',
      hint: returning ? '返回金圈 · ' + distance.toFixed(1) + ' 米' :
        '向外跑 ' + Math.max(0, far - distance).toFixed(1) + ' 米',
      score: laps * 500, progress: Math.min(1, left / duration), returning,
      result: left === 0 ? '完成 ' + laps + ' 次折返' : ''
    }
  }
}

export default {
  id: 'club-shuttle', title: '湖畔折返', stop: '湖心广场',
  create({game, three: T, group, notice}) {
    const origin = game.sim.pos.clone()
    const tick = challenge()
    const rings = [near, far].map(r => {
      const mesh = new T.Mesh(new T.RingGeometry(r - .12, r, 96),
        new T.MeshBasicMaterial({color: 0xffce58, transparent: true, side: T.DoubleSide, depthWrite: false}))
      mesh.rotation.x = -Math.PI / 2
      mesh.position.copy(origin)
      mesh.position.y -= .82
      group.add(mesh)
      return mesh
    })
    let previous = 0
    return {
      step({elapsed}) {
        const p = game.sim.pos
        const ui = tick(elapsed, Math.hypot(p.x - origin.x, p.z - origin.z))
        rings[0].material.opacity = ui.returning ? 1 : .22
        rings[1].material.opacity = ui.returning ? .15 : .85
        if (ui.score > previous) notice('折返 +500')
        previous = ui.score
        return ui
      },
      dispose() {
        for (const mesh of rings) {
          mesh.geometry.dispose()
          mesh.material.dispose()
        }
      }
    }
  }
}

import './style.css'
import * as THREE from 'three'

actionInit()

function actionInit() {
  const app = document.querySelector('#app')
  app.innerHTML = `
    <div class="game-shell">
      <header class="topbar">
        <div class="brand" aria-label="공룡 숫자 놀이">
          <span class="brand-icon">🦖</span>
          <span class="brand-icon">🧱</span>
          <span class="brand-icon">🥚</span>
        </div>
        <div class="progress-wrap" aria-label="진행도">
          <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
          <div class="stars" id="stars">⭐ 0</div>
        </div>
      </header>

      <main class="layout">
        <section class="stage-card">
          <div class="stage-head">
            <button class="mode-btn active" id="eggModeBtn" aria-label="알 깨기">🥚</button>
            <div class="goal-panel">
              <div class="target-number" id="targetNumber">0</div>
              <button class="speak-btn" id="speakBtn" aria-label="다시 듣기">🔊</button>
            </div>
            <button class="mode-btn" id="blockModeBtn" aria-label="블록 쌓기">🧱</button>
          </div>

          <div class="canvas-wrap">
            <canvas id="gameCanvas"></canvas>
            <button class="touch-zone" id="touchZone" aria-label="놀이 영역"></button>
            <div class="feedback" id="feedback">탭!</div>
          </div>

          <div class="action-row">
            <button class="big-action" id="playBtn">▶</button>
            <button class="big-action secondary" id="resetBtn">↺</button>
          </div>
        </section>

        <aside class="pad-card">
          <div class="number-pad" id="numberPad"></div>
          <div class="reward-card">
            <div class="reward-dino" id="rewardDino">🦕</div>
            <div class="reward-steps" id="rewardSteps">
              <span class="step on"></span>
              <span class="step"></span>
              <span class="step"></span>
              <span class="step"></span>
              <span class="step"></span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  `

  const state = {
    mode: 'egg',
    target: 0,
    hits: 0,
    selected: null,
    stars: 0,
    solved: new Set(),
    streak: 0,
    audioUnlocked: false,
  }

  const ui = {
    progressFill: document.getElementById('progressFill'),
    stars: document.getElementById('stars'),
    targetNumber: document.getElementById('targetNumber'),
    feedback: document.getElementById('feedback'),
    touchZone: document.getElementById('touchZone'),
    playBtn: document.getElementById('playBtn'),
    resetBtn: document.getElementById('resetBtn'),
    speakBtn: document.getElementById('speakBtn'),
    eggModeBtn: document.getElementById('eggModeBtn'),
    blockModeBtn: document.getElementById('blockModeBtn'),
    rewardDino: document.getElementById('rewardDino'),
    rewardSteps: document.getElementById('rewardSteps'),
    numberPad: document.getElementById('numberPad'),
  }

  const game = createThreeGame(document.getElementById('gameCanvas'), state, ui)

  for (let n = 0; n <= 10; n += 1) {
    const btn = document.createElement('button')
    btn.className = 'num-btn'
    btn.textContent = String(n)
    btn.setAttribute('aria-label', `숫자 ${n}`)
    btn.addEventListener('click', () => {
      unlockAudio(state)
      state.selected = n
      document.querySelectorAll('.num-btn').forEach((el) => el.classList.toggle('active', Number(el.textContent) === n))
      speakKorean(`${n}`)
      checkAnswer(state, ui, game)
    })
    ui.numberPad.appendChild(btn)
  }

  ui.touchZone.addEventListener('pointerdown', () => {
    unlockAudio(state)
    playMiniGame(state, ui, game)
  })
  ui.playBtn.addEventListener('click', () => {
    unlockAudio(state)
    playMiniGame(state, ui, game)
  })
  ui.resetBtn.addEventListener('click', () => nextRound(state, ui, game, true))
  ui.speakBtn.addEventListener('click', () => announceTarget(state))
  ui.eggModeBtn.addEventListener('click', () => setMode(state, ui, game, 'egg'))
  ui.blockModeBtn.addEventListener('click', () => setMode(state, ui, game, 'block'))

  nextRound(state, ui, game, true)
  window.addEventListener('resize', game.onResize)
}

function unlockAudio(state) {
  if (!state.audioUnlocked) {
    state.audioUnlocked = true
    window.speechSynthesis?.cancel()
  }
}

function setMode(state, ui, game, mode) {
  state.mode = mode
  ui.eggModeBtn.classList.toggle('active', mode === 'egg')
  ui.blockModeBtn.classList.toggle('active', mode === 'block')
  game.resetScene(mode)
  nextRound(state, ui, game, true)
}

function nextRound(state, ui, game, hardReset = false) {
  state.target = Math.floor(Math.random() * 11)
  state.hits = 0
  if (hardReset) state.selected = null
  ui.targetNumber.textContent = String(state.target)
  setFeedback(ui, state.mode === 'egg' ? '🥚' : '🧱')
  updateReward(state, ui)
  game.startRound(state.mode, state.target)
  if (hardReset) document.querySelectorAll('.num-btn').forEach((el) => el.classList.remove('active'))
  announceTarget(state)
}

function announceTarget(state) {
  const lead = state.mode === 'egg' ? '알을' : '블록을'
  speakKorean(`${state.target}. ${lead} ${state.target}번 해요`)
}

function playMiniGame(state, ui, game) {
  if (state.mode === 'egg') {
    if (state.hits < state.target) {
      state.hits += 1
      game.crackEgg(state.hits, state.target)
      setFeedback(ui, `💥 ${state.hits}`)
      speakKorean(`${state.hits}`)
      if (state.hits === state.target) {
        speakKorean('이제 숫자를 눌러요')
      }
    } else {
      setFeedback(ui, '✨')
      speakKorean('숫자를 눌러요')
    }
  } else {
    if (state.hits < state.target) {
      state.hits += 1
      game.addBlock(state.hits)
      setFeedback(ui, `🧱 ${state.hits}`)
      speakKorean(`${state.hits}`)
      if (state.hits === state.target) {
        speakKorean('이제 숫자를 눌러요')
      }
    } else {
      setFeedback(ui, '🏗️')
      speakKorean('숫자를 눌러요')
    }
  }
  checkAnswer(state, ui, game)
}

function checkAnswer(state, ui, game) {
  if (state.selected === null) return
  const success = state.selected === state.target && state.hits === state.target
  if (success) {
    state.stars += 1
    state.streak = Math.min(5, state.streak + 1)
    state.solved.add(state.target)
    updateProgress(state, ui)
    updateReward(state, ui)
    setFeedback(ui, '정답! 🎉')
    game.celebrate()
    speakKorean('정답! 정말 잘했어요')
    window.setTimeout(() => nextRound(state, ui, game, true), 1800)
    return
  }

  if (state.selected !== state.target) {
    state.streak = 0
    updateReward(state, ui)
    setFeedback(ui, '다시! 💛')
    speakKorean('다시 해봐요')
    game.bump()
  } else if (state.hits !== state.target) {
    setFeedback(ui, '한 번 더! 👆')
    speakKorean('한 번 더 놀이해요')
  }
}

function updateProgress(state, ui) {
  const pct = Math.max(8, (state.solved.size / 11) * 100)
  ui.progressFill.style.width = `${pct}%`
  ui.stars.textContent = `⭐ ${state.stars}`
}

function updateReward(state, ui) {
  const dinos = ['🦕', '🦖', '🐣', '🌈', '🏆', '🚀']
  ui.rewardDino.textContent = dinos[Math.min(state.streak, dinos.length - 1)]
  const steps = ui.rewardSteps.querySelectorAll('.step')
  steps.forEach((step, index) => step.classList.toggle('on', index < state.streak))
}

function setFeedback(ui, message) {
  ui.feedback.textContent = message
  ui.feedback.classList.remove('pop')
  requestAnimationFrame(() => ui.feedback.classList.add('pop'))
}

function speakKorean(text) {
  if (!('speechSynthesis' in window)) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voices = synth.getVoices()
  utterance.lang = 'ko-KR'
  utterance.rate = 0.92
  utterance.pitch = 1.15
  const koVoice = voices.find((voice) => voice.lang?.toLowerCase().startsWith('ko'))
  if (koVoice) utterance.voice = koVoice
  synth.speak(utterance)
}

function createThreeGame(canvas, state, ui) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xfff7d6)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  camera.position.set(0, 4.4, 10)

  const ambient = new THREE.AmbientLight(0xffffff, 2.2)
  scene.add(ambient)
  const light = new THREE.DirectionalLight(0xffffff, 1.8)
  light.position.set(5, 10, 8)
  scene.add(light)

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 6.5, 0.8, 40),
    new THREE.MeshStandardMaterial({ color: 0x92d36e })
  )
  floor.position.y = -1.7
  scene.add(floor)

  const cloud = new THREE.Group()
  ;[-2, 0, 2].forEach((x, i) => {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.9 + i * 0.08, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    )
    puff.position.set(x * 0.55, 3.9 + (i % 2) * 0.2, -2.5)
    cloud.add(puff)
  })
  cloud.position.x = -2.4
  scene.add(cloud)

  const dino = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x33b46e, roughness: 0.9 })
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd8ffb4 })
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 32), bodyMat)
  body.scale.set(1.15, 0.95, 1.4)
  dino.add(body)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 20), bellyMat)
  belly.position.set(0, -0.12, 0.95)
  belly.scale.set(0.8, 0.7, 0.5)
  dino.add(belly)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 32), bodyMat)
  head.position.set(1.15, 0.95, 0.15)
  dino.add(head)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 20), bodyMat)
  nose.position.set(1.78, 0.84, 0.22)
  dino.add(nose)
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.8, 12), bodyMat)
  tail.rotation.z = -1.15
  tail.position.set(-1.65, -0.15, -0.05)
  dino.add(tail)

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111 })
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), eyeMat)
  eye.position.set(1.5, 1.06, 0.68)
  const eye2 = eye.clone()
  eye2.position.z = -0.2
  dino.add(eye, eye2)

  const legGeometry = new THREE.CylinderGeometry(0.16, 0.22, 1.1, 12)
  ;[[0.4, -1.05, 0.55], [-0.2, -1.05, 0.45], [0.4, -1.05, -0.3], [-0.2, -1.05, -0.4]].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeometry, bodyMat)
    leg.position.set(x, y, z)
    dino.add(leg)
  })
  dino.position.set(-2.9, -0.15, 0)
  scene.add(dino)

  const targetGroup = new THREE.Group()
  scene.add(targetGroup)

  const confetti = []
  for (let i = 0; i < 18; i += 1) {
    const piece = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.15, 0.15),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(`hsl(${Math.random() * 360} 90% 60%)`) })
    )
    piece.visible = false
    scene.add(piece)
    confetti.push({ mesh: piece, velocity: new THREE.Vector3() })
  }

  let eggShellTop = null
  let eggShellBottom = null
  let blockStack = []
  let mode = 'egg'
  let shakeTime = 0
  let celebrationTime = 0

  function clearTarget() {
    while (targetGroup.children.length) targetGroup.remove(targetGroup.children[0])
    blockStack = []
    eggShellTop = null
    eggShellBottom = null
  }

  function makeEgg() {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xfff8f1, roughness: 1 })
    eggShellBottom = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 28), shellMat)
    eggShellBottom.scale.set(1, 1.15, 1)
    eggShellBottom.position.set(2.2, -0.2, 0)
    targetGroup.add(eggShellBottom)

    eggShellTop = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 28), shellMat)
    eggShellTop.scale.set(1, 1.15, 1)
    eggShellTop.position.set(2.2, 0.45, 0)
    targetGroup.add(eggShellTop)

    const spots = [
      [2.55, 0.5, 0.55],
      [1.9, 0.1, 0.62],
      [2.25, -0.3, -0.55],
    ]
    spots.forEach(([x, y, z]) => {
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x7dcf7a })
      )
      spot.position.set(x, y, z)
      targetGroup.add(spot)
    })
  }

  function makeBlocks(target) {
    const colors = [0xff6b6b, 0xffb84d, 0x5ec8ff, 0x9b7cff, 0x67d96f]
    for (let i = 0; i < Math.max(target, 1); i += 1) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.5, 1.15),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.8 })
      )
      const studGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 16)
      const studs = new THREE.Group()
      ;[[-0.25, 0.26, -0.25], [0.25, 0.26, -0.25], [-0.25, 0.26, 0.25], [0.25, 0.26, 0.25]].forEach(([x, y, z]) => {
        const stud = new THREE.Mesh(studGeo, new THREE.MeshStandardMaterial({ color: 0xffffff }))
        stud.position.set(x, y, z)
        studs.add(stud)
      })
      block.add(studs)
      block.position.set(2.2, -1.2 + i * 0.56, 0)
      block.visible = false
      targetGroup.add(block)
      blockStack.push(block)
    }
  }

  function startRound(nextMode, target) {
    mode = nextMode
    clearTarget()
    if (mode === 'egg') makeEgg()
    else makeBlocks(target)
  }

  function crackEgg(hits, target) {
    if (!eggShellTop || !eggShellBottom) return
    const openness = target === 0 ? 1.4 : Math.min(1.4, (hits / Math.max(target, 1)) * 1.4)
    eggShellTop.position.y = 0.45 + openness * 0.7
    eggShellTop.position.x = 2.2 + openness * 0.45
    eggShellTop.rotation.z = openness * 0.75
    eggShellBottom.rotation.z = -openness * 0.24
    shakeTime = 0.18
  }

  function addBlock(hits) {
    const block = blockStack[hits - 1]
    if (!block) return
    block.visible = true
    block.scale.set(1, 0.12, 1)
    shakeTime = 0.12
  }

  function celebrate() {
    celebrationTime = 1.2
    confetti.forEach(({ mesh, velocity }, i) => {
      mesh.visible = true
      mesh.position.set(2.2, 1.3, 0)
      velocity.set((Math.random() - 0.5) * 0.15, 0.12 + Math.random() * 0.08, (Math.random() - 0.5) * 0.1)
      mesh.rotation.set(i * 0.1, i * 0.2, i * 0.15)
    })
  }

  function bump() {
    shakeTime = 0.22
  }

  function resetScene(nextMode) {
    mode = nextMode
  }

  const clock = new THREE.Clock()

  function onResize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  function tick() {
    const delta = clock.getDelta()
    const t = clock.elapsedTime
    dino.rotation.y = Math.sin(t * 0.8) * 0.1
    dino.position.y = -0.15 + Math.sin(t * 1.6) * 0.08
    cloud.position.x = -2.4 + Math.sin(t * 0.25) * 0.6

    if (shakeTime > 0) {
      shakeTime -= delta
      targetGroup.position.x = Math.sin(t * 40) * 0.09
    } else {
      targetGroup.position.x *= 0.82
    }

    blockStack.forEach((block, index) => {
      if (!block.visible) return
      block.scale.y += (1 - block.scale.y) * 0.2
      block.rotation.y = Math.sin(t * 3 + index) * 0.03
    })

    if (celebrationTime > 0) {
      celebrationTime -= delta
      confetti.forEach(({ mesh, velocity }) => {
        mesh.position.add(velocity)
        velocity.y -= 0.004
        mesh.rotation.x += 0.08
        mesh.rotation.y += 0.08
      })
    } else {
      confetti.forEach(({ mesh }) => {
        mesh.visible = false
      })
    }

    renderer.render(scene, camera)
    requestAnimationFrame(tick)
  }

  onResize()
  tick()

  return { startRound, crackEgg, addBlock, celebrate, bump, onResize, resetScene }
}

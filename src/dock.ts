import type { Gradient, Rect } from '@mywallpaper/sdk'
import { gradientToCss } from './gradient.ts'
import type { UiStrings } from './i18n.ts'
import { BOLT_PILL_SVG, PHYSICS_ICONS, SHIELD_ICON_SVG, STICKER_DOCK_SVGS } from './stickers.ts'
import { ALL_PHYSICS_MODES, BUILTIN_STICKER_KINDS, type PhysicsMode, type StickerKind } from './types.ts'

export interface DockCallbacks {
  onFireSticker: (kind: StickerKind) => void
  onToggleMute: () => void
  onCyclePhysics: (next: PhysicsMode) => void
  onLayoutDirty: () => void
}

export class BlastDock {
  private readonly root: HTMLDivElement
  private readonly toastEl: HTMLDivElement
  private readonly shell: HTMLElement
  private readonly pillTrigger: HTMLButtonElement
  private readonly pillLabelEl: HTMLSpanElement
  private readonly pillDotEl: HTMLSpanElement
  private readonly bar: HTMLDivElement
  private readonly stickerButtons = new Map<StickerKind, HTMLButtonElement>()
  private readonly customThumbEl: HTMLImageElement
  private readonly customSvgWrap: HTMLSpanElement
  private readonly physicsBtn: HTMLButtonElement
  private readonly physicsIcoEl: HTMLSpanElement
  private readonly physicsLblEl: HTMLSpanElement
  private readonly roomChipEl: HTMLDivElement
  private readonly roomCountEl: HTMLSpanElement
  private readonly muteBtn: HTMLButtonElement
  private readonly muteLblEl: HTMLSpanElement

  private readonly callbacks: DockCallbacks
  private strings: UiStrings
  private autoHideBar: boolean
  private physics: PhysicsMode
  private muted: boolean
  private hovered = false
  private expanded = false
  private lastActiveMs = performance.now()
  private toastHideTimer: number | null = null
  private transitionSyncUntilMs = 0

  constructor(
    strings: UiStrings,
    accent: Gradient,
    opacity: number,
    autoHideBar: boolean,
    physics: PhysicsMode,
    muted: boolean,
    callbacks: DockCallbacks,
  ) {
    this.strings = strings
    this.autoHideBar = autoHideBar
    this.physics = physics
    this.muted = muted
    this.callbacks = callbacks
    this.expanded = !autoHideBar

    this.root = document.createElement('div')
    this.root.className = 'ogb-ui-root'
    this.root.style.opacity = String(opacity)
    this.root.style.setProperty('--ogb-accent', gradientToCss(accent))

    // Brief non-intrusive status toast (Panic Shield feedback)
    this.toastEl = document.createElement('div')
    this.toastEl.className = 'ogb-toast'
    this.toastEl.hidden = true

    // Floating corner shell (morphs between compact pill and expanded reaction bar)
    this.shell = document.createElement('nav')
    this.shell.className = 'ogb-shell'
    this.shell.setAttribute('aria-label', strings.dockAria)

    // Compact corner pill (visible when autoHideBar is collapsed)
    this.pillTrigger = document.createElement('button')
    this.pillTrigger.type = 'button'
    this.pillTrigger.className = 'ogb-pill'
    this.pillTrigger.innerHTML = `<span class="ogb-pill-ico">${BOLT_PILL_SVG}</span><span class="ogb-pill-lbl"></span><span class="ogb-pill-dot" hidden></span>`
    this.pillLabelEl = this.pillTrigger.querySelector('.ogb-pill-lbl') as HTMLSpanElement
    this.pillDotEl = this.pillTrigger.querySelector('.ogb-pill-dot') as HTMLSpanElement
    this.pillTrigger.addEventListener('click', (e) => {
      e.stopPropagation()
      this.setExpanded(true)
      this.touch()
    })

    // Expanded reaction dock bar
    this.bar = document.createElement('div')
    this.bar.className = 'ogb-bar'

    // Live E2EE room badge
    this.roomChipEl = document.createElement('div')
    this.roomChipEl.className = 'ogb-room-chip'
    this.roomChipEl.hidden = true
    this.roomChipEl.innerHTML = `<span class="ogb-room-dot"></span><span class="ogb-room-count">0</span>`
    this.roomCountEl = this.roomChipEl.querySelector('.ogb-room-count') as HTMLSpanElement
    this.bar.appendChild(this.roomChipEl)

    // 8 handcrafted comic sticker buttons
    const stickerStrip = document.createElement('div')
    stickerStrip.className = 'ogb-stickers'
    for (const kind of BUILTIN_STICKER_KINDS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `ogb-sticker-btn ogb-k-${kind}`
      btn.dataset.kind = kind
      btn.title = strings.stickers[kind]
      btn.setAttribute('aria-label', strings.stickers[kind])
      btn.innerHTML = `<span class="ogb-s-ico">${STICKER_DOCK_SVGS[kind]}</span>`
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        this.touch()
        this.triggerPop(btn)
        this.callbacks.onFireSticker(kind)
      })
      this.stickerButtons.set(kind, btn)
      stickerStrip.appendChild(btn)
    }

    // Custom GIF / Local Image sticker button
    const customBtn = document.createElement('button')
    customBtn.type = 'button'
    customBtn.className = 'ogb-sticker-btn ogb-k-custom'
    customBtn.dataset.kind = 'custom'
    this.customSvgWrap = document.createElement('span')
    this.customSvgWrap.className = 'ogb-s-ico'
    this.customSvgWrap.innerHTML = STICKER_DOCK_SVGS.custom
    this.customThumbEl = document.createElement('img')
    this.customThumbEl.className = 'ogb-custom-thumb'
    this.customThumbEl.alt = ''
    this.customThumbEl.draggable = false
    this.customThumbEl.hidden = true
    customBtn.append(this.customSvgWrap, this.customThumbEl)
    customBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      this.touch()
      this.triggerPop(customBtn)
      this.callbacks.onFireSticker('custom')
    })
    this.stickerButtons.set('custom', customBtn)
    stickerStrip.appendChild(customBtn)
    this.bar.appendChild(stickerStrip)

    // Divider
    const divider = document.createElement('span')
    divider.className = 'ogb-divider'
    this.bar.appendChild(divider)

    // Physics quick-cycle button
    this.physicsBtn = document.createElement('button')
    this.physicsBtn.type = 'button'
    this.physicsBtn.className = 'ogb-ctrl-btn ogb-physics-btn'
    this.physicsIcoEl = document.createElement('span')
    this.physicsIcoEl.className = 'ogb-ctrl-ico'
    this.physicsLblEl = document.createElement('span')
    this.physicsLblEl.className = 'ogb-ctrl-lbl'
    this.physicsBtn.append(this.physicsIcoEl, this.physicsLblEl)
    this.physicsBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      this.touch()
      const idx = ALL_PHYSICS_MODES.indexOf(this.physics)
      const next = ALL_PHYSICS_MODES[(idx + 1) % ALL_PHYSICS_MODES.length]!
      this.callbacks.onCyclePhysics(next)
    })
    this.bar.appendChild(this.physicsBtn)

    // 1-Click Mute / Panic Shield button
    this.muteBtn = document.createElement('button')
    this.muteBtn.type = 'button'
    this.muteBtn.className = 'ogb-ctrl-btn ogb-mute-btn'
    this.muteBtn.innerHTML = `<span class="ogb-ctrl-ico">${SHIELD_ICON_SVG}</span><span class="ogb-ctrl-lbl"></span>`
    this.muteLblEl = this.muteBtn.querySelector('.ogb-ctrl-lbl') as HTMLSpanElement
    this.muteBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      this.touch()
      this.callbacks.onToggleMute()
    })
    this.bar.appendChild(this.muteBtn)

    this.shell.append(this.pillTrigger, this.bar)
    this.root.append(this.toastEl, this.shell)
    document.body.appendChild(this.root)

    // Hover expansion & collapse listeners
    this.shell.addEventListener('pointerenter', () => {
      this.hovered = true
      this.touch()
      this.setExpanded(true)
    })
    this.shell.addEventListener('pointerleave', () => {
      this.hovered = false
      this.lastActiveMs = performance.now()
    })

    this.syncLabels()
    this.syncStateClasses()
  }

  private triggerPop(btn: HTMLButtonElement): void {
    btn.classList.remove('ogb-pop')
    void btn.offsetWidth
    btn.classList.add('ogb-pop')
  }

  touch(): void {
    this.lastActiveMs = performance.now()
  }

  setExpanded(open: boolean): void {
    const next = this.autoHideBar ? open : true
    if (this.expanded === next) return
    this.expanded = next
    this.syncStateClasses()
    this.transitionSyncUntilMs = performance.now() + 360
    this.callbacks.onLayoutDirty()
  }

  applyAppearance(
    accent: Gradient,
    opacity: number,
    autoHideBar: boolean,
    physics: PhysicsMode,
    muted: boolean,
  ): void {
    const modeChanged = this.autoHideBar !== autoHideBar
    const muteChanged = this.muted !== muted
    this.autoHideBar = autoHideBar
    this.physics = physics
    this.muted = muted
    this.root.style.opacity = String(opacity)
    this.root.style.setProperty('--ogb-accent', gradientToCss(accent))
    if (muteChanged && !muted) {
      this.hideToast()
    }
    if (!autoHideBar) {
      this.expanded = true
    } else if (modeChanged && !this.hovered) {
      this.lastActiveMs = performance.now() - 2000
    }
    this.syncLabels()
    this.syncStateClasses()
    this.transitionSyncUntilMs = performance.now() + 360
    this.callbacks.onLayoutDirty()
  }

  setStrings(strings: UiStrings): void {
    this.strings = strings
    this.shell.setAttribute('aria-label', strings.dockAria)
    this.syncLabels()
  }

  setCustomStickerPreview(url: string | null): void {
    const customBtn = this.stickerButtons.get('custom')
    if (url) {
      this.customThumbEl.src = url
      this.customThumbEl.hidden = false
      this.customSvgWrap.hidden = true
      customBtn?.classList.add('ogb-has-custom')
      if (customBtn) customBtn.title = this.strings.customReadyTip
    } else {
      this.customThumbEl.hidden = true
      this.customThumbEl.removeAttribute('src')
      this.customSvgWrap.hidden = false
      customBtn?.classList.remove('ogb-has-custom')
      if (customBtn) customBtn.title = this.strings.customEmptyTip
    }
  }

  setRoomStatus(active: boolean, peerCount: number): void {
    const show = active
    this.roomChipEl.hidden = !show
    this.roomCountEl.textContent = String(Math.max(1, peerCount + 1))
    this.roomChipEl.title = `${this.strings.roomLiveTip} (${peerCount})`
    this.pillDotEl.hidden = !show
    this.callbacks.onLayoutDirty()
  }

  hideToast(): void {
    if (this.toastHideTimer !== null) {
      window.clearTimeout(this.toastHideTimer)
      this.toastHideTimer = null
    }
    this.toastEl.hidden = true
  }

  flashShieldToast(active: boolean): void {
    this.toastEl.textContent = active ? this.strings.shieldOnToast : this.strings.shieldOffToast
    this.toastEl.classList.toggle('ogb-toast-muted', active)
    this.toastEl.hidden = false
    this.muteBtn.classList.remove('ogb-shield-pulse')
    void this.muteBtn.offsetWidth
    this.muteBtn.classList.add('ogb-shield-pulse')
    if (this.toastHideTimer !== null) {
      window.clearTimeout(this.toastHideTimer)
    }
    this.toastHideTimer = window.setTimeout(() => {
      this.toastHideTimer = null
      this.toastEl.hidden = true
    }, 1500)
  }

  updateAutoHide(nowMs: number): boolean {
    let needsCatchSync = nowMs < this.transitionSyncUntilMs
    if (this.autoHideBar && !this.hovered && this.expanded && nowMs - this.lastActiveMs > 2600) {
      this.setExpanded(false)
      needsCatchSync = true
    }
    return needsCatchSync
  }

  private syncLabels(): void {
    const s = this.strings
    this.pillLabelEl.textContent = this.muted ? s.muteLabel : s.pillLabel
    for (const kind of BUILTIN_STICKER_KINDS) {
      const btn = this.stickerButtons.get(kind)
      if (btn) {
        btn.title = s.stickers[kind]
        btn.setAttribute('aria-label', s.stickers[kind])
      }
    }
    const customBtn = this.stickerButtons.get('custom')
    if (customBtn) {
      customBtn.title = this.customThumbEl.hidden ? s.customEmptyTip : s.customReadyTip
      customBtn.setAttribute('aria-label', s.stickers.custom)
    }
    this.physicsIcoEl.innerHTML = PHYSICS_ICONS[this.physics]
    this.physicsLblEl.textContent = s.physics[this.physics]
    this.physicsBtn.title = `${s.physicsCycleTip} (${s.physics[this.physics]})`
    this.muteLblEl.textContent = s.muteLabel
    this.muteBtn.title = s.muteTooltip
    this.muteBtn.setAttribute('aria-pressed', String(this.muted))
  }

  private syncStateClasses(): void {
    this.shell.classList.toggle('ogb-expanded', this.expanded)
    this.shell.classList.toggle('ogb-collapsed', !this.expanded)
    this.shell.classList.toggle('ogb-muted', this.muted)
    this.muteBtn.classList.toggle('ogb-mute-active', this.muted)
    this.pillTrigger.hidden = this.expanded
    this.bar.hidden = !this.expanded
  }

  /** Strict catchRegions bounding box strictly around the visible pill or expanded dock. */
  getCatchRects(): Rect[] {
    const activeEl = this.expanded ? this.bar : this.pillTrigger
    const r = activeEl.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return []
    const pad = 4
    return [{ x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 }]
  }

  dispose(): void {
    if (this.toastHideTimer !== null) {
      window.clearTimeout(this.toastHideTimer)
      this.toastHideTimer = null
    }
    this.root.remove()
  }
}

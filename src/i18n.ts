import type { PhysicsMode, StickerKind } from './types.ts'

export interface UiStrings {
  dockAria: string
  pillLabel: string
  muteLabel: string
  unmuteLabel: string
  muteTooltip: string
  shieldOnToast: string
  shieldOffToast: string
  customReadyTip: string
  customEmptyTip: string
  roomLiveTip: string
  physicsCycleTip: string
  physics: Record<PhysicsMode, string>
  stickers: Record<StickerKind, string>
}

export const UI_TEXTS: { en: UiStrings } & Record<string, UiStrings> = {
  en: {
    dockAria: 'Overlay GIF Blast Reaction Dock',
    pillLabel: 'Blast',
    muteLabel: 'Mute',
    unmuteLabel: 'Live',
    muteTooltip: 'Panic Shield — freezes and silences incoming blasts during ranked matches',
    shieldOnToast: 'Mute Shield Active',
    shieldOffToast: 'Blasts Resumed',
    customReadyTip: 'Fire your custom local GIF / image',
    customEmptyTip: 'Custom GIF (pick a file in settings — fires a holo badge until set)',
    roomLiveTip: 'E2EE Live Presence active',
    physicsCycleTip: 'Cycle launch physics mode',
    physics: { fountain: 'Fountain', rain: 'Rain', cannon: 'Cannon', orbit: 'Orbit' },
    stickers: { gg: 'GG!', fire: 'FIRE', love: 'LOVE', star: 'STAR', popcorn: 'POPCORN', hype: 'HYPE', confetti: 'PARTY', rip: 'RIP', custom: 'GIF' },
  },
  fr: {
    dockAria: 'Barre de réactions Overlay GIF Blast',
    pillLabel: 'Blast',
    muteLabel: 'Muet',
    unmuteLabel: 'Actif',
    muteTooltip: 'Bouclier Muet — gèle et bloque les salves en partie classée',
    shieldOnToast: 'Bouclier Muet activé',
    shieldOffToast: 'Salves réactivées',
    customReadyTip: 'Lancer votre GIF / image personnalisé',
    customEmptyTip: 'GIF perso (ajoutez un fichier dans les réglages — lance une étoile holo en attendant)',
    roomLiveTip: 'Live Presence E2EE actif',
    physicsCycleTip: 'Changer la physique de tir',
    physics: { fountain: 'Fontaine', rain: 'Pluie', cannon: 'Canon', orbit: 'Orbite' },
    stickers: { gg: 'GG!', fire: 'FIRE', love: 'LOVE', star: 'STAR', popcorn: 'POPCORN', hype: 'HYPE', confetti: 'PARTY', rip: 'RIP', custom: 'GIF' },
  },
  'zh-Hans': {
    dockAria: 'Overlay GIF Blast 反应栏',
    pillLabel: '弹幕',
    muteLabel: '静音',
    unmuteLabel: '开启',
    muteTooltip: '防打扰护盾 — 排位赛期间冻结并屏蔽收到的特效',
    shieldOnToast: '静音护盾已开启',
    shieldOffToast: '已恢复特效连发',
    customReadyTip: '发射自定义本地 GIF / 图片',
    customEmptyTip: '自定义 GIF（请在设置中选择文件 — 设置前将发射全息徽章）',
    roomLiveTip: '端到端加密实时在线已启用',
    physicsCycleTip: '切换发射物理模式',
    physics: { fountain: '喷泉', rain: '流星雨', cannon: '礼炮', orbit: '轨道' },
    stickers: { gg: 'GG!', fire: '燃!', love: '心动', star: '闪耀', popcorn: '吃瓜', hype: '高能', confetti: '庆祝', rip: 'RIP', custom: 'GIF' },
  },
  ru: {
    dockAria: 'Панель реакций Overlay GIF Blast',
    pillLabel: 'Залп',
    muteLabel: 'Тихо',
    unmuteLabel: 'Эфир',
    muteTooltip: 'Щит тишины — замораживает и скрывает залпы во время рейтинговых матчей',
    shieldOnToast: 'Щит тишины включён',
    shieldOffToast: 'Залпы возобновлены',
    customReadyTip: 'Запустить свой локальный GIF / изображение',
    customEmptyTip: 'Свой GIF (выберите файл в настройках — пока летит голо-значок)',
    roomLiveTip: 'E2EE присутствие активно',
    physicsCycleTip: 'Сменить физику запуска',
    physics: { fountain: 'Фонтан', rain: 'Дождь', cannon: 'Пушка', orbit: 'Орбита' },
    stickers: { gg: 'GG!', fire: 'ОГОНЬ', love: 'ЛЮБОВЬ', star: 'ЗВЕЗДА', popcorn: 'ПОПКОРН', hype: 'ХАЙП', confetti: 'ПРАЗДНИК', rip: 'RIP', custom: 'GIF' },
  },
  es: {
    dockAria: 'Barra de reacciones Overlay GIF Blast',
    pillLabel: 'Blast',
    muteLabel: 'Silencio',
    unmuteLabel: 'Activo',
    muteTooltip: 'Escudo Silencio — congela y bloquea ráfagas en partidas clasificatorias',
    shieldOnToast: 'Escudo Silencio activado',
    shieldOffToast: 'Ráfagas reanudadas',
    customReadyTip: 'Lanzar tu GIF / imagen local personalizada',
    customEmptyTip: 'GIF personalizado (elige un archivo en ajustes — lanza una insignia holo mientras tanto)',
    roomLiveTip: 'Presencia en vivo E2EE activa',
    physicsCycleTip: 'Cambiar física de lanzamiento',
    physics: { fountain: 'Fuente', rain: 'Lluvia', cannon: 'Cañón', orbit: 'Órbita' },
    stickers: { gg: 'GG!', fire: 'FUEGO', love: 'AMOR', star: 'ESTRELLA', popcorn: 'PALOMITAS', hype: 'HYPE', confetti: 'FIESTA', rip: 'RIP', custom: 'GIF' },
  },
  'pt-BR': {
    dockAria: 'Barra de reações Overlay GIF Blast',
    pillLabel: 'Blast',
    muteLabel: 'Mudo',
    unmuteLabel: 'Ativo',
    muteTooltip: 'Escudo Silencioso — congela e bloqueia rajadas durante partidas ranqueadas',
    shieldOnToast: 'Escudo Silencioso ativo',
    shieldOffToast: 'Rajadas retomadas',
    customReadyTip: 'Disparar seu GIF / imagem local personalizado',
    customEmptyTip: 'GIF personalizado (escolha um arquivo nos ajustes — dispara um emblema holo até lá)',
    roomLiveTip: 'Presença ao vivo E2EE ativa',
    physicsCycleTip: 'Alternar física de disparo',
    physics: { fountain: 'Fonte', rain: 'Chuva', cannon: 'Canhão', orbit: 'Órbita' },
    stickers: { gg: 'GG!', fire: 'FOGO', love: 'AMOR', star: 'ESTRELA', popcorn: 'PIPOCA', hype: 'HYPE', confetti: 'FESTA', rip: 'RIP', custom: 'GIF' },
  },
  de: {
    dockAria: 'Overlay GIF Blast Reaktionsleiste',
    pillLabel: 'Blast',
    muteLabel: 'Stumm',
    unmuteLabel: 'Aktiv',
    muteTooltip: 'Stumm-Schild — friert eingehende Salven in Ranglisten-Matches ein',
    shieldOnToast: 'Stumm-Schild aktiv',
    shieldOffToast: 'Salven fortgesetzt',
    customReadyTip: 'Eigenes lokales GIF / Bild abfeuern',
    customEmptyTip: 'Eigenes GIF (Datei in Einstellungen wählen — feuert bis dahin ein Holo-Abzeichen)',
    roomLiveTip: 'E2EE Live-Präsenz aktiv',
    physicsCycleTip: 'Abschuss-Physik wechseln',
    physics: { fountain: 'Fontäne', rain: 'Regen', cannon: 'Kanone', orbit: 'Orbit' },
    stickers: { gg: 'GG!', fire: 'FEUER', love: 'LIEBE', star: 'STERN', popcorn: 'POPCORN', hype: 'HYPE', confetti: 'PARTY', rip: 'RIP', custom: 'GIF' },
  },
  ja: {
    dockAria: 'Overlay GIF Blast リアクションドック',
    pillLabel: 'ブラスト',
    muteLabel: 'ミュート',
    unmuteLabel: '有効',
    muteTooltip: 'パニックシールド — ランク戦中のエフェクト受信を凍結・遮断します',
    shieldOnToast: 'ミュートシールド有効',
    shieldOffToast: 'ブラストを再開しました',
    customReadyTip: 'カスタムローカル GIF / 画像を発射',
    customEmptyTip: 'カスタム GIF（設定でファイルを選択 — 未設定時はホロバッジを発射）',
    roomLiveTip: 'E2EE ライブプレゼンス有効',
    physicsCycleTip: '発射物理モードを切替',
    physics: { fountain: '噴水', rain: '雨', cannon: 'キャノン', orbit: '軌道' },
    stickers: { gg: 'GG!', fire: 'アツい', love: 'LOVE', star: 'スター', popcorn: '鑑賞中', hype: '最高', confetti: 'お祝い', rip: 'RIP', custom: 'GIF' },
  },
}

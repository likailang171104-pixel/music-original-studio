import type { LyricsDoc, LyricSection, MoodTag, StyleTag } from '../types'
import { uid } from './ids'

const pools: Record<
  StyleTag,
  Record<MoodTag, { hook: string[]; verse: string[]; bridge: string[] }>
> = {
  pop: {
    bright: {
      hook: ['把光装进口袋', '节奏撞醒窗台', '心跳对齐拍'],
      verse: ['城市风很轻', '路口人影重叠', '耳机里藏着夏天'],
      bridge: ['再等一个绿灯', '故事转个弯'],
    },
    melancholic: {
      hook: ['雨在窗外排队', '回忆退回原位', '沉默也很响'],
      verse: ['灯把影子拉长', '名字慢慢变凉', '旧歌还在循环'],
      bridge: ['如果时间是海', '我学会漂浮'],
    },
    calm: {
      hook: ['把脚步放慢', '让风经过指缝', '心事变柔软'],
      verse: ['午后像一张毯', '猫在窗台打盹', '世界按下静音'],
      bridge: ['云朵慢慢靠岸', '我也靠岸'],
    },
    energetic: {
      hook: ['把引擎点燃', '把沉默推翻', '今晚要上岸'],
      verse: ['鼓点敲碎犹豫', '汗水写下证据', '舞台亮成白昼'],
      bridge: ['再快一点', '再亮一点'],
    },
  },
  guofeng: {
    bright: {
      hook: ['青山入我怀', '一笑云散开', '剑穗摇风来'],
      verse: ['小楼听雨声', '纸伞走过长街', '月色洗尘埃'],
      bridge: ['提笔写人间', '落款是少年'],
    },
    melancholic: {
      hook: ['残灯照旧案', '墨痕未干', '故人音书断'],
      verse: ['柳絮飞成雪', '渡口人未还', '一江月色寒'],
      bridge: ['风起长安远', '梦远不成圆'],
    },
    calm: {
      hook: ['竹影扫阶尘', '茶香绕黄昏', '心事静如纹'],
      verse: ['流水绕石根', '松风入窗深', '一页旧诗文'],
      bridge: ['坐看云起时', '不问古今'],
    },
    energetic: {
      hook: ['长歌破云霄', '马蹄踏春潮', '江湖我来邀'],
      verse: ['烈酒浇块垒', '剑气卷狂飙', '山河入我袍'],
      bridge: ['风起龙蛇动', '天地一肩挑'],
    },
  },
  rap: {
    bright: {
      hook: ['押韵像闪电', '把舞台点亮', '别停下'],
      verse: ['节奏在血管', '字句在碰撞', '城市听我讲'],
      bridge: ['再来一段', '把夜点燃'],
    },
    melancholic: {
      hook: ['夜把灯拉低', '话到嘴边又收起', '像一场默剧'],
      verse: ['回忆在回放', '故事有残章', '我把痛押上韵脚'],
      bridge: ['别问去向', '风会替我藏'],
    },
    calm: {
      hook: ['慢点说', '慢点走', '慢点把梦看透'],
      verse: ['字像水滴落', '节奏像河流', '心事慢慢游'],
      bridge: ['留白也是答案', '我不急'],
    },
    energetic: {
      hook: ['炸开这沉默', '把全场吞没', '别退缩'],
      verse: ['韵脚像炮火', '舞台在颤抖', '我把名字刻进鼓点'],
      bridge: ['再来一遍', '更大声一点'],
    },
  },
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

function makeSection(kind: LyricSection['kind'], title: string, lines: string[]): LyricSection {
  return {
    id: uid('sec'),
    kind,
    title,
    lines: lines.map((text) => ({ id: uid('ln'), text })),
  }
}

/** 规则模板生成；小模型接口预留为异步润色（占位实现） */
export function generateLyricsDoc(params: {
  theme: string
  style: StyleTag
  mood: MoodTag
}): LyricsDoc {
  const { style, mood } = params
  const bank = pools[style][mood] ?? pools.pop.bright

  const verseA = [pick(bank.verse), pick(bank.verse), pick(bank.verse), pick(bank.verse)]
  const hook = [pick(bank.hook), pick(bank.hook)]
  const verseB = [pick(bank.verse), pick(bank.verse), pick(bank.verse), pick(bank.verse)]
  const bridge = [pick(bank.bridge), pick(bank.bridge)]

  const sections: LyricSection[] = [
    makeSection('intro', 'Intro', ['（呼吸声 / 环境采样留白）']),
    makeSection('verse', '主歌 A', verseA),
    makeSection('chorus', '副歌', hook),
    makeSection('verse', '主歌 B', verseB),
    makeSection('bridge', '桥段', bridge),
    makeSection('outro', 'Outro', ['（渐弱 / 回声）']),
  ]

  return { sections }
}

/** 模拟“小模型润色”：同结构下替换部分句子（后续可换为真实 API） */
export async function refineLyricsWithSmallModel(doc: LyricsDoc): Promise<LyricsDoc> {
  await new Promise((r) => setTimeout(r, 350))
  const copy: LyricsDoc = JSON.parse(JSON.stringify(doc)) as LyricsDoc
  for (const sec of copy.sections) {
    if (sec.kind !== 'intro' && sec.kind !== 'outro' && sec.lines.length > 0) {
      const i = Math.floor(Math.random() * sec.lines.length)
      const line = sec.lines[i]
      if (line) line.text = `${line.text}（润）`
    }
  }
  return copy
}

export function lyricsToTxt(doc: LyricsDoc): string {
  const lines: string[] = []
  for (const s of doc.sections) {
    lines.push(`[${s.title}]`)
    for (const l of s.lines) lines.push(l.text)
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

/** 简易 LRC：每行同时间戳占位，真实对齐需绑定旋律网格 */
export function lyricsToLrc(doc: LyricsDoc): string {
  let t = 0
  const out: string[] = []
  for (const s of doc.sections) {
    for (const l of s.lines) {
      const mm = String(Math.floor(t / 60)).padStart(2, '0')
      const ss = String(Math.floor(t % 60)).padStart(2, '0')
      const cs = String(Math.floor((t % 1) * 100)).padStart(2, '0')
      out.push(`[${mm}:${ss}.${cs}]${l.text}`)
      t += 4
    }
  }
  return out.join('\n')
}

export function parseTxtToDoc(text: string): LyricsDoc {
  const sections: LyricSection[] = []
  let current: LyricSection | null = null
  const lines = text.split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(/^\[(.+)]$/)
    if (m) {
      current = {
        id: uid('sec'),
        kind: 'verse',
        title: m[1],
        lines: [],
      }
      sections.push(current)
      continue
    }
    if (!current) {
      current = makeSection('verse', '歌词', [])
      sections.push(current)
    }
    current.lines.push({ id: uid('ln'), text: line })
  }
  if (sections.length === 0) {
    return { sections: [makeSection('verse', '歌词', [text.trim()])] }
  }
  return { sections }
}

export interface ChordTemplate {
  id: string
  label: string
  /** One chord per bar, Roman numerals in major key */
  progression: string[]
}

export const CHORD_TEMPLATES: ChordTemplate[] = [
  { id: 'pop_1645', label: '流行 1–6–4–5', progression: ['I', 'VI', 'IV', 'V'] },
  { id: 'pop_1564', label: '流行 1–5–6–4', progression: ['I', 'V', 'VI', 'IV'] },
  {
    id: 'canon',
    label: '卡农走向（简化）',
    progression: ['I', 'V', 'VI', 'III', 'IV', 'I', 'IV', 'V'],
  },
]

export function templateById(id: string): ChordTemplate {
  return CHORD_TEMPLATES.find((t) => t.id === id) ?? CHORD_TEMPLATES[0]
}

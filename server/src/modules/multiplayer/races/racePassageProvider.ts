import type { AuthoritativePassage } from './race.types.js'

export const AUTHORITATIVE_PASSAGES: readonly AuthoritativePassage[] = [
  {
    id: 'tech-001',
    title: 'The Architecture of Clean Code',
    author: 'Wordpace Studio',
    genre: 'technology',
    lengthCategory: 'short',
    wordCount: 28,
    characterCount: 174,
    text: 'Code is written once, but it is read hundreds of times. Clear naming conventions and predictable abstractions save more engineering hours than clever algorithmic micro-optimizations ever could.',
    version: 1,
  },
  {
    id: 'tech-002',
    title: 'Distributed Consensus',
    author: 'Wordpace Studio',
    genre: 'technology',
    lengthCategory: 'medium',
    wordCount: 46,
    characterCount: 295,
    text: 'Reaching agreement across independent nodes over an unreliable network represents one of computer science most fascinating challenges. When messages can be delayed, dropped, or duplicated, deterministic state machines must rely on mathematical quorums and leader leases to guarantee mutual progress without split-brain anomalies.',
    version: 1,
  },
  {
    id: 'tech-003',
    title: 'Latency and Human Perception',
    author: 'Wordpace Studio',
    genre: 'technology',
    lengthCategory: 'medium',
    wordCount: 52,
    characterCount: 338,
    text: 'When software responds to a keystroke within fifty milliseconds, the interaction feels instantaneous to the human nervous system. As delay creeps past one hundred milliseconds, the tactile illusion of direct manipulation begins to shatter, revealing the mechanical buffer separating the fingers on the keyboard from the digital display.',
    version: 1,
  },
  {
    id: 'tech-004',
    title: 'Functional Immutability',
    author: 'Wordpace Studio',
    genre: 'technology',
    lengthCategory: 'short',
    wordCount: 35,
    characterCount: 226,
    text: 'By treating state as an immutable stream of progressive values rather than a mutable repository, systems eliminate unexpected side effects, simplify testing harnesses, and enable time-travel debugging across complex interactive workflows.',
    version: 1,
  },
  {
    id: 'tech-005',
    title: 'The Unix Philosophy',
    author: 'Wordpace Studio',
    genre: 'technology',
    lengthCategory: 'long',
    wordCount: 88,
    characterCount: 574,
    text: 'Write programs that do one thing and do it exceptionally well. Write programs that work cleanly together by exchanging universal byte streams. Write programs that handle text streams as the universal interface of computing. By adhering to simplicity, modularity, and composability, small command-line utilities endure for decades while sprawling monolithic systems collapse under their own internal friction. Power in computing stems not from building towering cathedrals of proprietary complexity, but from weaving together small, sharp tools with transparent pipelines of plain data.',
    version: 1,
  },
  {
    id: 'sci-001',
    title: 'Gravitational Waves',
    author: 'Wordpace Studio',
    genre: 'science',
    lengthCategory: 'medium',
    wordCount: 47,
    characterCount: 310,
    text: 'When massive black holes spiral toward mutual coalescence, ripples in spacetime propagate outward across the cosmos at the speed of light. Detecting these infinitesimal vibrations requires laser interferometers capable of discerning shifts smaller than a fraction of the diameter of an atomic nucleus.',
    version: 1,
  },
  {
    id: 'sci-002',
    title: 'Cellular Mitosis',
    author: 'Wordpace Studio',
    genre: 'science',
    lengthCategory: 'short',
    wordCount: 33,
    characterCount: 219,
    text: 'During mitosis chromosomes condense into distinct chromatids before microtubule spindles draw identical genomic copies toward opposite poles, ensuring unbroken biological continuity from mother cell to daughters.',
    version: 1,
  },
  {
    id: 'lit-001',
    title: 'The Silent Library',
    author: 'Wordpace Studio',
    genre: 'literature',
    lengthCategory: 'short',
    wordCount: 34,
    characterCount: 218,
    text: 'Dust motes drifted through the amber light of arched windows as centuries of human longing slumbered bound in leather, awaiting only the quiet gaze of an inquisitive eye to awaken their dormant music.',
    version: 1,
  },
  {
    id: 'lit-002',
    title: 'Midnight Crossing',
    author: 'Wordpace Studio',
    genre: 'literature',
    lengthCategory: 'medium',
    wordCount: 50,
    characterCount: 318,
    text: 'The ferry parted the black water with a hollow whisper, leaving behind a luminous ribbon of white foam that vanished into fog. Across the strait distant city lights flickered like dying embers, indifferent to the travelers who leaned against the cold railing contemplating the choices that led them here.',
    version: 1,
  },
  {
    id: 'phil-001',
    title: 'The Nature of Time',
    author: 'Wordpace Studio',
    genre: 'philosophy',
    lengthCategory: 'medium',
    wordCount: 48,
    characterCount: 298,
    text: 'Does time flow like an unbroken river, or is passage merely an illusion born of cognitive limitation? If past, present, and future coexist within a four-dimensional block universe, every word we write has already been inscribed forever in the eternal fabric of reality.',
    version: 1,
  },
  {
    id: 'phil-002',
    title: 'Epistemic Humility',
    author: 'Wordpace Studio',
    genre: 'philosophy',
    lengthCategory: 'short',
    wordCount: 31,
    characterCount: 204,
    text: 'Wisdom begins with the recognition of one own ignorance. The moment we assume our models encompass the entirety of truth, we blind ourselves to the subtle anomalies that provoke genuine discovery.',
    version: 1,
  },
  {
    id: 'gen-001',
    title: 'The Rhythm of the Track',
    author: 'Wordpace Studio',
    genre: 'general',
    lengthCategory: 'short',
    wordCount: 30,
    characterCount: 196,
    text: 'Every race circuit possesses a tempo, an invisible metronome that dictates when to brake, when to apex, and when to unleash the throttle with absolute commitment down the straightaway.',
    version: 1,
  },
  {
    id: 'gen-002',
    title: 'The Aerodynamics of Speed',
    author: 'Wordpace Studio',
    genre: 'general',
    lengthCategory: 'medium',
    wordCount: 51,
    characterCount: 337,
    text: 'At two hundred kilometers per hour air ceases to behave like an ethereal vapor and transforms into a dense fluid medium. Engineers sculpt splitters, diffusers, and wings not merely to slice through resistance, but to generate hundreds of kilograms of invisible downforce that glues the chassis to the asphalt.',
    version: 1,
  },
  {
    id: 'gen-003',
    title: 'Endurance Racing',
    author: 'Wordpace Studio',
    genre: 'general',
    lengthCategory: 'long',
    wordCount: 82,
    characterCount: 532,
    text: 'Twenty-four hours of competition demands far more than raw single-lap pace. As dawn breaks over the circuit, exhaust fumes mingle with morning mist while drivers contend with brake fade, tire degradation, and bone-deep mental fatigue. Victory in endurance motorsport belongs not to the machine that pushes beyond its physical thresholds for five brilliant minutes, but to the crew that preserves mechanical harmony through thousands of consecutive gear shifts, maintaining relentless rhythm when exhaustion whispers to ease off.',
    version: 1,
  },
]

export class RacePassageProvider {
  /**
   * Selects an authoritative passage matching the room criteria, avoiding the previously used passage.
   */
  static selectPassage(
    category: string,
    length: string,
    _difficulty: string,
    lastPassageId?: string,
  ): AuthoritativePassage {
    // Test-only deterministic passage selection (cannot be overridden by clients)
    if (process.env.NODE_ENV === 'test' && process.env.TEST_FIXED_PASSAGE_ID) {
      const fixed = RacePassageProvider.getPassageById(process.env.TEST_FIXED_PASSAGE_ID)
      if (fixed) return fixed
    }

    // Filter by genre/category if possible
    let candidates = AUTHORITATIVE_PASSAGES.filter((p) => {
      const matchCat = category === 'general' || p.genre === category
      const matchLen = p.lengthCategory === length
      return matchCat && matchLen
    })

    // Fallback: match category regardless of length
    if (candidates.length === 0) {
      candidates = AUTHORITATIVE_PASSAGES.filter(
        (p) => category === 'general' || p.genre === category,
      )
    }

    // Fallback: match length regardless of category
    if (candidates.length === 0) {
      candidates = AUTHORITATIVE_PASSAGES.filter((p) => p.lengthCategory === length)
    }

    // Ultimate fallback: entire library
    if (candidates.length === 0) {
      candidates = [...AUTHORITATIVE_PASSAGES]
    }

    // Avoid immediate repetition if alternatives exist
    const nonRepeated = candidates.filter((p) => p.id !== lastPassageId)
    const pool = nonRepeated.length > 0 ? nonRepeated : candidates

    const index = Math.floor(Math.random() * pool.length)
    const selected = pool[index]
    return {
      ...selected,
      characterCount: selected.text.length,
    }
  }

  static getPassageById(id: string): AuthoritativePassage | undefined {
    const p = AUTHORITATIVE_PASSAGES.find((item) => item.id === id)
    return p ? { ...p, characterCount: p.text.length } : undefined
  }
}

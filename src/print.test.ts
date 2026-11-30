import { describe, expect, it } from 'vitest'
import { footerSpace } from './print'

describe('footerSpace', () => {
  const page = 1000

  it('pousse le pied au bas de la page où finit le bulletin', () => {
    expect(footerSpace(300, 150, 0, page)).toBe(550)
    expect(footerSpace(850, 150, 0, page)).toBe(0) // il tient tout juste
  })

  it("le met au bas de la page suivante quand il n'y tient plus", () => {
    // le reste de la page (100), puis la suivante moins le pied (850)
    expect(footerSpace(900, 150, 0, page)).toBe(950)
    expect(footerSpace(1000, 150, 0, page)).toBe(850) // le bulletin finit au ras de la page
  })

  it('le pose sur la marge du bas de chaque page', () => {
    expect(footerSpace(300, 150, 40, page)).toBe(510)
    expect(footerSpace(810, 150, 40, page)).toBe(0) // il tient tout juste
  })

  it('sous la marge du haut de la page suivante quand il passe dessus', () => {
    // le reste du contenu de la page (60), puis la suivante entre ses marges moins le pied (770)
    expect(footerSpace(900, 150, 40, page)).toBe(830)
  })
})

const palette = ['#245d76', '#8b3d58', '#5f4b8b', '#256d58', '#92501e', '#315c99']
export function wordmark(name = '') {
  const word = name.trim().split(/\s+/)[0] || 'Open'
  const hash = [...name].reduce((value, character) => (value * 31 + character.codePointAt(0)) >>> 0, 0)
  return { word, color: palette[hash % palette.length], fontSize: Math.max(10, Math.min(30, 170 / Math.max(4, word.length))) }
}
export function usableLogo(organization) {
  const source = organization.localLogo || organization.logoUrl || ''
  return /github\.com\/(?:favicon|fluidicon)|github\.githubassets\.com|identicon/i.test(source) ? '' : source
}

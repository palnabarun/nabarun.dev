const menuButton = document.getElementById('menu-toggle')
const navigation = document.getElementById('site-nav')
const narrowScreen = window.matchMedia('(max-width: 40rem)')

function setMenuOpen(open) {
  menuButton.setAttribute('aria-expanded', String(open))
  navigation.hidden = narrowScreen.matches && !open
}

function updateMenuLayout() {
  menuButton.hidden = !narrowScreen.matches
  setMenuOpen(false)
}

menuButton.addEventListener('click', () => setMenuOpen(navigation.hidden))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrowScreen.matches && !navigation.hidden) {
    setMenuOpen(false)
    menuButton.focus()
  }
})
narrowScreen.addEventListener('change', updateMenuLayout)
updateMenuLayout()

// 'practice' is reached from the learn page, and 'learn' stays marked in the menu there.
// 'mark', 'temple', 'volunteer' and 'admin' are in no menu: the club opens them by their address, such as #/temple
export const PAGES = ['enter', 'learn', 'practice', 'about', 'download', 'contact', 'scan', 'map', 'mark', 'temple', 'volunteer', 'privacy', 'admin']

/** The pages whose views are counted: all but the admin's own */
export const COUNTED = ['home', ...PAGES.filter((page) => page !== 'admin')]

/** What can be taken from the site. 'asked': the font's button, while it only says "soon" */
export const FILES = ['image', 'manual', 'cards', 'asked']

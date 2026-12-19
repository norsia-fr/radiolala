import { LINKS } from './data/links'

export function printConsoleBanner(): void {
  console.log(
    '\n %c %c ✰ Radiolala ✰ %c %c  WebRadios player by Norsia  \n',
    'background: #000000; padding: 5px 0; font-size: 2em',
    'color: #000000; background: #ffdf3d; padding: 5px 0; font-size: 2em',
    'background: #000000; padding: 5px 0; font-size: 2em',
    'color: white; background: #2e7c94; padding: 5px 0; text-shadow: 1px 1px 2px black; font-size: 2em',
  )
  console.log(`Radiolala ${__APP_VERSION__} · logiciel libre (GPL-3.0) · ${LINKS.source}`)
}

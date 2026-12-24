export const sections = [
 {name:'Discover',pages:[
  ['/listen','Listen','Play songs and save favorites','01'],
  ['/artists','Artists','Meet the roster','15'],
  ['/catalog','Catalog','Explore albums and releases','08'],
  ['/watch','Videos','Watch the latest films','18'],
  ['/christmas-26','Christmas 26','Preview the animated concert','23'],
  ['/charts','Fan charts','See this week’s rankings','12']
 ]},
 {name:'Create',pages:[
  ['/academy','Academy','Try a free AI music masterclass','14'],
  ['/jobs','Musicians','Find a vocalist or producer','11'],
  ['/apply','Join the label','Submit your music','03']
 ]},
 {name:'The label',pages:[
  ['/merch','Merch','Get a free artist wallpaper','09'],
  ['/inside','Label tour','Explore the virtual venue','02'],
  ['/about','About','Meet One Vizion Records','19']
 ]},
 {name:'Information',pages:[
  ['/','Home','One Vizion Records','01'],
  ['/terms','Terms','Read the site terms','01'],
  ['/site-map','Site map','Browse every section','01']
 ]}
] as const
export const pages=sections.flatMap(s=>[...s.pages])
export const links=pages.map(([url,label])=>[url,label] as const)
export type Card={url:string,title:string,subtitle:string,art:string}
export const defaults:Card[]=pages.slice(0,12).map(([url,title,subtitle,art])=>({url,title,subtitle,art}))
export function following(path:string,cards:Card[]){
 const current=path.startsWith('/artists/')?'/artists':path
 const section=sections.slice(0,3).find(group=>group.pages.some(([url])=>url===current))
 if(!section)return []
 const group=section.pages.map(([url])=>url)
 const index=group.findIndex(url=>url===current)
 return [1,2].flatMap(n=>cards.filter(c=>c.url===group[(index+n)%group.length]))
}

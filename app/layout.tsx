import type {Metadata} from 'next'
export const metadata:Metadata={title:'MoveMAI · Map Club',description:'Private fitness arcade preview'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="th"><body>{children}</body></html>}

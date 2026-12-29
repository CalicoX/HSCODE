import { useId } from "react"
import { CodeXml, MapPin, Store, Truck, Undo2 } from "lucide-react"

// The three scenes use the street grid, parcel colors and orange accents of parcel-route.svg.
function Parcel({ paint, open }) {
  return <g transform="translate(120 78)">
    <ellipse cy="45" rx="64" ry="14" fill={paint("ground")}/>
    <path d="M-46 -17 0 -40 46 -17 0 6Z" fill={open ? "#0B3788" : paint("lid")}/>
    {open && <>
      <path d="M-46 -17 -60 -31 -14 -54 0 -40 14 -54 60 -31 46 -17 0 -40Z" fill={paint("lid")}/>
      <g transform="rotate(-9 0 -20)">
        <rect x="-23" y="-56" width="48" height="65" rx="5" fill="#D5E6FF" stroke="#92B7F4"/>
        <rect x="-25" y="-57" width="48" height="65" rx="5" fill="white" stroke="#BDD5FF"/>
        <path d="M-17 -47H7M-17 -41H-2" stroke="#90B3EF" strokeWidth="3"/>
        <path d="M-17 -34v10m4-10v10m3-10v10m6-10v10m5-10v10m4-10v10m3-10v10m6-10v10" stroke="#214F99" strokeWidth="2"/>
      </g>
    </>}
    <path d="M-46 -17 0 6V53L-43 31Q-46 30 -46 27Z" fill={paint("front")}/>
    <path d="M46 -17 0 6V53L43 31Q46 30 46 27Z" fill={paint("side")}/>
    <path d="M0 6V52" stroke="#7FAFF5" strokeOpacity=".65"/>
    <g transform="matrix(1 .5 0 1 -38 1)">
      <rect width="24" height="17" rx="1.5" fill="#F8FBFF"/>
      <path d="M4 4H13M4 7H19" stroke="#94B4E8" strokeWidth="1.5"/>
      <path d="M4 10v4m2-4v4m3-4v4m2-4v4m4-4v4m2-4v4m3-4v4" stroke="#224687" strokeWidth="1.2"/>
    </g>
    <path d="M23 32 38 24M29 33 38 28" stroke="#A3C9FF" strokeWidth="2"/>
    {open ? <>
      <path d="M-46 -17 0 6 -13 21 -59 -2Z" fill={paint("lid")}/>
      <path d="M0 6 46 -17 59 -2 13 21Z" fill="#548FF0"/>
    </> : <>
      <path d="M-30 -25 -18 -31 28 -8 16 -2Z" fill={paint("tape")}/>
      <path d="M16 -2 28 -8V10l-4 -.5 -3 4 -2 -1 -3 4Z" fill="#FF9017"/>
      <path d="M-24 -28 22 -5" stroke="white" strokeOpacity=".64"/>
    </>}
    <path d="M-46 -17 0 6 46 -17" stroke="#BDDAFF" strokeOpacity=".8"/>
  </g>
}

function Tracking({ paint }) {
  return <>
    <path d="M28 93C36 48 77 57 106 79S175 117 205 72" stroke="#588BDF" strokeWidth="2.4" strokeDasharray="3 6"/>
    <circle cx="28" cy="93" r="11" fill="#D3E3FF"/>
    <circle cx="28" cy="93" r="6" fill="#266EDB" stroke="white" strokeWidth="2"/>
    <ellipse cx="205" cy="71" rx="14" ry="5" fill="#FF9A18" fillOpacity=".28"/>
    <MapPin x="181" y="25" size={48} color="white" fill={paint("orange")} strokeWidth={1}/>
    <circle cx="205" cy="45" r="6" fill="white"/>
    <Parcel paint={paint}/>
  </>
}

function Api({ paint }) {
  return <>
    <path d="M36 54V89Q36 97 44 97H204Q212 97 212 89V54" stroke="#6195F2" strokeWidth="2.5" strokeDasharray="4 6"/>
    <ellipse cx="124" cy="125" rx="72" ry="14" fill={paint("ground")}/>
    <g transform="translate(69 25)">
      <rect y="4" width="110" height="92" rx="10" fill={paint("side")}/>
      <rect width="110" height="92" rx="10" fill={paint("front")}/>
      <path d="M0 20V10Q0 0 10 0H100Q110 0 110 10V20Z" fill={paint("lid")}/>
      <circle cx="12" cy="10" r="3" fill="#FF9527"/>
      <circle cx="22" cy="10" r="3" fill="white"/>
      <circle cx="32" cy="10" r="3" fill="#CDE1FF"/>
      <CodeXml x="29" y="25" size={52} strokeWidth={1.65} color="white"/>
      <path d="M25 79H47M56 79H80" stroke="#84B9FF" strokeWidth="3.5"/>
      <path d="M56 79H65" stroke="#FFAC35" strokeWidth="3.5"/>
    </g>
    {[Store, Truck].map((Icon, index) => <g key={index} transform={index ? "translate(183 53)" : "translate(11 31)"}>
      <rect width="52" height="48" y="3" rx="12" fill="#C8DCFE"/>
      <rect width="52" height="48" rx="12" fill="white" stroke="#CFDFFF"/>
      <Icon x="11" y="9" size={30} strokeWidth={1.9} color={index ? "#FF8612" : "#165ACB"}/>
    </g>)}
  </>
}

function Returns({ paint }) {
  return <>
    <path d="M77 105C9 126 7 49 75 40M161 111C204 121 223 93 210 68" stroke="#6091E8" strokeWidth="2.4" strokeDasharray="3 6"/>
    <circle cx="34" cy="80" r="5" stroke="#548BED" strokeWidth="2.5" fill="white"/>
    <Parcel paint={paint} open/>
    <circle cx="193" cy="47" r="24" fill={paint("orange")} stroke="white" strokeWidth="3"/>
    <Undo2 x="178" y="32" size={30} color="white" strokeWidth={2.5}/>
  </>
}

const scenes = { "order-tracking": Tracking, api: Api, returns: Returns }

export function SolutionArt({ solution }) {
  const Scene = scenes[solution]
  const prefix = useId()
  const paint = name => 'url(#' + prefix + name + ')'
  return <svg className="solution-art" viewBox="0 0 248 152" fill="none" aria-hidden="true"
    strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={prefix+"lid"} x2="1" y2=".3">
        <stop stopColor="#9BC2FF"/><stop offset="1" stopColor="#4889F1"/>
      </linearGradient>
      <linearGradient id={prefix+"front"} x2=".65" y2="1">
        <stop stopColor="#488FFB"/><stop offset=".6" stopColor="#1B61D4"/><stop offset="1" stopColor="#073FA9"/>
      </linearGradient>
      <linearGradient id={prefix+"side"} x2="1" y2=".6">
        <stop stopColor="#003A9B"/><stop offset="1" stopColor="#062469"/>
      </linearGradient>
      <linearGradient id={prefix+"tape"} x2="1" y2="1">
        <stop stopColor="#FFE6AD"/><stop offset="1" stopColor="#FFB24B"/>
      </linearGradient>
      <linearGradient id={prefix+"orange"} x2="0" y2="1">
        <stop stopColor="#FFB337"/><stop offset="1" stopColor="#FF6800"/>
      </linearGradient>
      <radialGradient id={prefix+"ground"}>
        <stop stopColor="#174FAE" stopOpacity=".26"/><stop offset="1" stopColor="#174FAE" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={prefix+"fade"}>
        <stop offset=".45" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
      </radialGradient>
      <mask id={prefix+"map"}><rect width="248" height="152" fill={paint("fade")}/></mask>
    </defs>
    <g mask={paint("map")}>
      <rect width="248" height="152" fill="#EAF2FF"/>
      <path d="M0 49C58 45 66 121 125 91S194 51 248 111" stroke="#D3E4FF" strokeWidth="13"/>
      <path d="M-3 60 133 0M0 93 200 5M0 129 245 21M27 152 248 54M100 152 248 87M165 152 248 115M0 35 106 152M0 0 139 152M44 0 183 152M97 0 236 152M151 0 248 106M203 0 248 49" stroke="white" strokeWidth="3"/>
    </g>
    <Scene paint={paint}/>
  </svg>
}

import { useEffect, useId, useRef } from "react"
import {
  ArrowRightLeft, Bell, Check, CodeXml, House, MapPin, MousePointer2, RotateCcw, Truck, Wallet,
} from "lucide-react"

function Tracking({ id, paint }) {
  return <>
    <defs>
      <clipPath id={id+"map"}>
        <rect x="46" y="28" width="274" height="86" rx="10"/>
      </clipPath>
    </defs>
    <rect x="40" y="22" width="286" height="156" rx="15" fill="#fff" filter={paint("shadow")}/>
    <g clipPath={paint("map")}>
      <rect x="46" y="28" width="274" height="86" fill="#e1ecfb"/>
      <path d="M43 40l47-16 12 22-26 9-3-7-27 9ZM219 78l32-12 23 52h-38ZM118 104l18-6 9 22h-24Z" fill="#bce9dc"/>
      <path d="M-5 42C75-9 115 127 209 30S334 73 376 2" stroke="#acd3ff" strokeWidth="12" fill="none"/>
      <g stroke="white" fill="none">
        <path strokeWidth="2" d="M82 19l44 106M119 17l44 107M203 13l45 108M238 17l46 107M65 70l24 56M261 73l75-27M95 86l71-28M166 106l168-66M36 94l194-75M78 117l131-51"/>
        <path strokeWidth="5" d="M31 74l149-57M38 116l145-56q13-5 17 6l23 57M162 19l15 36q3 7 0 16l-17 53M204 65l119-46M243 124l92-36M64 21l42 104"/>
      </g>
      <path d="M185 62l17-6 9 21 70-26" stroke="#90aed8" strokeDasharray="3 5" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      <path className="delivery-route" d="M72 100l35-13q6-2 4-8l-7-17q-2-5 3-7l29-11q6-2 8 4l10 21q2 5 8 3l23-10"
        pathLength="1" fill="none" stroke="#2462eb" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="72" cy="100" r="5.5" fill="#1656dc" stroke="white" strokeWidth="2.5"/>
      <circle className="truck-pulse" cx="185" cy="62" r="25" fill="#367aff" opacity=".18"/>
      <g className="truck-marker">
        <circle cx="185" cy="62" r="18" fill={paint("blue")} stroke="white" strokeWidth="2.5"/>
        <Truck x="175" y="52" size={20} color="white"/>
      </g>
      <MapPin x="267" y="29" size={28} fill="#ff8517" color="white" strokeWidth={1.6}/>
    </g>
    <path d="M85 135H281" stroke="#e0e8f5" strokeWidth="3"/>
    <path className="delivery-progress" d="M85 135H183" stroke="#2462eb" pathLength="1" strokeWidth="3"/>
    <circle cx="85" cy="135" r="9" fill="#2462eb"/>
    <Check x="79" y="129" size={12} strokeWidth={3} color="white"/>
    <circle cx="183" cy="135" r="11" fill="#e3edff"/>
    <circle className="truck-marker" cx="183" cy="135" r="6" fill="#2462eb"/>
    <circle cx="281" cy="135" r="10" fill="#edf2f9"/>
    <House x="275" y="129" size={12} color="#788aa8"/>
    <g textAnchor="middle" fontSize="12" fontWeight="600">
      <text x="85" y="161">Shipped</text>
      <text x="183" y="161" fill="#0950c5">In transit</text>
      <text x="281" y="161" fill="#728299">Delivered</text>
    </g>
    <g className="order-update" filter={paint("shadow")}>
      <rect x="216" y="72" width="158" height="46" rx="11" fill="white"/>
      <circle cx="239" cy="95" r="15" fill="#fff1df"/>
      <Bell className="update-bell" x="230" y="86" size={18} overflow="visible" color="#ff8215" fill="#ff8215"/>
      <text x="262" y="91" fontSize="10" fontWeight="500" fill="#657998">Order #1048</text>
      <text x="262" y="107" fontSize="13" fontWeight="650">Out for delivery</text>
    </g>
  </>
}

const feeds = [
  ["dhl", "M67 45H88Q99 45 99 56V76Q99 88 111 88H146", "#ff9418"],
  ["fedex", "M67 100H146", "#745dfa"],
  ["ups", "M67 155H88Q99 155 99 144V124Q99 112 111 112H146", "#257aff"],
]

function TrackingAPI({ id, paint }) {
  return <>
    <defs>
      <clipPath id={id+"logo"}><rect x="5" y="4" width="36" height="36" rx="7"/></clipPath>
    </defs>
    {feeds.map(([carrier, path, color], i) => <g key={carrier}>
      <g fill="none" strokeLinecap="round">
        <path d={path} stroke="#adc7ef" strokeWidth="2"/>
        <path className="carrier-signal" d={path} pathLength="1" stroke={color} strokeWidth="3.5"
          strokeDasharray=".11 1" strokeDashoffset="-.43" style={{animationDelay:(.15+i*.32)+"s"}}/>
      </g>
      <g transform={"translate(29 "+(23+i*55)+")"}>
        <rect width="46" height="44" rx="11" fill="white" filter={paint("shadow")}/>
        <image x="5" y="4" width="36" height="36" clipPath={paint("logo")} href={"assets/partners/"+carrier+".png"}/>
      </g>
    </g>)}
    <rect x="130" y="23" width="241" height="154" rx="14" fill={paint("navy")} filter={paint("shadow")}/>
    <rect x="131" y="24" width="239" height="152" rx="13" fill="none" stroke="#fff" strokeOpacity=".12"/>
    <CodeXml x="147" y="36" size={19} color="#86bdff"/>
    <text x="174" y="51" fill="white" fontSize="14" fontWeight="600">Response</text>
    <g className="response-status">
      <rect x="290" y="34" width="66" height="23" rx="11.5" fill="#0a514f" stroke="#4ad9b1" strokeOpacity=".28"/>
      <circle cx="302" cy="45.5" r="3" fill="#5be6b5"/>
      <text x="310" y="50" fontSize="11" fill="#92f3cf" fontWeight="650">200 OK</text>
    </g>
    <path d="M130 67H371" stroke="#fff" strokeOpacity=".14"/>
    <path d="M166 67V177" stroke="#fff" strokeOpacity=".08"/>
    <g fill="#819ac2" fontSize="11" textAnchor="middle">
      {[1,2,3,4].map(n => <text key={n} x="149" y={66+n*22}>{n}</text>)}
    </g>
    <g fill="#e3efff" fontSize="14" fontWeight="500">
      <text x="180" y="89">{"{"}</text>
      <text x="196" y="111"><tspan fill="#8fcaff">"carrier"</tspan>: <tspan className="response-carrier" fill="#ffcb90">"DHL",</tspan></text>
      <text x="196" y="133"><tspan fill="#8fcaff">"status"</tspan>: <tspan className="response-result" fill="#85eac9">"Delivered"</tspan></text>
      <text x="180" y="155">{"}"}</text>
    </g>
    <path className="response-caret" d="M194 143v14" stroke="#90c3ff" strokeWidth="2"/>
  </>
}

function ReturnItems({ id, paint }) {
  return <>
    <defs>
      <linearGradient id={id+"fabric"} x2=".8" y2="1">
        <stop stopColor="#92c4ff"/><stop offset=".48" stopColor="#588af7"/><stop offset="1" stopColor="#2954bc"/>
      </linearGradient>
      <linearGradient id={id+"canvas"}>
        <stop stopColor="#c98745"/><stop offset=".18" stopColor="#f2c280"/><stop offset=".7" stopColor="#ffe1a8"/><stop offset="1" stopColor="#dc9b54"/>
      </linearGradient>
    </defs>
    <g transform="translate(83 70)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2h12l-2 8h-8Z" fill="#2b549c"/>
      <path d="M13 2Q19 12 25 2l8 3 5 10-6 3-2-5v21q-11 2-22 0V13l-2 5-6-3L5 5Z"
        fill={paint("fabric")} stroke="#4176de" strokeWidth=".7"/>
      <path d="M12 3q7 11 14 0M1 13l6 3M31 16l6-3M9 32q10 1.5 20 0" stroke="#cbe4ff" strokeWidth=".9" fill="none" opacity=".8"/>
      <path d="M8 13l4 4-3 12ZM30 13l-3 3 2 15Z" fill="#17398d" opacity=".28"/>
      <path d="M21 13h6v4l-3 2-3-2Z" fill="#adcfff" opacity=".68"/>
    </g>
    <g transform="translate(85 125)" strokeLinejoin="round">
      <path d="M11 13V7a6 6 0 0 1 12 0v6" stroke="#b97736" strokeWidth="2.5" fill="none"/>
      <path d="M4 10h26l3 23q-15 3-32 0Z" fill={paint("canvas")} stroke="#bf8243" strokeWidth=".6"/>
      <path d="M4 10l2 20-5 3m29-23-2 20 5 3" fill="#ae6c36" opacity=".45"/>
      <path d="M5 13h24M10 16V8q0-6 7-6t7 6v8" stroke="#fff0ce" strokeWidth="1.8" fill="none"/>
      <path d="M13 20h8v5h-8Z" fill="#fff6de"/>
    </g>
  </>
}

function Returns({ id, paint }) {
  return <>
    <rect x="33" y="22" width="252" height="156" rx="15" fill="white" filter={paint("shadow")}/>
    <RotateCcw x="51" y="37" size={18} color="#2158ca"/>
    <text x="77" y="52" fontSize="17" fontWeight="650">Return items</text>
    <rect className="return-row" x="44" y="62" width="230" height="52" rx="9" fill="#eef5ff" stroke="#8cb4ff"/>
    {[81,136].map(y => <rect key={y} x="55" y={y} width="15" height="15" rx="4" fill="white" stroke="#c4d2e6" strokeWidth="1.5"/>)}
    <g className="return-check">
      <rect x="54.5" y="80.5" width="16" height="16" rx="4" fill="#1863e0"/>
      <Check x="56.5" y="82.5" size={12} color="white" strokeWidth={3}/>
    </g>
    <ReturnItems id={id} paint={paint}/>
    <g fontSize="13" fontWeight="650">
      <text x="132" y="86">Classic tee</text>
      <text x="132" y="141">Canvas tote</text>
    </g>
    <g fontSize="11" fill="#64748b">
      <text x="132" y="102">Blue · M</text>
      <text x="132" y="157">Natural</text>
    </g>
    <g className="return-actions" filter={paint("shadow")}>
      <rect x="223" y="54" width="146" height="94" rx="13" fill="white"/>
      <rect className="exchange-button" x="229" y="60" width="134" height="40" rx="8" fill={paint("blue")}/>
      <g className="exchange-label" color="white">
        <ArrowRightLeft x="241" y="71" size={18} color="currentColor"/>
        <text x="268" y="85" fill="currentColor" fontSize="14" fontWeight="600">Exchange</text>
      </g>
      <Wallet x="241" y="112" size={18} color="#5a6c87"/>
      <text x="268" y="126" fontSize="14" fontWeight="600">Refund</text>
      <circle className="click-wave" cx="334" cy="92" r="14" stroke="#357dff" strokeWidth="2" opacity="0" fill="none"/>
      <g className="exchange-cursor">
        <MousePointer2 x="329" y="87" size={31} strokeWidth={1.65} fill="#132d5b" color="white"/>
      </g>
    </g>
  </>
}

const scenes = {
  "order-tracking": Tracking,
  api: TrackingAPI,
  returns: Returns,
}

export function SolutionArt({ solution }) {
  const id = useId()
  const art = useRef(null)
  const Scene = scenes[solution]
  const paint = name => "url(#" + id + name + ")"

  useEffect(() => {
    const svg = art.current
    // Leave a little hysteresis so a swipe near halfway cannot keep restarting the scene.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .5) svg.classList.add("is-playing")
      else if (entry.intersectionRatio < .25) svg.classList.remove("is-playing")
    }, {threshold:[.25, .5], rootMargin:"80px 0px"})
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  function replay() {
    const animations = art.current.getAnimations({subtree:true})
    if (animations.every(a => a.playState === "finished")) animations.forEach(a => a.play())
  }

  return <svg ref={art} onMouseEnter={replay} className="solution-art" aria-hidden="true" focusable="false" viewBox="0 0 400 200" fill="#152947">
    <defs>
      <filter id={id+"shadow"} x="-30%" y="-40%" width="160%" height="200%" colorInterpolationFilters="sRGB">
        <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#1d4b98" floodOpacity=".16"/>
        <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#08275b" floodOpacity=".09"/>
      </filter>
      <linearGradient id={id+"blue"} x2=".6" y2="1">
        <stop stopColor="#3981ff"/><stop offset="1" stopColor="#0945bc"/>
      </linearGradient>
      <linearGradient id={id+"navy"} x2="1" y2="1">
        <stop stopColor="#1d427a"/><stop offset=".52" stopColor="#112b58"/><stop offset="1" stopColor="#0a1736"/>
      </linearGradient>
      <linearGradient id={id+"sky"} x2=".92" y2=".62">
        <stop stopColor="#f1f8ff"/><stop offset=".6" stopColor="#d6e6ff"/><stop offset="1" stopColor="#e8eeff"/>
      </linearGradient>
    </defs>
    <rect width="400" height="200" fill={paint("sky")}/>
    <g fill="none" stroke="white" opacity=".54">
      {[0,1,2,3,4,5].map(i => <path key={i} d={`M-5 ${110+i*17}C100 ${-82+i*24} 240 ${284-i*17} 405 ${2+i*14}`}/>)}
    </g>
    <Scene id={id} paint={paint}/>
  </svg>
}

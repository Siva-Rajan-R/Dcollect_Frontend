import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { Card } from "@/components/ui/card"
import { 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  DownloadCloud, 
  Upload,
  Info
} from "lucide-react"

export default function PublicCardPage() {
  const { id } = useParams<{ id: string }>()
  const [card, setCard] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // 3D Flip state
  const [isFlipped, setIsFlipped] = useState(false)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [shine, setShine] = useState({ x: 50, y: 50, opacity: 0 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const cardEl = e.currentTarget
    const rect = cardEl.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    const xc = x / rect.width - 0.5
    const yc = y / rect.height - 0.5
    
    setTilt({
      x: -yc * 25,
      y: xc * 25
    })
    
    setShine({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.35
    })
  }

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 })
    setShine(s => ({ ...s, opacity: 0 }))
  }

  useEffect(() => {
    async function fetchPublicCard() {
      setLoading(true)
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/public/${id}`)
        if (!res.ok) {
          throw new Error("Business card not found or is private.")
        }
        const data = await res.json()
        setCard(data)
      } catch (err: any) {
        setError(err.message || "Failed to load card details.")
      } finally {
        setLoading(false)
      }
    }
    fetchPublicCard()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400 font-medium">
        Loading contact profile...
      </div>
    )
  }

  if (error || !card) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-6 text-center border-slate-800 shadow bg-slate-900 text-slate-300">
          <p className="text-sm font-bold text-red-500">Error</p>
          <p className="text-xs text-slate-500 mt-1">{error || "Could not retrieve business card."}</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-200 relative overflow-hidden">
      {/* Ambient background decoration blobs */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/3 w-[350px] h-[350px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-xl w-full mx-auto bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] p-8 relative flex flex-col items-center z-10">
        
        {/* Title */}
        <h2 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-400 mb-1 text-center select-none tracking-tight">
          {card.first_name} {card.last_name}
        </h2>
        {card.title && (
          <p className="text-xs text-blue-400 font-bold mb-8 uppercase tracking-widest text-center select-none">
            {card.title} {card.company ? `@ ${card.company}` : ""}
          </p>
        )}

        {/* 3D Glass ATM rotating card preview */}
        <div 
          style={{ 
            width: "100%",
            maxWidth: "450px", 
            aspectRatio: "9/5.5",
            transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: tilt.x === 0 && tilt.y === 0 ? "transform 0.5s ease" : "transform 0.1s ease"
          }}
          className="cursor-pointer group mb-8 shrink-0 relative rounded-2xl shadow-2xl hover:shadow-[0_20px_50px_rgba(59,130,246,0.15)] transition-shadow duration-300"
          onClick={() => setIsFlipped(!isFlipped)}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <div 
            className={`w-full h-full relative rounded-2xl transition-transform duration-700 [transform-style:preserve-3d] ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}
          >
            {/* Front Card Face */}
            <div 
              style={{ zIndex: isFlipped ? 0 : 20 }}
              className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden [backface-visibility:hidden] bg-gradient-to-br from-slate-850 to-slate-950 border border-white/10 shadow-lg flex flex-col justify-between"
            >
              {card.front_image_url ? (
                <img src={card.front_image_url} alt="Front Design" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 text-center space-y-2">
                  <Upload className="w-8 h-8 text-slate-600" />
                  <p className="text-xs font-bold text-slate-400">Front Design Missing</p>
                </div>
              )}
              
              {/* Glossy glass reflection overlays */}
              <div 
                className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
                style={{
                  background: `radial-gradient(circle at ${shine.x}% ${shine.y}%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 80%)`,
                  opacity: shine.opacity
                }}
              />
              
              {/* ATM chip indicator */}
              <div className="absolute left-6 top-6 w-9 h-7 rounded bg-gradient-to-r from-amber-400 to-yellow-350 opacity-60 border border-amber-500/30 flex items-center justify-center pointer-events-none z-0">
                <div className="grid grid-cols-3 gap-0.5 w-6 h-5 opacity-40">
                  <div className="border border-slate-950/20" /><div className="border border-slate-950/20" /><div className="border border-slate-950/20" />
                  <div className="border border-slate-950/20" /><div className="border border-slate-950/20" /><div className="border border-slate-950/20" />
                </div>
              </div>
            </div>

            {/* Back Card Face */}
            <div 
              style={{ zIndex: isFlipped ? 20 : 0 }}
              className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)] bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 shadow-lg flex items-center justify-center"
            >
              {card.back_image_url ? (
                <img src={card.back_image_url} alt="Back Design" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 text-center space-y-2 bg-slate-900">
                  <Upload className="w-8 h-8 text-slate-600" />
                  <p className="text-xs font-bold text-slate-400">Back Design Missing</p>
                  <p className="text-[10px] text-slate-500">Only front side design uploaded.</p>
                </div>
              )}
              
              {/* Glossy glass reflection overlays */}
              <div 
                className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
                style={{
                  background: `radial-gradient(circle at ${shine.x}% ${shine.y}%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 80%)`,
                  opacity: shine.opacity
                }}
              />
              
              {/* Magnetic Strip indicator */}
              <div className="absolute top-8 inset-x-0 h-9 bg-slate-950/90 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 pointer-events-none" />
            </div>
          </div>
        </div>

        {card.back_image_url && (
          <p className="text-[10px] text-slate-400 tracking-wider font-semibold uppercase animate-pulse mb-6">
            Tap card to flip and view reverse side
          </p>
        )}

        {/* Primary Download VCF Button */}
        <a
          href={`${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/cards/vcard/${card.id}`}
          className="w-full bg-gradient-to-r from-blue-650 via-indigo-650 to-purple-650 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 text-white text-xs font-bold py-3.5 px-4 rounded-xl flex items-center justify-center shadow-lg hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] transition-all duration-300 transform hover:-translate-y-0.5"
        >
          <DownloadCloud className="w-4 h-4 mr-2" /> Save Contact / Download VCF
        </a>

        {/* Contact details */}
        <div className="w-full mt-8 space-y-3.5 text-left border-t border-white/5 pt-6">
          {card.phone && (
            <a 
              href={`tel:${card.phone}`}
              className="flex items-center space-x-4 text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 p-3.5 rounded-xl border border-white/5 hover:border-white/10"
            >
              <Phone className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="truncate">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Phone</p>
                <p className="text-xs font-medium mt-0.5">{card.phone}</p>
              </div>
            </a>
          )}

          {card.email && (
            <a 
              href={`mailto:${card.email}`}
              className="flex items-center space-x-4 text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 p-3.5 rounded-xl border border-white/5 hover:border-white/10"
            >
              <Mail className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="truncate">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Email</p>
                <p className="text-xs font-medium mt-0.5">{card.email}</p>
              </div>
            </a>
          )}

          {card.website && (
            <a 
              href={card.website}
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-4 text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 p-3.5 rounded-xl border border-white/5 hover:border-white/10"
            >
              <Globe className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="truncate">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Website</p>
                <p className="text-xs font-medium mt-0.5 truncate">{card.website}</p>
              </div>
            </a>
          )}

          {card.address && (
            <div className="flex items-center space-x-4 text-slate-300 bg-white/5 p-3.5 rounded-xl border border-white/5">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Office Address</p>
                <p className="text-xs font-medium mt-0.5 whitespace-pre-line">{card.address}</p>
              </div>
            </div>
          )}

          {/* Dynamic Custom Fields */}
          {card.custom_fields && card.custom_fields.length > 0 && (
            <div className="border-t border-white/5 pt-4 space-y-3.5 w-full">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Additional Information</p>
              {card.custom_fields.map((field: any, idx: number) => (
                <div 
                  key={idx}
                  className="flex items-center space-x-4 text-slate-300 bg-white/5 p-3.5 rounded-xl border border-white/5 hover:bg-white/10 transition-colors"
                >
                  <Info className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div className="truncate">
                    <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">{field.label}</p>
                    <p className="text-xs font-medium mt-0.5 truncate">{field.value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Social Links */}
        {card.social_links && (card.social_links.linkedin || card.social_links.twitter || card.social_links.github) && (
          <div className="flex justify-center space-x-6 mt-8 border-t border-white/5 pt-6 w-full">
            {card.social_links.linkedin && (
              <a 
                href={card.social_links.linkedin} 
                target="_blank" 
                rel="noreferrer" 
                className="text-slate-400 hover:text-white transition-colors p-2.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/5"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
            )}
            {card.social_links.twitter && (
              <a 
                href={card.social_links.twitter} 
                target="_blank" 
                rel="noreferrer" 
                className="text-slate-400 hover:text-white transition-colors p-2.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/5"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
            )}
            {card.social_links.github && (
              <a 
                href={card.social_links.github} 
                target="_blank" 
                rel="noreferrer" 
                className="text-slate-400 hover:text-white transition-colors p-2.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/5"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
